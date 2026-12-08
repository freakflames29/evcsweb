import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  List,
  Loader2,
  Map as MapIcon,
  Navigation,
  RefreshCw,
  Search,
  WifiOff,
  X,
  Zap,
} from 'lucide-react'
import { StationDetailSheet } from '@/components/StationDetailSheet'
import { StationList } from '@/components/StationList'
import { StationMap } from '@/components/StationMap'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useGeolocation } from '@/hooks/useGeolocation'
import { useLocations, useTariffs } from '@/hooks/useLocations'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { formatUpdatedAgo } from '@/lib/format'
import { getStationAvailability, getStationDistanceKm } from '@/lib/station'
import type { OcpiLocation, OcpiTariff } from '@/types/ocpi'

function getInitialStationId(): string | null {
  if (typeof window === 'undefined') return null
  const params = new URLSearchParams(window.location.search)
  return params.get('station')
}

export function App() {
  const isOnline = useOnlineStatus()
  const {
    coordinates: userCoords,
    error: geoError,
    loading: geoLoading,
    requestLocation,
  } = useGeolocation()

  const locationsQuery = useLocations()
  const tariffsQuery = useTariffs()

  const [searchQuery, setSearchQuery] = useState('')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [sortByDistance, setSortByDistance] = useState(false)
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    getInitialStationId,
  )
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list')
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    if (selectedStationId) {
      url.searchParams.set('station', selectedStationId)
    } else {
      url.searchParams.delete('station')
    }
    window.history.replaceState({}, '', url.toString())
  }, [selectedStationId])

  const tariffsMap = useMemo(() => {
    const map = new Map<string, OcpiTariff>()
    for (const tariff of tariffsQuery.data ?? []) {
      map.set(tariff.id, tariff)
    }
    return map
  }, [tariffsQuery.data])

  const filteredStations = useMemo(() => {
    const allStations: OcpiLocation[] = locationsQuery.data ?? []
    const q = searchQuery.trim().toLowerCase()

    const filtered = allStations.filter((station) => {
      if (availableOnly) {
        const { availableCount } = getStationAvailability(station)
        if (availableCount === 0) return false
      }

      if (!q) return true

      const nameMatch = station.name?.toLowerCase().includes(q) ?? false
      const cityMatch = station.city.toLowerCase().includes(q)
      const postalMatch = station.postal_code?.toLowerCase().includes(q) ?? false
      const addressMatch = station.address.toLowerCase().includes(q)
      return nameMatch || cityMatch || postalMatch || addressMatch
    })

    if (sortByDistance && userCoords) {
      return [...filtered].sort((a, b) => {
        const distA = getStationDistanceKm(a, userCoords) ?? Number.POSITIVE_INFINITY
        const distB = getStationDistanceKm(b, userCoords) ?? Number.POSITIVE_INFINITY
        return distA - distB
      })
    }

    return filtered
  }, [locationsQuery.data, searchQuery, availableOnly, sortByDistance, userCoords])

  const selectedFallbackStation = useMemo(
    () => (locationsQuery.data ?? []).find((s) => s.id === selectedStationId),
    [locationsQuery.data, selectedStationId],
  )

  const hasActiveFilters = searchQuery.trim().length > 0 || availableOnly

  const handleClearFilters = () => {
    setSearchQuery('')
    setAvailableOnly(false)
  }

  const handleDistanceSortClick = () => {
    if (!userCoords) {
      setSortByDistance(true)
      requestLocation()
      return
    }
    setSortByDistance((prev) => !prev)
  }

  const handleRefresh = () => {
    void locationsQuery.refetch()
    void tariffsQuery.refetch()
  }

  const isRefreshing = locationsQuery.isFetching || tariffsQuery.isFetching
  const updatedLabel = locationsQuery.dataUpdatedAt
    ? `Updated ${formatUpdatedAgo(locationsQuery.dataUpdatedAt, nowMs)}`
    : 'Not updated yet'

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Zap className="size-4" aria-hidden={true} />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight sm:text-lg">
                VDYUT Chargers
              </h1>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {updatedLabel}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="min-h-11 gap-2 px-3.5"
            aria-label="Refresh charging stations"
          >
            <RefreshCw
              className={`size-4 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden={true}
            />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5">
        {!isOnline && (
          <Alert>
            <WifiOff className="size-4" />
            <AlertTitle>You are offline</AlertTitle>
            <AlertDescription>
              Showing cached station data. Live availability will resume when your connection
              returns.
            </AlertDescription>
          </Alert>
        )}

        {locationsQuery.isError && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Unable to load charging stations</AlertTitle>
            <AlertDescription className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span>
                {locationsQuery.error instanceof Error
                  ? locationsQuery.error.message
                  : 'An unexpected error occurred while contacting the station feed.'}
              </span>
              <Button
                type="button"
                variant="outline"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="min-h-11"
              >
                <RefreshCw
                  className={`size-4 ${isRefreshing ? 'animate-spin' : ''}`}
                  aria-hidden={true}
                />
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <section
          aria-label="Search and filters"
          className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden={true}
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by station name, city, or pincode..."
              aria-label="Search by station name, city, or pincode"
              className="min-h-11 pr-10 pl-9"
            />
            {searchQuery && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-1.5 size-8 -translate-y-1/2"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border bg-background px-3 text-sm font-medium">
              <Switch
                checked={availableOnly}
                onCheckedChange={(checked) => setAvailableOnly(checked)}
              />
              <span>Available now</span>
            </label>

            <Button
              type="button"
              variant={sortByDistance && userCoords ? 'default' : 'outline'}
              onClick={handleDistanceSortClick}
              disabled={geoLoading}
              aria-pressed={Boolean(sortByDistance && userCoords)}
              className="min-h-11 gap-2 px-3.5"
            >
              {geoLoading ? (
                <Loader2 className="size-4 animate-spin" aria-hidden={true} />
              ) : (
                <Navigation className="size-4" aria-hidden={true} />
              )}
              <span>
                {geoLoading
                  ? 'Locating...'
                  : sortByDistance && userCoords
                    ? 'Sorted by distance'
                    : 'Sort by distance'}
              </span>
            </Button>
          </div>
        </section>

        {geoError && (
          <p className="text-xs text-destructive" role="status">
            Location access unavailable: {geoError}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 lg:hidden">
          <Tabs
            value={mobileView}
            onValueChange={(value) => {
              if (value === 'list' || value === 'map') {
                setMobileView(value)
              }
            }}
            className="w-full"
          >
            <TabsList className="grid h-11 w-full grid-cols-2">
              <TabsTrigger value="list" className="min-h-10 gap-1.5">
                <List className="size-4" aria-hidden={true} />
                <span>List ({filteredStations.length})</span>
              </TabsTrigger>
              <TabsTrigger value="map" className="min-h-10 gap-1.5">
                <MapIcon className="size-4" aria-hidden={true} />
                <span>Map</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(360px,440px)_1fr]">
          <div className={mobileView === 'list' ? 'block' : 'hidden lg:block'}>
            <StationList
              stations={filteredStations}
              tariffsMap={tariffsMap}
              userCoords={userCoords}
              selectedStationId={selectedStationId}
              onSelectStation={setSelectedStationId}
              onClearFilters={handleClearFilters}
              hasActiveFilters={hasActiveFilters}
              isLoading={locationsQuery.isLoading}
            />
          </div>

          <div className={mobileView === 'map' ? 'block' : 'hidden lg:block'}>
            <StationMap
              stations={filteredStations}
              userCoords={userCoords}
              selectedStationId={selectedStationId}
              onSelectStation={setSelectedStationId}
              isLoading={locationsQuery.isLoading}
              visible={mobileView === 'map'}
            />
          </div>
        </div>
      </main>

      <StationDetailSheet
        stationId={selectedStationId}
        fallbackStation={selectedFallbackStation}
        tariffsMap={tariffsMap}
        userCoords={userCoords}
        onClose={() => setSelectedStationId(null)}
      />
    </div>
  )
}

export default App
