/** OCPI 2.2.1 standard response envelope. */
export interface OcpiResponse<T> {
  data: T
  status_code: number
  status_message?: string
  timestamp: string
}

/** OCPI 2.2.1 EVSE status values. */
export type EvseStatus =
  | 'AVAILABLE'
  | 'BLOCKED'
  | 'CHARGING'
  | 'RESERVED'
  | 'OUTOFORDER'
  | 'INOPERATIVE'
  | 'UNKNOWN'

export interface OcpiDisplayText {
  language: string
  text: string
}

/** OCPI 2.2.1 coordinates are serialized as decimal strings. */
export interface OcpiCoordinates {
  latitude: string
  longitude: string
}

export interface OcpiImage {
  url: string
  thumbnail?: string
  category?: string
  type?: string
  width?: number
  height?: number
}

export interface OcpiBusinessDetails {
  name: string
  website?: string
  logo?: OcpiImage
}

export interface OcpiRegularHours {
  weekday: number
  period_begin: string
  period_end: string
}

export interface OcpiExceptionalPeriod {
  period_begin: string
  period_end: string
}

export interface OcpiHours {
  twentyfourseven: boolean
  regular_hours?: OcpiRegularHours[]
  exceptional_openings?: OcpiExceptionalPeriod[]
  exceptional_closings?: OcpiExceptionalPeriod[]
}

export interface OcpiAdditionalGeoLocation {
  latitude: string
  longitude: string
  name?: OcpiDisplayText
}

export interface OcpiConnector {
  id: string
  standard: string
  format: string
  power_type: string
  max_voltage: number
  max_amperage: number
  /** Maximum electric power in watts (W). */
  max_electric_power?: number
  tariff_ids?: string[]
  terms_and_conditions?: string
  last_updated: string
}

export interface OcpiEvse {
  uid: string
  evse_id?: string
  status: EvseStatus
  capabilities?: string[]
  connectors: OcpiConnector[]
  floor_level?: string
  coordinates?: OcpiCoordinates
  physical_reference?: string
  directions?: OcpiDisplayText[]
  parking_restrictions?: string[]
  images?: OcpiImage[]
  last_updated: string
}

export interface OcpiLocation {
  country_code: string
  party_id: string
  id: string
  publish: boolean
  name?: string
  address: string
  city: string
  postal_code?: string
  state?: string
  country: string
  coordinates: OcpiCoordinates
  related_locations?: OcpiAdditionalGeoLocation[]
  parking_type?: string
  evses?: OcpiEvse[]
  directions?: OcpiDisplayText[]
  operator?: OcpiBusinessDetails
  suboperator?: OcpiBusinessDetails
  owner?: OcpiBusinessDetails
  facilities?: string[]
  time_zone: string
  opening_times?: OcpiHours
  charging_when_closed?: boolean
  images?: OcpiImage[]
  energy_mix?: Record<string, unknown>
  last_updated: string
}

export type OcpiPriceComponentType = 'ENERGY' | 'FLAT' | 'PARKING_TIME' | 'TIME'

export interface OcpiPriceComponent {
  type: OcpiPriceComponentType
  price: number
  vat?: number
  step_size: number
}

export interface OcpiTariffRestrictions {
  start_time?: string
  end_time?: string
  start_date?: string
  end_date?: string
  min_kwh?: number
  max_kwh?: number
  min_current?: number
  max_current?: number
  min_power?: number
  max_power?: number
  min_duration?: number
  max_duration?: number
  day_of_week?: string[]
  reservation?: string
}

export interface OcpiTariffElement {
  price_components: OcpiPriceComponent[]
  restrictions?: OcpiTariffRestrictions
}

export interface OcpiPrice {
  excl_vat: number
  incl_vat?: number
}

export interface OcpiTariff {
  country_code: string
  party_id: string
  id: string
  currency: string
  type?: string
  tariff_alt_text?: OcpiDisplayText[]
  tariff_alt_url?: string
  min_price?: OcpiPrice
  max_price?: OcpiPrice
  elements: OcpiTariffElement[]
  start_date_time?: string
  end_date_time?: string
  energy_mix?: Record<string, unknown>
  last_updated: string
}

export interface OcpiPaginationParams {
  offset?: number
  limit?: number
  date_from?: string
  date_to?: string
}
