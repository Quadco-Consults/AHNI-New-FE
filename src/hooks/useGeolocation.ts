import { useState, useCallback } from 'react';

const HARD_TIMEOUT_MS = 6000;

export interface GeolocationCoords {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface GeolocationState {
  coords: GeolocationCoords | null;
  loading: boolean;
  error: string | null;
}

export const useGeolocation = () => {
  const [state, setState] = useState<GeolocationState>({
    coords: null,
    loading: false,
    error: null,
  });

  const getCurrentLocation = useCallback((): Promise<GeolocationCoords> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const error = 'Geolocation is not supported by your browser';
        setState({ coords: null, loading: false, error });
        reject(new Error(error));
        return;
      }

      setState({ coords: null, loading: true, error: null });

      // Hard cap: the browser's own timeout only starts once the user answers the permission prompt,
      // so an unanswered prompt kept "Capturing your location…" on screen for 20s+.
      let settled = false;
      const giveUp = setTimeout(() => {
        if (settled) return;
        settled = true;
        const errorMessage = 'Location not available - continuing without it.';
        setState({ coords: null, loading: false, error: errorMessage });
        reject(new Error(errorMessage));
      }, HARD_TIMEOUT_MS);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (settled) return;
          settled = true;
          clearTimeout(giveUp);
          const coords: GeolocationCoords = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };
          setState({ coords, loading: false, error: null });
          resolve(coords);
        },
        (error) => {
          if (settled) return;
          settled = true;
          clearTimeout(giveUp);
          let errorMessage = 'Unable to retrieve your location';

          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location permission denied. Please enable location access in your browser settings.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information is unavailable.';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out.';
              break;
          }

          setState({ coords: null, loading: false, error: errorMessage });
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: false, // a network fix is enough to check the submission area, and much faster
          timeout: HARD_TIMEOUT_MS,
          maximumAge: 5 * 60 * 1000, // a position from the last 5 minutes is fine
        }
      );
    });
  }, []);

  return {
    ...state,
    getCurrentLocation,
  };
};
