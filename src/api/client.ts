import axios, { type AxiosResponse } from 'axios'
import type { OcpiResponse } from '@/types/ocpi'

/** Error thrown when an OCPI request fails at the HTTP or OCPI status_code level. */
export class OcpiApiError extends Error {
  readonly statusCode: number
  readonly httpStatus: number | undefined
  readonly timestamp: string | undefined

  constructor(
    message: string,
    statusCode: number,
    httpStatus?: number,
    timestamp?: string,
  ) {
    super(message)
    this.name = 'OcpiApiError'
    this.statusCode = statusCode
    this.httpStatus = httpStatus
    this.timestamp = timestamp
  }
}

function isOcpiEnvelope(value: unknown): value is OcpiResponse<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status_code' in value &&
    typeof (value as { status_code: unknown }).status_code === 'number' &&
    'data' in value
  )
}

/** Shared Axios client for OCPI 2.2.1 endpoints (routed through Vite proxy by default). */
export const ocpiClient = axios.create({
  baseURL: import.meta.env.VITE_OCPI_BASE_URL || '/api/ocpi',
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
})

ocpiClient.interceptors.response.use(
  (response: AxiosResponse<unknown>) => {
    if (isOcpiEnvelope(response.data)) {
      const envelope = response.data
      if (envelope.status_code !== 1000) {
        throw new OcpiApiError(
          envelope.status_message || `OCPI error (status_code ${envelope.status_code})`,
          envelope.status_code,
          response.status,
          envelope.timestamp,
        )
      }
      // Unwrap envelope.data while keeping response.headers (e.g. Link) intact.
      response.data = envelope.data
    }
    return response
  },
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response) {
      const body = error.response.data
      if (isOcpiEnvelope(body)) {
        return Promise.reject(
          new OcpiApiError(
            body.status_message || error.message,
            body.status_code,
            error.response.status,
            body.timestamp,
          ),
        )
      }
      if (
        typeof body === 'object' &&
        body !== null &&
        'status_code' in body &&
        typeof (body as { status_code: unknown }).status_code === 'number'
      ) {
        const errBody = body as {
          status_code: number
          status_message?: string
          timestamp?: string
        }
        return Promise.reject(
          new OcpiApiError(
            errBody.status_message || error.message,
            errBody.status_code,
            error.response.status,
            errBody.timestamp,
          ),
        )
      }
    }
    return Promise.reject(error)
  },
)
