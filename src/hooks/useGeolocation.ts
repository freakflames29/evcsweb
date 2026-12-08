import { useCallback, useState } from 'react'

export interface GeolocationCoordinatesState {
  latitude: number
  longitude: number
}

export interface UseGeolocationResult {
  coordinates: GeolocationCoordinatesState | null
  error: string | null
  loading: boolean
  requestLocation: () => void
}

/** On-demand browser geolocation hook for "Near me" / distance sorting. */
export function useGeolocation(): UseGeolocationResult {
  const [coordinates, setCoordinates] = useState<GeolocationCoordinatesState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const requestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setError('Geolocation is not supported by your browser.')
      return
    }

    setLoading(true)
    setError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
        setLoading(false)
      },
      (geoError) => {
        setError(geoError.message || 'Unable to retrieve your location.')
        setLoading(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 10_000,
        maximumAge: 60_000,
      },
    )
  }, [])

  return { coordinates, error, loading, requestLocation }
}
