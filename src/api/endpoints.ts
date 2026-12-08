import { ocpiClient } from '@/api/client'
import type {
  OcpiConnector,
  OcpiEvse,
  OcpiLocation,
  OcpiPaginationParams,
  OcpiTariff,
} from '@/types/ocpi'

const DEFAULT_PAGE_LIMIT = 100
const MAX_PAGINATION_PAGES = 50

function readLinkHeader(headers: Record<string, unknown> | { get?: (name: string) => unknown }): string | undefined {
  if (typeof headers.get === 'function') {
    const val = headers.get('link')
    return typeof val === 'string' ? val : undefined
  }
  const record = headers as Record<string, unknown>
  const val = record.link ?? record.Link
  return typeof val === 'string' ? val : undefined
}

/**
 * Extracts the next page's offset/limit from an RFC 8288 `Link` header with `rel="next"`.
 * Always returns query params rather than the raw URL so requests stay routed through `ocpiClient.baseURL`.
 */
function parseNextPageParams(
  linkHeader: string | undefined,
  currentOffset: number,
  currentLimit: number,
): { offset: number; limit: number } | null {
  if (!linkHeader) return null

  const linkPattern = /<([^>]+)>\s*;([^,]*)/g
  let match: RegExpExecArray | null
  while ((match = linkPattern.exec(linkHeader)) !== null) {
    const href = match[1]
    const paramsPart = match[2]
    if (!/\brel\s*=\s*"?next"?/i.test(paramsPart)) continue

    try {
      const parsed = new URL(href, 'https://placeholder.local')
      const offsetRaw = parsed.searchParams.get('offset')
      const limitRaw = parsed.searchParams.get('limit')
      const nextOffset = offsetRaw !== null ? Number(offsetRaw) : currentOffset + currentLimit
      const nextLimit = limitRaw !== null ? Number(limitRaw) : currentLimit

      if (!Number.isFinite(nextOffset) || nextOffset <= currentOffset) return null
      return {
        offset: nextOffset,
        limit: Number.isFinite(nextLimit) && nextLimit > 0 ? nextLimit : currentLimit,
      }
    } catch {
      return null
    }
  }

  return null
}

async function fetchAllPaginated<T>(
  path: string,
  params?: Pick<OcpiPaginationParams, 'date_from' | 'date_to'>,
): Promise<T[]> {
  const results: T[] = []
  let offset = 0
  let limit = DEFAULT_PAGE_LIMIT

  for (let page = 0; page < MAX_PAGINATION_PAGES; page++) {
    const response = await ocpiClient.get<T[]>(path, {
      params: {
        offset,
        limit,
        ...(params?.date_from ? { date_from: params.date_from } : {}),
        ...(params?.date_to ? { date_to: params.date_to } : {}),
      },
    })

    if (Array.isArray(response.data)) {
      results.push(...response.data)
    }

    const linkHeader = readLinkHeader(
      response.headers as Record<string, unknown> & { get?: (name: string) => unknown },
    )
    const next = parseNextPageParams(linkHeader, offset, limit)
    if (!next) break

    offset = next.offset
    limit = next.limit
  }

  return results
}

export function fetchAllLocations(
  params?: Pick<OcpiPaginationParams, 'date_from' | 'date_to'>,
): Promise<OcpiLocation[]> {
  return fetchAllPaginated<OcpiLocation>('/locations', params)
}

export async function fetchLocationById(locationId: string): Promise<OcpiLocation> {
  const response = await ocpiClient.get<OcpiLocation>(
    `/locations/${encodeURIComponent(locationId)}`,
  )
  return response.data
}

export async function fetchEvse(locationId: string, evseUid: string): Promise<OcpiEvse> {
  const response = await ocpiClient.get<OcpiEvse>(
    `/locations/${encodeURIComponent(locationId)}/${encodeURIComponent(evseUid)}`,
  )
  return response.data
}

export async function fetchConnector(
  locationId: string,
  evseUid: string,
  connectorId: string,
): Promise<OcpiConnector> {
  const response = await ocpiClient.get<OcpiConnector>(
    `/locations/${encodeURIComponent(locationId)}/${encodeURIComponent(evseUid)}/${encodeURIComponent(connectorId)}`,
  )
  return response.data
}

export function fetchAllTariffs(
  params?: Pick<OcpiPaginationParams, 'date_from' | 'date_to'>,
): Promise<OcpiTariff[]> {
  return fetchAllPaginated<OcpiTariff>('/tariffs', params)
}
