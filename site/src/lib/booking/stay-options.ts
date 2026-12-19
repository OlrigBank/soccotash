import { standardStays } from '../stay-presentation';
import { getProperty, type PropertyConfig } from './config';
import { formatDate, parseDate, nightsBetween } from './dates';
import { getBlocks } from './repository';
import { refreshPublicAvailability } from './public-availability';
import { compatibilityGuestTotal, type PartyComposition } from './party-composition';
import { assessPublishedOccupancy } from '../occupancy/assessment';
import { getPublishedPricingPlan } from '../pricing/repository';
import { evaluateStayRestrictions, minimumStayForArrival } from '../pricing/engine';
import { quotePublishedPlan } from '../pricing/public';
import { stayQuotePayload } from './stay-quote';
import { rangeIsBlocked, type StayOption, type StayOptionsResponse } from './booking-panel';

export type StayOptionsInput = PartyComposition & {
  pets: number; from: string; to: string; arrival: string; departure: string; bookingDate: string;
};
const addDays = (date: string, count: number) => formatDate(new Date(parseDate(date).getTime() + count * 86_400_000));
const datesBetween = (from: string, to: string) => Array.from({ length: Math.max(0, nightsBetween(from, to)) }, (_, index) => addDays(from, index));

/** Each candidate covers a whole range. Never union nights from different stays. */
export async function getStayOptions(input: StayOptionsInput, excludeBookingId?: string): Promise<StayOptionsResponse> {
  const properties = standardStays.map(stay => getProperty(stay.id)).filter((property): property is PropertyConfig => Boolean(property));
  const refreshes = new Map<string, Promise<string | undefined>>();
  const visibleDates = datesBetween(input.from, input.to).filter(date => date >= input.bookingDate);
  const outcomes = await Promise.allSettled(properties.map(async property => {
    const refreshWarning = await refreshPublicAvailability(property, refreshes);
    const rangeFrom = input.arrival && input.arrival < input.from ? input.arrival : input.from;
    const visibleHorizon = addDays(input.to, 365);
    const arrivalHorizon = input.arrival ? addDays(input.arrival, 366) : visibleHorizon;
    const horizon = arrivalHorizon > visibleHorizon ? arrivalHorizon : visibleHorizon;
    const [plan, occupancy, blocks] = await Promise.all([
      getPublishedPricingPlan(property.id),
      assessPublishedOccupancy(property.id, { adults: input.adults, children: input.children, infants: input.infants, pets: input.pets, serviceAnimals: 0 }),
      getBlocks(property.id, rangeFrom, horizon, excludeBookingId),
    ]);
    const pricingInput = (arrival: string, departure: string) => ({
      propertyId: property.id, arrival, departure, bookingDate: input.bookingDate,
      guests: compatibilityGuestTotal(input), pets: input.pets, channel: 'direct', cancellationPlan: 'flexible',
    });
    const minimumNightsByArrival = Object.fromEntries([...new Set([...visibleDates, ...(input.arrival ? [input.arrival] : [])])].map(arrival => [arrival,
      minimumStayForArrival(plan, pricingInput(arrival, addDays(arrival, 1)), property.minimumNights),
    ]));
    const option: StayOption = {
      propertyId: property.id, name: property.name, listingSlug: property.listingSlug, status: 'available', reason: '',
      minimumNightsByArrival, arrivalDates: [], departureDates: [], refreshWarning,
    };
    if (occupancy.result.outcome !== 'standard') {
      option.status = 'unsuitable';
      option.reason = occupancy.result.reasons.map(reason => reason.message).join(' ');
      return option;
    }
    if (!plan) {
      option.status = 'price_unavailable'; option.reason = 'A published price is unavailable for this stay.';
      return option;
    }
    const quoteCache = new Map<string, ReturnType<typeof stayQuotePayload> | null>();
    const checkRange = (arrival: string, departure: string) => {
      const key = `${arrival}/${departure}`;
      if (quoteCache.has(key)) return quoteCache.get(key)!;
      const nights = nightsBetween(arrival, departure);
      const candidate = pricingInput(arrival, departure);
      if (nights < property.minimumNights || nights > 365 || rangeIsBlocked(blocks, arrival, departure)
        || evaluateStayRestrictions(plan.rules, candidate).some(rule => rule.violated)) {
        quoteCache.set(key, null); return null;
      }
      const quote = stayQuotePayload(property.id, occupancy, quotePublishedPlan(plan, candidate));
      quoteCache.set(key, quote);
      return quote;
    };
    const earliestDepartures = new Map<string, string | null>();
    const earliestDeparture = (arrival: string) => {
      if (earliestDepartures.has(arrival)) return earliestDepartures.get(arrival)!;
      const minimum = minimumNightsByArrival[arrival];
      if (minimum === null || rangeIsBlocked(blocks, arrival, addDays(arrival, 1))) {
        earliestDepartures.set(arrival, null); return null;
      }
      // A departure may coincide with the next occupied night, but cannot cross it.
      const nextBlock = blocks.filter(block => block.startsOn > arrival).map(block => block.startsOn).sort()[0];
      const maximum = nextBlock ? Math.min(365, nightsBetween(arrival, nextBlock)) : 365;
      for (let nights = minimum; nights <= maximum; nights += 1) {
        const departure = addDays(arrival, nights);
        if (checkRange(arrival, departure)?.eligible) {
          earliestDepartures.set(arrival, departure); return departure;
        }
      }
      earliestDepartures.set(arrival, null); return null;
    };
    option.arrivalDates = visibleDates.filter(arrival => Boolean(earliestDeparture(arrival)));
    if (input.arrival) {
      option.earliestDeparture = earliestDeparture(input.arrival);
      option.departureDates = visibleDates.filter(departure => departure > input.arrival && checkRange(input.arrival, departure)?.eligible);
      if (!input.departure && !option.earliestDeparture) {
        option.status = 'unavailable'; option.reason = 'No permitted departure for this arrival. Choose another arrival date.';
      }
    }
    if (input.arrival && input.departure) {
      const quote = checkRange(input.arrival, input.departure);
      if (quote?.eligible) { option.status = 'matching'; option.quote = quote; }
      else {
        option.status = quote?.bookingOutcome === 'price_unavailable' ? 'price_unavailable' : 'unavailable';
        option.reason = rangeIsBlocked(blocks, input.arrival, input.departure) ? 'Unavailable for these dates.'
          : nightsBetween(input.arrival, input.departure) < (minimumNightsByArrival[input.arrival] ?? 366)
            ? `Requires at least ${minimumNightsByArrival[input.arrival]} nights for this arrival.`
            : quote?.message || 'These dates do not meet this stay’s booking rules.';
      }
    }
    return option;
  }));
  const stays = outcomes.map((result, index): StayOption => result.status === 'fulfilled' ? result.value : {
    propertyId: properties[index].id, name: properties[index].name, listingSlug: properties[index].listingSlug,
    status: 'unknown', reason: 'This stay could not be checked. Retry to check it.',
    minimumNightsByArrival: {}, arrivalDates: [], departureDates: [],
  });
  const candidates = stays.filter(stay => !['unsuitable', 'unknown', 'price_unavailable'].includes(stay.status) && (!input.arrival || Boolean(stay.earliestDeparture)));
  const departureDates = [...new Set(stays.flatMap(stay => stay.departureDates))].sort();
  return {
    from: input.from, to: input.to, arrival: input.arrival, departure: input.departure, stays,
    arrivalDates: [...new Set(stays.flatMap(stay => stay.arrivalDates))].sort(), departureDates,
    tooShortDepartureDates: input.arrival ? visibleDates.filter(date => date > input.arrival && !departureDates.includes(date)
      && candidates.length > 0 && candidates.every(stay => nightsBetween(input.arrival, date) < (stay.minimumNightsByArrival[input.arrival] ?? 366))) : [],
  };
}
