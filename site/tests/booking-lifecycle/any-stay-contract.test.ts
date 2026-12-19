import assert from 'node:assert/strict';
import test from 'node:test';
import { isStayOptionsResponse } from '../../src/lib/booking/booking-panel.ts';
const option = () => ({ from: '2026-12-01', to: '2027-02-01', arrival: '2026-12-21', departure: '2026-12-24', arrivalDates: ['2026-12-21'], departureDates: ['2026-12-24'], tooShortDepartureDates: [], stays: [{
  propertyId: 'main-house', name: 'Olrig Bank', listingSlug: 'olrig-bank', status: 'matching', reason: '',
  minimumNightsByArrival: { '2026-12-21': 2 }, arrivalDates: ['2026-12-21'], departureDates: ['2026-12-24'],
  quote: { pricingAvailable: true, bookingOutcome: 'payment', guestTotalPence: 60000, currency: 'GBP' },
}] });
test('only coherent checked comparisons can enable dates and quote choices', () => {
  assert.equal(isStayOptionsResponse(option()), true);
  for (const invalid of [null, {}, { ...option(), stays: null }, { ...option(), departureDates: 'not dates' }, { ...option(), stays: [option().stays[0], option().stays[0]] },
    { ...option(), stays: [{ ...option().stays[0], propertyId: 'bespoke-arrangement' }] },
    { ...option(), stays: [{ ...option().stays[0], quote: { ...option().stays[0].quote, guestTotalPence: -1 } }] },
    { ...option(), stays: [{ ...option().stays[0], minimumNightsByArrival: { '2026-12-21': -1 } }] },
  ]) assert.equal(isStayOptionsResponse(invalid), false);
});
