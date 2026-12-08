import { MapPin, Navigation, SearchX, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { GeolocationCoordinatesState } from '@/hooks/useGeolocation'
import {
  formatDistanceKm,
  formatFullAddress,
  getStationAvailability,
  getStationDistanceKm,
  getStationMaxKwLabel,
  getStationPrimaryPrice,
} from '@/lib/station'
import { cn } from '@/lib/utils'
import type { OcpiLocation, OcpiTariff } from '@/types/ocpi'

interface StationListProps {
  stations: OcpiLocation[]
  tariffsMap: Map<string, OcpiTariff>
  userCoords: GeolocationCoordinatesState | null
  selectedStationId: string | null
  onSelectStation: (stationId: string) => void
  onClearFilters: () => void
  hasActiveFilters: boolean
  isLoading: boolean
}

export function StationList({
  stations,
  tariffsMap,
  userCoords,
  selectedStationId,
  onSelectStation,
  onClearFilters,
  hasActiveFilters,
  isLoading,
}: StationListProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-label="Loading charging stations">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="mt-3 flex gap-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-16" />
            </div>
          </Card>
        ))}
      </div>
    )
  }

  if (stations.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-10 text-center">
          <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <SearchX className="size-5" aria-hidden={true} />
          </div>
          <h2 className="text-base font-medium text-foreground">No stations found</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {hasActiveFilters
              ? 'No charging stations match your current search or availability filter.'
              : 'No charging stations are currently available in the feed.'}
          </p>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              onClick={onClearFilters}
              className="mt-4 min-h-11 px-4"
            >
              Clear filters
            </Button>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <ul className="flex flex-col gap-3" aria-label="Charging stations">
      {stations.map((station) => {
        const isSelected = station.id === selectedStationId
        const { availableCount, totalCount } = getStationAvailability(station)
        const maxKw = getStationMaxKwLabel(station)
        const primaryPrice = getStationPrimaryPrice(station, tariffsMap)
        const distanceLabel = formatDistanceKm(getStationDistanceKm(station, userCoords))
        const fullAddress = formatFullAddress(station)

        return (
          <li key={station.id}>
            <button
              type="button"
              onClick={() => onSelectStation(station.id)}
              aria-pressed={isSelected}
              className={cn(
                'w-full min-h-[44px] rounded-xl text-left transition-colors outline-none',
                'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              )}
            >
              <Card
                className={cn(
                  'transition-colors hover:bg-muted/40',
                  isSelected && 'ring-2 ring-primary bg-muted/30',
                )}
              >
                <CardContent className="flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-base font-semibold text-foreground">
                        {station.name || 'Unnamed Charging Station'}
                      </h2>
                      <p className="mt-0.5 flex items-start gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden={true} />
                        <span className="line-clamp-2">{fullAddress}</span>
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn(
                        'shrink-0 font-medium',
                        availableCount > 0
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-border bg-muted text-muted-foreground',
                      )}
                    >
                      {availableCount}/{totalCount} available
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                    {station.operator?.name && (
                      <span className="font-medium text-foreground">
                        {station.operator.name}
                      </span>
                    )}
                    {maxKw && (
                      <span className="inline-flex items-center gap-1">
                        <Zap className="size-3.5 text-foreground" aria-hidden={true} />
                        Up to {maxKw}
                      </span>
                    )}
                    {primaryPrice && <span>{primaryPrice}</span>}
                    {distanceLabel && (
                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                        <Navigation className="size-3" aria-hidden={true} />
                        {distanceLabel}
                      </span>
                    )}
                    {station.opening_times?.twentyfourseven && (
                      <span className="rounded bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
                        24x7
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
