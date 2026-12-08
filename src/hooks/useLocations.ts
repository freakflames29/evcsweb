import { keepPreviousData, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { OcpiApiError } from '@/api/client'
import { fetchAllLocations, fetchAllTariffs, fetchLocationById } from '@/api/endpoints'
import { ocpiKeys } from '@/hooks/queryKeys'

const REFETCH_INTERVAL_MS = 60_000

function shouldRetryOcpi(failureCount: number, error: unknown): boolean {
  if (error instanceof OcpiApiError) {
    if (error.httpStatus === 404 || error.statusCode === 2003) {
      return false
    }
  }
  if (axios.isAxiosError(error) && error.response?.status === 404) {
    return false
  }
  return failureCount < 2
}

export function useLocations() {
  return useQuery({
    queryKey: ocpiKeys.locations(),
    queryFn: () => fetchAllLocations(),
    refetchInterval: REFETCH_INTERVAL_MS,
    placeholderData: keepPreviousData,
    retry: shouldRetryOcpi,
  })
}

export function useLocation(locationId: string | null | undefined) {
  return useQuery({
    queryKey: ocpiKeys.location(locationId ?? ''),
    queryFn: () => fetchLocationById(locationId!),
    enabled: Boolean(locationId),
    refetchInterval: REFETCH_INTERVAL_MS,
    placeholderData: keepPreviousData,
    retry: shouldRetryOcpi,
  })
}

export function useTariffs() {
  return useQuery({
    queryKey: ocpiKeys.tariffs(),
    queryFn: () => fetchAllTariffs(),
    refetchInterval: REFETCH_INTERVAL_MS,
    placeholderData: keepPreviousData,
    retry: shouldRetryOcpi,
  })
}
