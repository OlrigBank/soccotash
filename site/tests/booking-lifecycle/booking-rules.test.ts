import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { directOfferDecision } from '../../src/lib/booking/direct-offer.ts';
import { getAvailabilityProperties } from '../../src/lib/booking/config.ts';
import { BOOKING_STATUSES } from '../../src/lib/booking/lifecycle.ts';
import { scenarioTable } from '../../../scripts/booking-rule-scenarios.mjs';
const scenarios = JSON.parse(await readFile(new URL('../../../tests/fixtures/booking-rules/scenarios.json', import.meta.url), 'utf8'));
for (const scenario of scenarios) test(`booking rule: ${scenario.id}`, () => {
  const resources = getAvailabilityProperties(scenario.requested).map(p => p.id);
  const existing = scenario.existing ? getAvailabilityProperties(scenario.existing).map(p => p.id) : [];
  const blocking = scenario.source === 'import' || (BOOKING_STATUSES[(scenario.status || 'confirmed') as keyof typeof BOOKING_STATUSES]?.blocksDates && !(scenario.existing === 'bespoke-arrangement' && scenario.status === 'pending'));
  const overlaps = (scenario.from || '2099-06-10') < '2099-06-14' && (scenario.to || '2099-06-14') > '2099-06-10';
  const available = !(!scenario.excludeSelf && blocking && overlaps && resources.some(p => existing.includes(p)));
  const decision = directOfferDecision({ propertyId: scenario.requested, available,
    occupancyOutcome: scenario.occupancyOutcome === null ? undefined : scenario.occupancyOutcome || 'standard',
    promoCode: scenario.promoCode,
    pricingQuote: scenario.priced === false ? null : { plan: { requiresReview: scenario.requiresReview }, result: { eligible: scenario.eligible !== false, guestTotalPence: scenario.total ?? 120000 } },
  });
  assert.equal(decision.bookingOutcome, scenario.expected);
  assert.deepEqual(decision.reasonCodes, scenario.expectedReason ? [scenario.expectedReason] : []);
  assert.equal(decision.automaticOffer, scenario.expected === 'payment');
  assert.equal(Boolean(decision.reviewReason), scenario.expected === 'review');
});
test('scenario table is generated from the tested catalogue', async () => {
  assert.equal(await readFile(new URL('../../../docs/features/booking-rule-scenarios.md', import.meta.url), 'utf8'), scenarioTable());
});
