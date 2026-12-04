import asyncio
import math
import re
from typing import Any, Dict, List, Optional
import httpx

NOMINATIM_BASE = "https://nominatim.openstreetmap.org"
PHOTON_BASE = "https://photon.komoot.io/api/"
OSM_HEADERS = {
    "User-Agent": "HEMOLinkApp/1.0 (https://github.com/Darshinii-437/HEMOLINK-AI)",
    "Accept": "application/json",
}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return great-circle distance in kilometers between two WGS84 points."""
    r = 6371.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(r * c, 2)


def _normalize_name(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", (name or "").lower())


def _infer_facility_type(name: str, tags: Dict[str, Any]) -> str:
    joined = " ".join(
        str(v)
        for v in (
            name,
            tags.get("amenity", ""),
            tags.get("healthcare", ""),
            tags.get("osm_value", ""),
            tags.get("osm_key", ""),
        )
        if v
    ).lower()
    if "blood" in joined:
        return "blood_bank"
    if "clinic" in joined and "hospital" not in joined:
        return "clinic"
    return "hospital"


def _build_address(parts: Dict[str, Any]) -> str:
    ordered = [
        parts.get("housenumber") or parts.get("house_number"),
        parts.get("street") or parts.get("road"),
        parts.get("suburb") or parts.get("neighbourhood") or parts.get("city_district"),
        parts.get("city") or parts.get("town") or parts.get("village") or parts.get("county"),
        parts.get("state"),
        parts.get("postcode"),
    ]
    cleaned = [str(p).strip() for p in ordered if p and str(p).strip()]
    # Deduplicate adjacent tokens cleanly
    deduped = []
    for item in cleaned:
        if item not in deduped:
            deduped.append(item)
    return ", ".join(deduped)


async def reverse_geocode(client: httpx.AsyncClient, lat: float, lng: float) -> Dict[str, Any]:
    """Resolve user coordinates to human-readable locality/city/state."""
    fallback = {
        "latitude": lat,
        "longitude": lng,
        "display_name": f"{lat:.4f}, {lng:.4f}",
        "locality": "",
        "city": "",
        "state": "",
        "country": "",
    }
    try:
        resp = await client.get(
            f"{NOMINATIM_BASE}/reverse",
            params={"lat": lat, "lon": lng, "format": "jsonv2", "addressdetails": 1},
            timeout=6.0,
        )
        if resp.status_code != 200:
            return fallback
        data = resp.json()
        addr = data.get("address") or {}
        locality = (
            addr.get("suburb")
            or addr.get("neighbourhood")
            or addr.get("city_district")
            or addr.get("road")
            or ""
        )
        city = addr.get("city") or addr.get("town") or addr.get("village") or addr.get("state_district") or ""
        state = addr.get("state") or ""
        country = addr.get("country") or ""
        short_parts = [p for p in (locality, city, state) if p]
        return {
            "latitude": lat,
            "longitude": lng,
            "display_name": ", ".join(short_parts) if short_parts else data.get("display_name", fallback["display_name"]),
            "full_address": data.get("display_name", ""),
            "locality": locality,
            "city": city,
            "state": state,
            "country": country,
        }
    except Exception:
        return fallback


async def forward_geocode(query: str) -> Optional[Dict[str, Any]]:
    """Convert a city, area, or address query to coordinates."""
    cleaned = (query or "").strip()
    if not cleaned:
        return None
    async with httpx.AsyncClient(headers=OSM_HEADERS) as client:
        try:
            resp = await client.get(
                f"{NOMINATIM_BASE}/search",
                params={"q": cleaned, "format": "jsonv2", "limit": 1, "addressdetails": 1},
                timeout=7.0,
            )
            if resp.status_code == 200:
                items = resp.json()
                if items:
                    top = items[0]
                    addr = top.get("address") or {}
                    city = addr.get("city") or addr.get("town") or addr.get("village") or addr.get("state_district") or ""
                    return {
                        "latitude": float(top["lat"]),
                        "longitude": float(top["lon"]),
                        "display_name": top.get("display_name", cleaned),
                        "city": city,
                        "state": addr.get("state") or "",
                        "country": addr.get("country") or "",
                    }
        except Exception:
            pass

        # Fallback to Photon if Nominatim failed
        try:
            resp = await client.get(
                PHOTON_BASE,
                params={"q": cleaned, "limit": 1},
                timeout=7.0,
            )
            if resp.status_code == 200:
                features = resp.json().get("features") or []
                if features:
                    feat = features[0]
                    lon, lat = feat["geometry"]["coordinates"][:2]
                    props = feat.get("properties") or {}
                    label_parts = [p for p in (props.get("name"), props.get("city"), props.get("state"), props.get("country")) if p]
                    return {
                        "latitude": float(lat),
                        "longitude": float(lon),
                        "display_name": ", ".join(label_parts) or cleaned,
                        "city": props.get("city") or props.get("name") or "",
                        "state": props.get("state") or "",
                        "country": props.get("country") or "",
                    }
        except Exception:
            pass
    return None


async def _fetch_nominatim_hospitals(
    client: httpx.AsyncClient, lat: float, lng: float, radius_km: float
) -> List[Dict[str, Any]]:
    deg_lat = radius_km / 111.0
    deg_lng = radius_km / (111.0 * max(math.cos(math.radians(lat)), 0.15))
    viewbox = f"{lng - deg_lng:.5f},{lat + deg_lat:.5f},{lng + deg_lng:.5f},{lat - deg_lat:.5f}"

    results: List[Dict[str, Any]] = []
    for params in (
        {"amenity": "hospital", "format": "jsonv2", "viewbox": viewbox, "bounded": 1, "limit": 35, "extratags": 1, "addressdetails": 1},
        {"q": "blood bank", "format": "jsonv2", "viewbox": viewbox, "bounded": 1, "limit": 15, "extratags": 1, "addressdetails": 1},
    ):
        try:
            resp = await client.get(f"{NOMINATIM_BASE}/search", params=params, timeout=8.0)
            if resp.status_code != 200:
                continue
            for item in resp.json():
                h_lat = float(item["lat"])
                h_lng = float(item["lon"])
                dist = haversine_km(lat, lng, h_lat, h_lng)
                if dist > radius_km:
                    continue
                extra = item.get("extratags") or {}
                addr = item.get("address") or {}
                name = (item.get("name") or item.get("display_name", "").split(",")[0]).strip()
                if not name:
                    continue
                tags = {**extra, "amenity": item.get("type"), "osm_key": item.get("category")}
                fac_type = _infer_facility_type(name, tags)
                phone = extra.get("phone") or extra.get("contact:phone") or extra.get("emergency:phone") or ""
                address_str = _build_address(addr) or item.get("display_name", "")
                results.append(
                    {
                        "id": f"osm-{item.get('osm_type', 'n')}-{item.get('osm_id', name)}",
                        "name": name,
                        "facility_type": fac_type,
                        "address": address_str,
                        "city": addr.get("city") or addr.get("town") or addr.get("village") or addr.get("suburb") or "",
                        "state": addr.get("state") or "",
                        "latitude": h_lat,
                        "longitude": h_lng,
                        "distance_km": dist,
                        "contact_phone": phone,
                        "website": extra.get("website") or extra.get("contact:website") or "",
                        "opening_hours": extra.get("opening_hours") or "",
                        "emergency_capable": extra.get("emergency") == "yes" or fac_type == "hospital",
                        "is_partner": False,
                        "source": "OpenStreetMap",
                    }
                )
        except Exception:
            continue
    return results


async def _fetch_photon_hospitals(
    client: httpx.AsyncClient, lat: float, lng: float, radius_km: float
) -> List[Dict[str, Any]]:
    results: List[Dict[str, Any]] = []
    queries = (
        {"q": "hospital", "lat": lat, "lon": lng, "osm_tag": ["amenity:hospital", "healthcare:hospital"], "limit": 35},
        {"q": "blood bank", "lat": lat, "lon": lng, "osm_tag": ["healthcare:blood_bank", "amenity:blood_bank", "healthcare:blood_donation"], "limit": 15},
    )
    for params in queries:
        try:
            resp = await client.get(PHOTON_BASE, params=params, timeout=8.0)
            if resp.status_code != 200:
                continue
            for feat in resp.json().get("features") or []:
                coords = (feat.get("geometry") or {}).get("coordinates") or []
                if len(coords) < 2:
                    continue
                h_lng, h_lat = float(coords[0]), float(coords[1])
                dist = haversine_km(lat, lng, h_lat, h_lng)
                if dist > radius_km:
                    continue
                props = feat.get("properties") or {}
                name = (props.get("name") or "").strip()
                if not name:
                    continue
                fac_type = _infer_facility_type(name, props)
                address_str = _build_address(props)
                results.append(
                    {
                        "id": f"photon-{props.get('osm_type', 'N')}-{props.get('osm_id', name)}",
                        "name": name,
                        "facility_type": fac_type,
                        "address": address_str or props.get("city") or "",
                        "city": props.get("city") or props.get("district") or props.get("county") or "",
                        "state": props.get("state") or "",
                        "latitude": h_lat,
                        "longitude": h_lng,
                        "distance_km": dist,
                        "contact_phone": "",
                        "website": "",
                        "opening_hours": "",
                        "emergency_capable": fac_type == "hospital",
                        "is_partner": False,
                        "source": "OpenStreetMap",
                    }
                )
        except Exception:
            continue
    return results


async def find_nearby_real_hospitals(lat: float, lng: float, radius_km: float = 10.0) -> Dict[str, Any]:
    """Query reverse geolocation and live OpenStreetMap nearby hospitals/blood banks."""
    async with httpx.AsyncClient(headers=OSM_HEADERS) as client:
        loc_task = reverse_geocode(client, lat, lng)
        nom_task = _fetch_nominatim_hospitals(client, lat, lng, radius_km)
        photon_task = _fetch_photon_hospitals(client, lat, lng, radius_km)
        location_info, nom_items, photon_items = await asyncio.gather(loc_task, nom_task, photon_task)

    # Merge & deduplicate by normalized name, preferring Nominatim entries (richer phone/extratags)
    merged: Dict[str, Dict[str, Any]] = {}
    for item in [*nom_items, *photon_items]:
        key = _normalize_name(item["name"])
        if not key:
            continue
        existing = merged.get(key)
        if not existing:
            merged[key] = item
        else:
            # Fill missing metadata from duplicate source
            if not existing.get("contact_phone") and item.get("contact_phone"):
                existing["contact_phone"] = item["contact_phone"]
            if not existing.get("address") and item.get("address"):
                existing["address"] = item["address"]
            if item["distance_km"] < existing["distance_km"]:
                existing["distance_km"] = item["distance_km"]
                existing["latitude"] = item["latitude"]
                existing["longitude"] = item["longitude"]

    hospitals = sorted(merged.values(), key=lambda x: x["distance_km"])
    return {
        "current_location": location_info,
        "radius_km": radius_km,
        "nearby_hospitals": hospitals,
        "nearby_count": len(hospitals),
        "live_source": "OpenStreetMap" if hospitals else "unavailable",
    }
