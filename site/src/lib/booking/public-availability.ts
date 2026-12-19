import { getAvailabilityProperties, type PropertyConfig } from './config';
import { isCalendarStale } from './repository';
import { syncProperty } from './sync';

export async function refreshPublicAvailability(property: PropertyConfig, pending = new Map<string, Promise<string | undefined>>()) {
  const warnings = await Promise.all(getAvailabilityProperties(property).map(resource => {
    if (!pending.has(resource.id)) pending.set(resource.id, (async () => {
      if (await isCalendarStale(resource.id, 30)) {
        try { await syncProperty(resource.id); }
        catch (error) {
          console.error('Calendar refresh failed; serving stored availability.', error);
          return 'The latest Airbnb refresh failed; stored availability is being shown.';
        }
      }
      return undefined;
    })());
    return pending.get(resource.id)!;
  }));
  return warnings.find(Boolean);
}
