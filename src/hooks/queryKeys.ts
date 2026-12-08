export const ocpiKeys = {
  all: ['ocpi'] as const,
  locations: () => [...ocpiKeys.all, 'locations'] as const,
  location: (locationId: string) => [...ocpiKeys.locations(), locationId] as const,
  evse: (locationId: string, evseUid: string) =>
    [...ocpiKeys.location(locationId), 'evse', evseUid] as const,
  connector: (locationId: string, evseUid: string, connectorId: string) =>
    [...ocpiKeys.evse(locationId, evseUid), 'connector', connectorId] as const,
  tariffs: () => [...ocpiKeys.all, 'tariffs'] as const,
}
