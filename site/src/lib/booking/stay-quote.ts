import { directOfferDecision } from './direct-offer';
import { publicQuotePayload } from '../pricing/public';
import type { BookingOccupancyAssessment } from '../occupancy/types';
import type { PublishedPricingQuote } from '../pricing/types';

/** Shared customer-facing result for a single quote and an Any stay match. */
export function stayQuotePayload(propertyId: string, occupancy: BookingOccupancyAssessment, quote: PublishedPricingQuote | null) {
  const decision = directOfferDecision({ propertyId, occupancyOutcome: occupancy.result.outcome, pricingQuote: quote });
  return {
    ...(quote ? publicQuotePayload(quote) : { pricingAvailable: false }), ...decision,
    eligible: decision.bookingOutcome === 'payment' || decision.bookingOutcome === 'review',
    occupancyAssessment: { ...occupancy.result, standardThresholds: occupancy.standardThresholds },
    error: decision.bookingOutcome === 'unsuitable' ? decision.message : undefined,
  };
}
