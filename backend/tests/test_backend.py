import pytest
import os
from datetime import date, datetime, timezone, timedelta
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Setup dedicated SQLite in-memory / temporary test database
os.environ["DATABASE_URL"] = "sqlite:///./lifelink_test.db"

from backend.database.database import Base, get_db
from backend.models.facility import Facility
from backend.models.inventory import Inventory
from backend.models.emergency_request import EmergencyRequest
from backend.main import app

TEST_DATABASE_URL = "sqlite:///./lifelink_test.db"
test_engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)

@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    # Setup clean schema
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    # Seed baseline test facilities and inventory
    db = TestingSessionLocal()
    hosp = Facility(
        id=1,
        name="Test Trauma Hospital",
        facility_type="hospital",
        address="100 Hospital Way",
        city="TestCity",
        state="TestState",
        contact_phone="555-1001",
        contact_email="trauma@test.org",
        latitude=40.7128,
        longitude=-74.0060,
        is_verified=True,
        is_demo=True
    )
    bb = Facility(
        id=2,
        name="Test Regional Blood Bank",
        facility_type="blood_bank",
        address="200 Donor Plaza",
        city="TestCity",
        state="TestState",
        contact_phone="555-2002",
        contact_email="donor@test.org",
        latitude=40.7200,
        longitude=-74.0100,
        is_verified=True,
        is_demo=True
    )
    db.add(hosp)
    db.add(bb)
    db.commit()

    today = date.today()
    # 1. Fresh O- units at blood bank
    inv1 = Inventory(
        id=1,
        facility_id=2,
        blood_group="O-",
        component="RBC",
        available_units=10,
        reserved_units=0,
        expiry_date=today + timedelta(days=20),
        batch_number="TEST-O-FRESH",
        verification_status="verified",
        is_demo=True
    )
    # 2. Expired O- units at blood bank
    inv_exp = Inventory(
        id=2,
        facility_id=2,
        blood_group="O-",
        component="RBC",
        available_units=5,
        reserved_units=0,
        expiry_date=today - timedelta(days=5),
        batch_number="TEST-O-EXPIRED",
        verification_status="verified",
        is_demo=True
    )
    # 3. Fresh A+ units at hospital
    inv3 = Inventory(
        id=3,
        facility_id=1,
        blood_group="A+",
        component="RBC",
        available_units=8,
        reserved_units=2,
        expiry_date=today + timedelta(days=15),
        batch_number="TEST-A-HOSP",
        verification_status="verified",
        is_demo=True
    )
    db.add(inv1)
    db.add(inv_exp)
    db.add(inv3)
    db.commit()
    db.close()

    yield

    Base.metadata.drop_all(bind=test_engine)
    if os.path.exists("./lifelink_test.db"):
        try:
            os.remove("./lifelink_test.db")
        except Exception:
            pass

# 1. Health endpoint test
def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "HEMO LINK API" in data["service"]

# 2. Valid and Invalid Emergency Requests
def test_create_valid_emergency_request():
    payload = {
        "hospital_id": 1,
        "blood_group": "O-",
        "component": "RBC",
        "units_required": 3,
        "urgency": "Critical",
        "contact_name": "Dr. Test",
        "contact_phone": "555-9999",
        "notes": "Trauma in ER"
    }
    response = client.post("/api/emergency/requests", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["request_id"].startswith("LL-")
    assert data["status"] in ["Verification Pending", "Potential Source Found", "Submitted"]
    assert data["units_required"] == 3
    assert data["potential_sources_found"] >= 1

def test_create_invalid_emergency_request_negative_units():
    payload = {
        "hospital_id": 1,
        "blood_group": "O-",
        "component": "RBC",
        "units_required": -5,
        "urgency": "Critical"
    }
    response = client.post("/api/emergency/requests", json=payload)
    assert response.status_code == 422 # Pydantic validation error

def test_create_invalid_emergency_request_bad_blood_group():
    payload = {
        "hospital_id": 1,
        "blood_group": "XYZ+",
        "component": "RBC",
        "units_required": 2,
        "urgency": "Urgent"
    }
    response = client.post("/api/emergency/requests", json=payload)
    assert response.status_code == 422

# 3. Request Tracking & Status Transitions
def test_track_and_transition_emergency_request():
    # Create request
    payload = {
        "requesting_facility_id": 1,
        "blood_group": "A+",
        "component": "RBC",
        "units_required": 2,
        "urgency": "Urgent"
    }
    create_res = client.post("/api/emergency/requests", json=payload)
    assert create_res.status_code == 201
    code = create_res.json()["request_id"]

    # Track by code
    track_res = client.get(f"/api/emergency/requests/{code}")
    assert track_res.status_code == 200
    track_data = track_res.json()
    assert track_data["request_code"] == code
    assert len(track_data["status_history"]) >= 1

    # Transition status: Awaiting Hospital Confirmation
    patch_res = client.patch(f"/api/emergency/requests/{code}/status", json={
        "new_status": "Awaiting Hospital Confirmation",
        "updated_by": "Dr. Coordinator",
        "notes": "Source facility reached by telephone and confirmed batch availability",
        "matched_facility_id": 2
    })
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["status"] == "Awaiting Hospital Confirmation"
    assert updated["matched_facility_id"] == 2
    assert len(updated["status_history"]) >= 2

# 4. Inventory Creation, Stock Updates, and Negative Stock Prevention
def test_inventory_creation_and_negative_stock():
    # Create inventory
    new_inv = {
        "facility_id": 1,
        "blood_group": "B+",
        "component": "RBC",
        "available_units": 6,
        "reserved_units": 0,
        "expiry_date": (date.today() + timedelta(days=25)).isoformat(),
        "batch_number": "BATCH-B-101",
        "verification_status": "verified"
    }
    res = client.post("/api/blood/inventory", json=new_inv)
    assert res.status_code == 201
    inv_id = res.json()["id"]

    # Try setting negative stock
    bad_update = client.patch(f"/api/blood/inventory/{inv_id}", json={"available_units": -3})
    assert bad_update.status_code == 422 or bad_update.status_code == 400

# 5. Reservation Validation & Expired Exclusion
def test_reservation_and_expired_exclusion():
    # Reserve valid units on fresh inventory (id: 1, has 10 units)
    res_valid = client.post("/api/blood/inventory/1/reserve", json={"units": 3, "reason": "ER reserved"})
    assert res_valid.status_code == 200
    assert res_valid.json()["available_units"] == 7
    assert res_valid.json()["reserved_units"] == 3

    # Try reserving more than available (only 7 left, try 10)
    res_excess = client.post("/api/blood/inventory/1/reserve", json={"units": 10, "reason": "Excess request"})
    assert res_excess.status_code == 400
    assert "Insufficient available units" in res_excess.json()["detail"]

    # Release 2 units
    rel_res = client.post("/api/blood/inventory/1/release", json={"units": 2, "reason": "Surplus release"})
    assert rel_res.status_code == 200
    assert rel_res.json()["available_units"] == 9
    assert rel_res.json()["reserved_units"] == 1

    # Try reserving on EXPIRED inventory (id: 2)
    res_exp = client.post("/api/blood/inventory/2/reserve", json={"units": 1, "reason": "Try reserve expired"})
    assert res_exp.status_code == 400
    assert "Cannot reserve expired" in res_exp.json()["detail"]

# 6. Component-Aware Compatibility Lookup
def test_compatibility_rbc_cases():
    # O- to O- (Compatible exact)
    res1 = client.post("/api/compatibility/check", json={
        "recipient_blood_group": "O-",
        "donor_blood_group": "O-",
        "component": "RBC"
    })
    assert res1.status_code == 200
    assert res1.json()["is_compatible"] is True

    # O- recipient cannot receive A+ RBC (Incompatible)
    res2 = client.post("/api/compatibility/check", json={
        "recipient_blood_group": "O-",
        "donor_blood_group": "A+",
        "component": "RBC"
    })
    assert res2.status_code == 200
    assert res2.json()["is_compatible"] is False
    assert "INCOMPATIBLE" in res2.json()["explanation"]

    # AB+ can receive from O- (Universal recipient)
    res3 = client.post("/api/compatibility/check", json={
        "recipient_blood_group": "AB+",
        "donor_blood_group": "O-",
        "component": "RBC"
    })
    assert res3.status_code == 200
    assert res3.json()["is_compatible"] is True

    # Check clinical safety disclaimer is present
    assert "CLINICAL SAFETY WARNING" in res3.json()["clinical_disclaimer"]

def test_compatibility_unsupported_component():
    # RBC rules must not apply to Plasma
    res = client.post("/api/compatibility/check", json={
        "recipient_blood_group": "O-",
        "donor_blood_group": "AB+",
        "component": "Plasma"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["supported"] is False
    assert "differ fundamentally" in data["explanation"]

def test_compatibility_invalid_input():
    res = client.post("/api/compatibility/check", json={
        "recipient_blood_group": "INVALID",
        "donor_blood_group": "O+",
        "component": "RBC"
    })
    assert res.status_code == 422

# 7. AI Endpoints Validation
def test_ai_demand_prediction():
    res = client.get("/api/ai/demand?horizon=7&component=RBC")
    assert res.status_code == 200
    data = res.json()
    assert data["horizon_days"] == 7
    assert len(data["forecast_items"]) == 8 # 8 blood groups
    assert len(data["daily_trend"]) == 7
    assert "SYNTHETIC DATA NOTICE" in data["disclaimer"]

def test_ai_shortage_prediction():
    res = client.get("/api/ai/shortage?horizon=7&component=RBC")
    assert res.status_code == 200
    data = res.json()
    assert "risk_summary" in data
    assert len(data["items"]) == 8
    for item in data["items"]:
        assert item["risk_level"] in ["Critical", "High", "Moderate", "Low"]
        assert 0.0 <= item["risk_score"] <= 100.0

def test_ai_expiry_analysis():
    res = client.get("/api/ai/expiry")
    assert res.status_code == 200
    data = res.json()
    assert data["total_units_evaluated"] >= 1
    assert data["expired_units"] >= 5 # From our test setup inv 2
    assert len(data["urgent_batches"]) >= 1

# 8. Source Recommendation Filtering
def test_source_recommendation_filtering():
    # Metro General (id 1) requests 2 units of O- RBC
    rec_payload = {
        "blood_group": "O-",
        "component": "RBC",
        "units_required": 2,
        "urgency": "Critical",
        "requesting_facility_id": 1
    }
    res = client.post("/api/ai/recommend-source", json=rec_payload)
    assert res.status_code == 200
    data = res.json()
    assert data["requested_blood_group"] == "O-"
    assert data["sources_found_count"] >= 1
    top_source = data["sources"][0]
    assert top_source["facility_id"] == 2 # Blood bank has fresh O-
    assert top_source["eligible_units_available"] >= 2
    # Ensure expired units were NOT counted
    assert top_source["days_to_expiry_earliest"] > 0
    assert top_source["confirmation_required"] is True

def test_emergency_simulation():
    sim_payload = {
        "hospital_id": 1,
        "blood_group": "O-",
        "component": "RBC",
        "units_required": 2,
        "urgency": "Critical",
        "patient_id_anon": "SIM-TEST-PATIENT-1",
        "auto_fulfill": True
    }
    res = client.post("/api/emergency/simulate", json=sim_payload)
    assert res.status_code == 201
    data = res.json()
    assert data["request_code"].startswith("LL-")
    assert data["status"] == "Fulfilled"
    assert data["units_fulfilled"] == 2
    assert data["compatibility"]["is_compatible"] is True
    assert data["matched_source"] is not None
    assert data["matched_source"]["id"] == 2
    assert data["inventory_batch"] is not None
    assert data["inventory_batch"]["units_reserved"] == 2
    assert data["dispatch_slip"] is not None
    assert data["dispatch_slip"]["slip_number"].startswith("DSP-")
    assert len(data["status_timeline"]) >= 3


def test_hospital_network_distance_sorting():
    res = client.get("/api/hospitals/network?lat=40.7128&lng=-74.0060")
    assert res.status_code == 200
    data = res.json()
    assert data["network_count"] == 2
    assert data["facilities"][0]["id"] == 1
    assert data["facilities"][0]["distance_km"] == 0.0
    assert data["facilities"][1]["distance_km"] > 0


def test_nearby_hospitals_and_geocode_endpoints(monkeypatch):
    async def mock_find_nearby(lat: float, lng: float, radius_km: float = 10.0):
        return {
            "current_location": {
                "latitude": lat,
                "longitude": lng,
                "display_name": "Test Area, Test City",
                "locality": "Test Area",
                "city": "Test City",
                "state": "TS",
                "country": "Testland",
            },
            "radius_km": radius_km,
            "nearby_hospitals": [
                {
                    "id": "osm-n-1",
                    "name": "City Trauma Center",
                    "facility_type": "hospital",
                    "address": "1 Main St",
                    "city": "Test City",
                    "state": "TS",
                    "latitude": lat + 0.005,
                    "longitude": lng + 0.005,
                    "distance_km": 0.7,
                    "contact_phone": "+1-555-9999",
                    "website": "",
                    "opening_hours": "24/7",
                    "emergency_capable": True,
                    "is_partner": False,
                    "source": "OpenStreetMap",
                }
            ],
            "nearby_count": 1,
            "live_source": "OpenStreetMap",
        }

    async def mock_geocode(q: str):
        if q.lower() == "unknownplace_xyz":
            return None
        return {
            "latitude": 13.0827,
            "longitude": 80.2707,
            "display_name": "Chennai, Tamil Nadu, India",
            "city": "Chennai",
            "state": "Tamil Nadu",
            "country": "India",
        }

    monkeypatch.setattr("backend.routes.hospitals.find_nearby_real_hospitals", mock_find_nearby)
    monkeypatch.setattr("backend.routes.hospitals.forward_geocode", mock_geocode)

    res = client.get("/api/hospitals/nearby?lat=40.7128&lng=-74.0060&radius_km=5")
    assert res.status_code == 200
    body = res.json()
    assert body["nearby_count"] == 1
    assert body["nearby_hospitals"][0]["name"] == "City Trauma Center"
    assert body["partner_facilities"][0]["id"] == 1
    assert body["partner_facilities"][0]["distance_km"] == 0.0

    geo_ok = client.get("/api/hospitals/geocode?q=Chennai")
    assert geo_ok.status_code == 200
    assert geo_ok.json()["city"] == "Chennai"

    geo_missing = client.get("/api/hospitals/geocode?q=unknownplace_xyz")
    assert geo_missing.status_code == 404


