import { getPublishedPricingPlan } from './repository';
import { formatDate, parseDate } from '../booking/dates';
import { minimumStayForArrival, simulatePricing } from './engine';
import type { PricingPlan, PricingSimulationInput, PublishedPricingQuote } from './types';
import { customerPricingLines } from './display';

export async function getPublishedPricingQuote(
  input: PricingSimulationInput,
): Promise<PublishedPricingQuote | null> {
  const plan = await getPublishedPricingPlan(input.propertyId);
  return quotePublishedPlan(plan, input);
}

export function quotePublishedPlan(plan: PricingPlan | null, input: PricingSimulationInput): PublishedPricingQuote | null {
  if (!plan) return null;
  return {
    plan: {
      id: plan.id,
      requiresReview: plan.requiresReview === true,
      name: plan.name,
      version: plan.version,
      publishedAt: plan.publishedAt,
    },
    input,
    result: simulatePricing(plan, input),
  };
}

export function publicQuotePayload(quote: PublishedPricingQuote) {
  const { result } = quote;
  return {
    plan: quote.plan,
    pricingAvailable: true,
    eligible: result.eligible,
    currency: result.currency,
    nights: result.nights,
    accommodationPence: result.accommodationPence,
    feesPence: result.feesPence,
    guestTotalPence: result.guestTotalPence,
    averageNightlyPence: result.averageNightlyPence,
    lines: customerPricingLines(result),
    restrictions: result.lines
      .filter((item) => item.category === 'restriction')
      .map((item) => item.detail),
    warnings: result.warnings.filter((warning) => !warning.toLowerCase().includes('conflict')),
  };
}

/** Load the published plan once for all arrivals shown by the calendar. */
export async function getPublishedMinimumStays(
  propertyId: string, from: string, to: string, configuredMinimum: number,
  bookingDate = new Date().toISOString().slice(0, 10),
): Promise<Record<string, number | null>> {
  const plan = await getPublishedPricingPlan(propertyId);
  const minimumNightsByArrival: Record<string, number | null> = {};
  const day = parseDate(from > bookingDate ? from : bookingDate);
  for (; formatDate(day) < to; day.setUTCDate(day.getUTCDate() + 1)) {
    const arrival = formatDate(day);
    minimumNightsByArrival[arrival] = minimumStayForArrival(plan, {
      propertyId, arrival, bookingDate, channel: 'direct', cancellationPlan: 'flexible',
    }, configuredMinimum);
  }
  return minimumNightsByArrival;
}
