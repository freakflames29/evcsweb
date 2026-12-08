import { formatMaxKw, getConnectorPriceDisplay, haversineDistanceKm } from '@/lib/format'
import type { GeolocationCoordinatesState } from '@/hooks/useGeolocation'
import type { OcpiLocation, OcpiTariff } from '@/types/ocpi'

export function parseStationCoords(
  location: OcpiLocation,
): { lat: number; lng: number } | null {
  const lat = Number.parseFloat(location.coordinates.latitude)
  const lng = Number.parseFloat(location.coordinates.longitude)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  return { lat, lng }
}

export function getStationDistanceKm(
  location: OcpiLocation,
  userCoords: GeolocationCoordinatesState | null,
): number | null {
  if (!userCoords) return null
  const coords = parseStationCoords(location)
  if (!coords) return null
  return haversineDistanceKm(
    userCoords.latitude,
    userCoords.longitude,
    coords.lat,
    coords.lng,
  )
}

export function formatDistanceKm(distanceKm: number | null): string | null {
  if (distanceKm == null || !Number.isFinite(distanceKm)) return null
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`
  }
  return `${distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm)} km`
}

export function getStationAvailability(location: OcpiLocation): {
  availableCount: number
  totalCount: number
} {
  const evses = location.evses ?? []
  const availableCount = evses.filter((evse) => evse.status === 'AVAILABLE').length
  return { availableCount, totalCount: evses.length }
}

export function getStationMaxKwLabel(location: OcpiLocation): string | null {
  const evses = location.evses ?? []
  let maxWatts = 0
  for (const evse of evses) {
    for (const connector of evse.connectors) {
      if (connector.max_electric_power && connector.max_electric_power > maxWatts) {
        maxWatts = connector.max_electric_power
      }
    }
  }
  return maxWatts > 0 ? formatMaxKw(maxWatts) : null
}

export function getStationPrimaryPrice(
  location: OcpiLocation,
  tariffsMap: Map<string, OcpiTariff>,
): string | null {
  const evses = location.evses ?? []
  for (const evse of evses) {
    for (const connector of evse.connectors) {
      if (connector.tariff_ids && connector.tariff_ids.length > 0) {
        const display = getConnectorPriceDisplay(connector.tariff_ids, tariffsMap)
        if (display !== 'Tariff unavailable') return display
      }
    }
  }
  return null
}

const STANDARD_LABELS: Record<string, string> = {
  IEC_62196_T2_COMBO: 'CCS2',
  IEC_62196_T2: 'Type 2',
  CHADEMO: 'CHAdeMO',
  IEC_60309_2_single_16: 'Industrial 16A',
  IEC_60309_2_three_16: '3-Phase 16A',
  DOMESTIC_D: 'Domestic (IS 1293)',
  GBT_AC: 'GB/T AC',
  GBT_DC: 'GB/T DC',
}

export function formatConnectorStandard(standard: string): string {
  return STANDARD_LABELS[standard] ?? standard.replace(/_/g, ' ')
}

export function formatFullAddress(location: OcpiLocation): string {
  return [location.address, location.city, location.postal_code]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(', ')
}
