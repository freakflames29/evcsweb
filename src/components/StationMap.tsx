import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { Skeleton } from '@/components/ui/skeleton'
import type { GeolocationCoordinatesState } from '@/hooks/useGeolocation'
import { getStationAvailability, parseStationCoords } from '@/lib/station'
import type { OcpiLocation } from '@/types/ocpi'

const DEFAULT_CENTER: [number, number] = [19.786388, 74.070314]
const DEFAULT_ZOOM = 11

function createStationIcon(availableCount: number, isSelected: boolean): L.DivIcon {
  const fill = availableCount > 0 ? '#059669' : '#52525b'
  const stroke = isSelected ? '#18181b' : '#ffffff'
  const strokeWidth = isSelected ? 3 : 2
  const size = isSelected ? 36 : 30

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />
      <path d="M17.2 8.5L11.5 17h4.2l-.9 6.5L20.5 15h-4.2l.9-6.5z" fill="#ffffff" />
    </svg>
  `

  return L.divIcon({
    html: svg,
    className: 'vdyut-station-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    tooltipAnchor: [0, -size / 2],
  })
}

const USER_LOCATION_ICON = L.divIcon({
  html: `
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8" fill="#2563eb" fill-opacity="0.2" />
      <circle cx="10" cy="10" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
    </svg>
  `,
  className: 'vdyut-user-marker',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

interface MapViewportControllerProps {
  stations: OcpiLocation[]
  selectedStationId: string | null
  visible: boolean
}

function MapViewportController({
  stations,
  selectedStationId,
  visible,
}: MapViewportControllerProps) {
  const map = useMap()

  useEffect(() => {
    if (!visible) return
    const timer = window.setTimeout(() => {
      map.invalidateSize()
    }, 50)
    return () => window.clearTimeout(timer)
  }, [map, visible])

  useEffect(() => {
    if (selectedStationId) {
      const selected = stations.find((s) => s.id === selectedStationId)
      const coords = selected ? parseStationCoords(selected) : null
      if (coords) {
        map.panTo([coords.lat, coords.lng], { animate: true })
        return
      }
    }

    const points = stations
      .map((s) => parseStationCoords(s))
      .filter((c): c is { lat: number; lng: number } => c !== null)

    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 13)
    } else if (points.length > 1) {
      const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number]))
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 })
    }
  }, [map, stations, selectedStationId])

  return null
}

interface StationMapProps {
  stations: OcpiLocation[]
  userCoords: GeolocationCoordinatesState | null
  selectedStationId: string | null
  onSelectStation: (stationId: string) => void
  isLoading: boolean
  visible?: boolean
}

export function StationMap({
  stations,
  userCoords,
  selectedStationId,
  onSelectStation,
  isLoading,
  visible = true,
}: StationMapProps) {
  const stationMarkers = useMemo(() => {
    return stations
      .map((station) => {
        const coords = parseStationCoords(station)
        if (!coords) return null
        const { availableCount, totalCount } = getStationAvailability(station)
        return {
          station,
          coords,
          availableCount,
          totalCount,
          icon: createStationIcon(availableCount, station.id === selectedStationId),
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
  }, [stations, selectedStationId])

  if (isLoading) {
    return (
      <div className="h-[420px] w-full overflow-hidden rounded-xl border bg-muted/30 lg:h-[calc(100vh-12rem)] lg:min-h-[480px]">
        <Skeleton className="size-full rounded-none" />
      </div>
    )
  }

  return (
    <div
      className="relative h-[420px] w-full overflow-hidden rounded-xl border bg-muted/20 lg:h-[calc(100vh-12rem)] lg:min-h-[480px]"
      aria-label="Charging stations map"
    >
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom={true}
        className="size-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapViewportController
          stations={stations}
          selectedStationId={selectedStationId}
          visible={visible}
        />

        {userCoords && (
          <Marker
            position={[userCoords.latitude, userCoords.longitude]}
            icon={USER_LOCATION_ICON}
          >
            <Tooltip direction="top" offset={[0, -8]}>
              Your location
            </Tooltip>
          </Marker>
        )}

        {stationMarkers.map(({ station, coords, availableCount, totalCount, icon }) => (
          <Marker
            key={station.id}
            position={[coords.lat, coords.lng]}
            icon={icon}
            eventHandlers={{
              click: () => onSelectStation(station.id),
            }}
          >
            <Tooltip direction="top" offset={[0, -14]}>
              <div className="text-xs">
                <p className="font-semibold">{station.name || 'Charging Station'}</p>
                <p className="text-neutral-600">
                  {availableCount}/{totalCount} guns available
                </p>
              </div>
            </Tooltip>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
