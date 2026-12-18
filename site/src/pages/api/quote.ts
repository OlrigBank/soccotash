import { sessionAccount } from '../../lib/booker/accounts.ts';
import { getEditableRequestJourney } from '../../lib/booking/request-journey.ts';
import { directOfferDecision } from '../../lib/booking/direct-offer.ts';
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../lib/admin/auth';
import { getProperty } from '../../lib/booking/config';
import { isIsoDate, nightsBetween } from '../../lib/booking/dates';
import { getBlocks } from '../../lib/booking/repository';
import { getPublishedPricingQuote, publicQuotePayload } from '../../lib/pricing/public';
import type { PricingSimulationInput } from '../../lib/pricing/types';
import { compatibilityGuestTotal, validatePartyComposition } from '../../lib/booking/party-composition';
import { assessPublishedOccupancy } from '../../lib/occupancy/assessment';

export const prerender = false;

function number(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isSameOrigin(request)) return Response.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return Response.json({ error: 'JSON request required.' }, { status: 415 });
  }

  try {
    const raw = await request.json();
    const journey = raw.bookingReference ? await getEditableRequestJourney(String(raw.bookingReference), await sessionAccount(cookies)) : null;
    if (raw.bookingReference && !journey) return Response.json({ error: 'This booking can no longer be edited here. Return to your booking.' }, { status: 409 });
    const propertyId = String(raw.propertyId || '');
    const property = getProperty(propertyId);
    const arrival = String(raw.arrival || '');
    const departure = String(raw.departure || '');
    const party = validatePartyComposition({
      adults: number(raw.adults, number(raw.guests, 1)),
      children: number(raw.children, 0),
      infants: number(raw.infants, 0),
    });
    const guests = compatibilityGuestTotal(party);
    const pets = Math.round(number(raw.pets, 0));
    const nights = isIsoDate(arrival) && isIsoDate(departure) ? nightsBetween(arrival, departure) : 0;
    const today = new Date().toISOString().slice(0, 10);

    if (!property || !isIsoDate(arrival) || !isIsoDate(departure) || arrival < today || nights < property.minimumNights || nights > 365) {
      return Response.json({ error: 'Please provide a valid property and stay.' }, { status: 400 });
    }
    if (!Number.isInteger(pets) || pets < 0) {
      return Response.json({ error: 'Please check the guest and pet numbers.' }, { status: 400 });
    }
    if ((await getBlocks(propertyId, arrival, departure, journey?.id)).length) {
      return Response.json({ ...directOfferDecision({ propertyId, available: false }), error: 'Those dates are unavailable.' }, { status: 409 });
    }

    const occupancyAssessment = await assessPublishedOccupancy(propertyId, {
      ...party, pets, serviceAnimals: 0,
    });
    const input: PricingSimulationInput = {
      propertyId,
      arrival,
      departure,
      bookingDate: today,
      guests,
      pets,
      channel: 'direct',
      cancellationPlan: 'flexible',
    };
    const quote = await getPublishedPricingQuote(input);
    const decision = directOfferDecision({ propertyId, occupancyOutcome: occupancyAssessment.result.outcome, pricingQuote: quote });
    const payload = quote ? publicQuotePayload(quote) : { pricingAvailable: false };
    return Response.json({
      ...payload, ...decision,
      eligible: decision.bookingOutcome === 'payment' || decision.bookingOutcome === 'review',
      occupancyAssessment: { ...occupancyAssessment.result, standardThresholds: occupancyAssessment.standardThresholds },
      error: decision.bookingOutcome === 'unsuitable' ? decision.message : undefined,
    }, { status: decision.bookingOutcome === 'unsuitable' ? 422 : 200, headers: { 'cache-control': 'no-store' } });

  } catch (error) {
    if (error instanceof Error && ['INVALID_PARTY_COMPOSITION', 'INVALID_OCCUPANCY_INPUT'].includes((error as Error & { code?: string }).code || error.message)) {
      return Response.json({ error: 'Please enter at least one adult and non-negative whole-number party counts.' }, { status: 400 });
    }
    console.error(error);
    return Response.json({ error: 'A price could not be calculated.' }, { status: 500 });
  }
};
