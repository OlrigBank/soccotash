import type { PoolClient } from 'pg';
import { getAvailabilityProperties, getProperties, getPropertiesSharingAnyAvailability } from './config.ts';
import { hasBookingDateConflict } from './status-calendar.ts';

/** Called inside the caller's transaction; every acquisition uses the same order. */
export async function lockAndCheckBookingResources(client: PoolClient, booking: {
  id: string | number; property_id: string; arrival: string; departure: string; originated_as_bespoke?: boolean;
}): Promise<boolean> {
  // Older bookings used the listing slug as their property ID.
  const propertyId = getProperties().find(property => property.id === booking.property_id || property.listingSlug === booking.property_id)?.id || booking.property_id;
  const resources = getAvailabilityProperties(propertyId);
  if (!resources.length) throw new Error('UNKNOWN_BOOKING_RESOURCE');
  const propertyIds = getPropertiesSharingAnyAvailability(propertyId).flatMap(property => [property.id,property.listingSlug]);
  for (const resource of resources) await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [resource.id]);
  for (const resource of resources) {
    if (await hasBookingDateConflict(client, {
      availabilityPropertyId: resource.id, propertyIds, arrival: booking.arrival, departure: booking.departure,
      excludeBookingId: String(booking.id), applyAvailabilityOverrides: booking.originated_as_bespoke === true,
    })) return true;
  }
  return false;
}
