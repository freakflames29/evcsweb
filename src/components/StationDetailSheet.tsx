import {
  AlertCircle,
  Building2,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  RefreshCw,
} from 'lucide-react'
import { StatusBadge } from '@/components/StatusBadge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import type { GeolocationCoordinatesState } from '@/hooks/useGeolocation'
import { useLocation } from '@/hooks/useLocations'
import {
  formatKolkataTime,
  formatMaxKw,
  getConnectorPriceDisplay,
  getDirectionsUrl,
} from '@/lib/format'
import {
  formatConnectorStandard,
  formatDistanceKm,
  formatFullAddress,
  getStationDistanceKm,
} from '@/lib/station'
import type { OcpiEvse, OcpiLocation, OcpiTariff } from '@/types/ocpi'

interface StationDetailSheetProps {
  stationId: string | null
  fallbackStation?: OcpiLocation
  tariffsMap: Map<string, OcpiTariff>
  userCoords: GeolocationCoordinatesState | null
  onClose: () => void
}

function EvseCard({
  evse,
  tariffsMap,
}: {
  evse: OcpiEvse
  tariffsMap: Map<string, OcpiTariff>
}) {
  const gunTitle = evse.physical_reference || evse.uid

  return (
    <Card size="sm" className="border bg-card">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <div className="min-w-0">
          <CardTitle className="truncate text-sm font-semibold">{gunTitle}</CardTitle>
          {evse.physical_reference && (
            <p className="truncate text-xs text-muted-foreground">UID: {evse.uid}</p>
          )}
        </div>
        <StatusBadge status={evse.status} />
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {evse.connectors.map((connector) => {
          const priceDisplay = getConnectorPriceDisplay(connector.tariff_ids, tariffsMap)

          return (
            <div
              key={connector.id}
              className="rounded-lg border bg-muted/30 p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  {formatConnectorStandard(connector.standard)}
                </span>
                <span className="text-muted-foreground">
                  {connector.power_type} · {connector.format}
                </span>
              </div>

              <dl className="mt-2.5 grid grid-cols-3 gap-2 border-t pt-2.5">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Max power</dt>
                  <dd className="font-medium text-foreground">
                    {formatMaxKw(connector.max_electric_power)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Voltage</dt>
                  <dd className="font-medium text-foreground">{connector.max_voltage} V</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Current</dt>
                  <dd className="font-medium text-foreground">{connector.max_amperage} A</dd>
                </div>
              </dl>

              <div className="mt-2.5 border-t pt-2">
                <span className="text-[11px] text-muted-foreground">Tariff</span>
                <p className="font-medium text-foreground">{priceDisplay}</p>
              </div>
            </div>
          )
        })}

        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Clock className="size-3 shrink-0" aria-hidden={true} />
          <span>Updated {formatKolkataTime(evse.last_updated)}</span>
        </p>
      </CardContent>
    </Card>
  )
}

export function StationDetailSheet({
  stationId,
  fallbackStation,
  tariffsMap,
  userCoords,
  onClose,
}: StationDetailSheetProps) {
  const {
    data: fetchedStation,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useLocation(stationId)

  const station = fetchedStation ?? fallbackStation
  const open = Boolean(stationId)

  const distanceLabel = station
    ? formatDistanceKm(getStationDistanceKm(station, userCoords))
    : null

  const directionsUrl = station
    ? getDirectionsUrl(
        station.coordinates.latitude,
        station.coordinates.longitude,
        station.name,
      )
    : null

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
    >
      <SheetContent
        side="right"
        className="w-full overflow-y-auto p-0 sm:max-w-lg"
      >
        <SheetHeader className="border-b px-5 py-4 pr-12">
          {isLoading && !station ? (
            <div className="space-y-2">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-full" />
            </div>
          ) : (
            <>
              <SheetTitle className="text-lg font-semibold leading-snug">
                {station?.name || 'Charging Station'}
              </SheetTitle>
              {station && (
                <SheetDescription className="flex items-start gap-1.5 text-sm">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden={true} />
                  <span>{formatFullAddress(station)}</span>
                </SheetDescription>
              )}
            </>
          )}
        </SheetHeader>

        <div className="flex flex-col gap-5 p-5">
          {isError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Unable to load latest station details</AlertTitle>
              <AlertDescription className="mt-1 flex flex-col gap-3">
                <span>
                  {error instanceof Error
                    ? error.message
                    : 'Something went wrong while fetching this station.'}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void refetch()}
                  disabled={isFetching}
                  className="min-h-11 w-fit"
                >
                  <RefreshCw
                    className={`size-4 ${isFetching ? 'animate-spin' : ''}`}
                    aria-hidden={true}
                  />
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {isLoading && !station ? (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-40 w-full rounded-xl" />
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : station ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {station.opening_times?.twentyfourseven && (
                  <Badge variant="secondary" className="font-medium">
                    Open 24x7
                  </Badge>
                )}
                {station.operator?.name && (
                  <Badge variant="outline" className="gap-1 font-medium">
                    <Building2 className="size-3" aria-hidden={true} />
                    <span>{station.operator.name}</span>
                  </Badge>
                )}
                {distanceLabel && (
                  <Badge variant="outline" className="gap-1 font-medium">
                    <Navigation className="size-3" aria-hidden={true} />
                    <span>{distanceLabel} away</span>
                  </Badge>
                )}
              </div>

              {directionsUrl && (
                <Button
                  size="lg"
                  className="min-h-11 w-full justify-center gap-2 text-sm font-medium"
                  render={
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  }
                >
                  <Navigation className="size-4" aria-hidden={true} />
                  <span>Get directions</span>
                  <ExternalLink className="size-3.5 opacity-80" aria-hidden={true} />
                </Button>
              )}

              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="size-3.5 shrink-0" aria-hidden={true} />
                <span>Station updated {formatKolkataTime(station.last_updated)}</span>
              </p>

              <section aria-label="Charging guns">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">
                    Charging guns ({station.evses?.length ?? 0})
                  </h3>
                </div>

                {station.evses && station.evses.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {station.evses.map((evse) => (
                      <EvseCard
                        key={evse.uid}
                        evse={evse}
                        tariffsMap={tariffsMap}
                      />
                    ))}
                  </div>
                ) : (
                  <Card>
                    <CardContent className="py-6 text-center text-sm text-muted-foreground">
                      No charging guns reported for this station.
                    </CardContent>
                  </Card>
                )}
              </section>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}
