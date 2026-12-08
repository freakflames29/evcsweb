import type { OcpiPriceComponent, OcpiTariff } from '@/types/ocpi'

const kolkataFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
})

/** Formats an ISO-8601 UTC timestamp in Asia/Kolkata (IST). */
export function formatKolkataTime(isoUtc: string): string {
  const date = new Date(isoUtc)
  if (Number.isNaN(date.getTime())) return isoUtc || '—'
  return `${kolkataFormatter.format(date)} IST`
}

/** Formats a relative "updated X ago" label from epoch milliseconds. */
export function formatUpdatedAgo(timestampMs: number, nowMs: number = Date.now()): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) return '—'
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000))
  if (diffSec < 5) return 'just now'
  if (diffSec < 60) return `${diffSec}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDays = Math.floor(diffHr / 24)
  return `${diffDays}d ago`
}

/** Converts OCPI `max_electric_power` (watts) to a kW display string. */
export function formatMaxKw(watts?: number): string {
  if (watts == null || !Number.isFinite(watts) || watts <= 0) return '—'
  const kw = watts / 1000
  return Number.isInteger(kw) ? `${kw} kW` : `${Number(kw.toFixed(1))} kW`
}

function getCurrencyPrefix(currency: string): string {
  return currency.toUpperCase() === 'INR' ? '₹' : `${currency} `
}

function getUnitLabel(type: OcpiPriceComponent['type']): string {
  switch (type) {
    case 'ENERGY':
      return '/kWh'
    case 'TIME':
    case 'PARKING_TIME':
      return '/min'
    case 'FLAT':
      return ' flat'
  }
}

function formatPriceComponent(component: OcpiPriceComponent, currency: string): string {
  const prefix = getCurrencyPrefix(currency)
  const vatRate = component.vat ?? 0
  const total = component.price * (1 + vatRate / 100)
  const formatted = Number.isInteger(total) ? String(total) : total.toFixed(2)
  const unit = getUnitLabel(component.type)
  return vatRate > 0
    ? `${prefix}${formatted}${unit} (incl. ${vatRate}% GST)`
    : `${prefix}${formatted}${unit}`
}

/**
 * Resolves a human-readable price string for a connector's `tariff_ids`.
 * Prefers `tariff_alt_text` (which already includes GST details on VDYUT),
 * falling back to `price` + `vat` from `elements[].price_components`.
 */
export function getConnectorPriceDisplay(
  tariffIds: string[] | undefined,
  tariffsMap: Map<string, OcpiTariff> | Record<string, OcpiTariff>,
): string {
  if (!tariffIds || tariffIds.length === 0) return 'Tariff unavailable'

  const getTariff = (id: string): OcpiTariff | undefined =>
    tariffsMap instanceof Map ? tariffsMap.get(id) : tariffsMap[id]

  for (const id of tariffIds) {
    const tariff = getTariff(id)
    if (!tariff) continue

    const altTexts = tariff.tariff_alt_text
    if (altTexts && altTexts.length > 0) {
      const preferred =
        altTexts.find((entry) => entry.language.toLowerCase().startsWith('en') && entry.text.trim()) ??
        altTexts.find((entry) => entry.text.trim())
      if (preferred) return preferred.text.trim()
    }

    const allComponents = tariff.elements.flatMap((el) => el.price_components)
    const energyComponent =
      allComponents.find((c) => c.type === 'ENERGY') ?? allComponents[0]
    if (energyComponent) {
      return formatPriceComponent(energyComponent, tariff.currency)
    }
  }

  return 'Tariff unavailable'
}

const EARTH_RADIUS_KM = 6371

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180
}

/** Computes great-circle distance in kilometers between two WGS84 coordinates. */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return EARTH_RADIUS_KM * c
}

/** Builds a Google Maps directions URL for the given coordinates. */
export function getDirectionsUrl(
  lat: number | string,
  lon: number | string,
  _name?: string,
): string {
  const destination = `${lat},${lon}`
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`
}
