export function requestCurrentPosition(options = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser. Enter your city or area instead.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          accuracyMeters: Math.round(pos.coords.accuracy || 0),
        });
      },
      (err) => {
        if (err.code === 1) {
          reject(new Error('Location permission was denied. Allow location access in your browser or search a city below.'));
        } else if (err.code === 2) {
          reject(new Error('Current position is unavailable right now. Please search by city or area instead.'));
        } else if (err.code === 3) {
          reject(new Error('Location lookup timed out. Please try again or search by city.'));
        } else {
          reject(new Error('Unable to read your current location. Search by city or area instead.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
        ...options,
      }
    );
  });
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some((v) => v === null || v === undefined || Number.isNaN(Number(v)))) {
    return null;
  }
  const r = 6371;
  const toRad = (deg) => (Number(deg) * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(r * c * 100) / 100;
}

export function buildDirectionsUrl(destLat, destLng, originLat = null, originLng = null) {
  if (originLat !== null && originLng !== null) {
    return `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${destLat},${destLng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${destLat},${destLng}`;
}

export function watchCurrentPosition(onUpdate, onError, options = {}) {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    onError?.(new Error('Live GPS tracking is not supported by this browser.'));
    return () => {};
  }

  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      onUpdate({
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6)),
        accuracyMeters: Math.round(pos.coords.accuracy || 0),
      });
    },
    (err) => {
      if (err.code === 1) {
        onError?.(new Error('Location permission denied. Enable location permission to use live tracking.'));
      } else {
        onError?.(new Error('Unable to refresh live GPS position right now.'));
      }
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 10000,
      ...options,
    }
  );

  return () => navigator.geolocation.clearWatch(watchId);
}
