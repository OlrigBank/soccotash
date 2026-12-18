export type BookingOutcome = 'payment' | 'review' | 'unavailable' | 'unsuitable' | 'price_unavailable';
export type BookingDecision = {
  bookingOutcome: BookingOutcome;
  reasonCodes: string[];
  automaticOffer: boolean;
  reviewReason: string | null;
  message: string;
};

/** Review is an explicit published-plan choice, never inferred from a stay name. */
export function directOfferDecision(input: {
  propertyId: string;
  administratorPriced?: boolean;
  occupancyOutcome?: string;
  promoCode?: string;
  available?: boolean;
  pricingQuote?: { plan?: { requiresReview?: boolean }; result: { eligible: boolean; guestTotalPence: number } } | null;
}): BookingDecision {
  let bookingOutcome: BookingOutcome;
  let reason: string;
  let message: string;
  if (input.available === false) {
    bookingOutcome = 'unavailable'; reason = 'dates_unavailable'; message = 'Those dates are unavailable. Please choose different dates.';
  } else if (input.occupancyOutcome !== 'standard') {
    bookingOutcome = 'unsuitable'; reason = 'party_not_suitable'; message = 'This stay is not suitable for your party under its published occupancy rules. Choose another stay or contact Olrig Bank.';
  } else if (input.pricingQuote && !input.pricingQuote.result.eligible) {
    bookingOutcome = 'unsuitable'; reason = 'stay_rules_not_met'; message = 'This stay does not meet the published booking rules. Choose another stay or different dates.';
  } else if (!input.pricingQuote || !Number.isSafeInteger(input.pricingQuote.result.guestTotalPence) || input.pricingQuote.result.guestTotalPence <= 0) {
    bookingOutcome = 'price_unavailable'; reason = 'published_price_unavailable'; message = 'A published price is unavailable for this stay. Contact Olrig Bank to enquire; you cannot continue to payment yet.';
  } else if (input.pricingQuote.plan?.requiresReview === true) {
    bookingOutcome = 'review'; reason = 'plan_requires_review'; message = 'This pricing plan requires review before payment. Send your request to Olrig Bank.';
  } else {
    bookingOutcome = 'payment'; reason = ''; message = 'This stay is available to continue to payment.';
  }
  return { bookingOutcome, reasonCodes: reason ? [reason] : [], automaticOffer: bookingOutcome === 'payment', reviewReason: bookingOutcome === 'review' ? message : null, message };
}
