export type StaySelection = {
  propertyId: string;
  arrival: string;
  departure: string;
  adults: number;
  children: number;
  infants: number;
  pets: number;
};

export type PanelQuote = {
  bookingOutcome?: import('./direct-offer').BookingOutcome;
  reasonCodes?: string[];
  automaticOffer?: boolean;
  reviewReason?: string | null;
  pricingAvailable?: boolean;
  administratorPriced?: boolean;
  hostDecisionRequired?: boolean;
  eligible?: boolean;
  currency?: string;
  nights?: number;
  guestTotalPence?: number;
  plan?: { id?: string; version?: number };
  lines?: Array<{ label?: string; detail?: string; amountPence?: number }>;
  restrictions?: string[];
  warnings?: string[];
  message?: string;
  error?: string;
  estimatedPricing?: { currency?: string; nights?: number; guestTotalPence?: number } | null;
};

export type BookingPanelState = { selection: StaySelection; quote: PanelQuote | null };
export type BookingPanelCheck = { initialContinuation: boolean; checking: boolean; error: string };
export type BookingPanelElement = HTMLElement & {
  bookingPanel?: {
    getState: () => BookingPanelState;
    getCheckState: () => BookingPanelCheck;
    check: () => void;
    invalidate: () => void;
    setQuote: (quote: PanelQuote) => void;
  };
};

export type AvailabilityBlock = { startsOn: string; endsOn: string };

export function rangeIsBlocked(blocks: AvailabilityBlock[], start: string, end: string): boolean {
  return blocks.some((block) => block.startsOn < end && block.endsOn > start);
}

export function nightIsBlocked(blocks: AvailabilityBlock[], date: string): boolean {
  return blocks.some((block) => block.startsOn <= date && date < block.endsOn);
}

export type StayOption = {
  propertyId: string;
  name: string;
  listingSlug: string;
  status: 'available' | 'matching' | 'unavailable' | 'unsuitable' | 'price_unavailable' | 'unknown';
  reason: string;
  minimumNightsByArrival: Record<string, number | null>;
  arrivalDates: string[];
  departureDates: string[];
  quote?: PanelQuote;
  earliestDeparture?: string | null;
  refreshWarning?: string;
};

export type StayOptionsResponse = {
  from: string;
  to: string;
  arrival: string;
  departure: string;
  stays: StayOption[];
  arrivalDates: string[];
  departureDates: string[];
  tooShortDepartureDates: string[];
};

/** A failed or malformed comparison must never enable dates or stale prices. */
export function isStayOptionsResponse(value: unknown): value is StayOptionsResponse {
  if (!value || typeof value !== 'object') return false;
  const body = value as StayOptionsResponse;
  const date = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const dates = (values: unknown) => Array.isArray(values) && values.every(date);
  const statuses = ['available', 'matching', 'unavailable', 'unsuitable', 'price_unavailable', 'unknown'];
  return date(body.from) && date(body.to) && (body.arrival === '' || date(body.arrival)) && (body.departure === '' || date(body.departure))
    && dates(body.arrivalDates) && dates(body.departureDates) && dates(body.tooShortDepartureDates)
    && Array.isArray(body.stays) && body.stays.length <= 3
    && new Set(body.stays.map(stay => stay?.propertyId)).size === body.stays.length
    && body.stays.every(stay => stay && ['main-house', 'whole-property', 'cottage'].includes(stay.propertyId)
      && typeof stay.name === 'string' && typeof stay.listingSlug === 'string' && typeof stay.reason === 'string' && statuses.includes(stay.status)
      && dates(stay.arrivalDates) && dates(stay.departureDates)
      && stay.minimumNightsByArrival && typeof stay.minimumNightsByArrival === 'object' && !Array.isArray(stay.minimumNightsByArrival)
      && Object.entries(stay.minimumNightsByArrival).every(([arrival, minimum]) => date(arrival) && (minimum === null || (Number.isInteger(minimum) && minimum >= 1 && minimum <= 365)))
      && (stay.status !== 'matching' || (stay.quote?.pricingAvailable === true && ['payment', 'review'].includes(stay.quote.bookingOutcome || '')
        && Number.isSafeInteger(stay.quote.guestTotalPence) && Number(stay.quote.guestTotalPence) > 0 && /^[A-Z]{3}$/.test(stay.quote.currency || ''))));
}
