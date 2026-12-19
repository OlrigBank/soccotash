import assert from 'node:assert/strict';
import test from 'node:test';
import { minimumStayForArrival, simulatePricing } from '../../src/lib/pricing/engine.ts';
import type { PricingConditions, PricingPlan, PricingRule } from '../../src/lib/pricing/types.ts';

const input = { propertyId: 'cottage', arrival: '2027-01-11', bookingDate: '2026-12-19', channel: 'direct', cancellationPlan: 'flexible' };
const rule = (nights: number, conditions: PricingConditions = {}, enabled = true): PricingRule => ({
  id: '1', planId: '1', ruleDefinitionId: null, type: 'minimum_stay', name: 'Minimum stay', position: 0,
  priority: 100, enabled, stackable: true, stackingGroup: null, conditions, action: { nights },
});
const plan = (...rules: PricingRule[]): PricingPlan => ({ id: '1', propertyId: 'cottage', name: 'Fixture', status: 'published', currency: 'GBP', version: 1, basedOnPlanId: null, publishedAt: null, createdAt: '', updatedAt: '', rules });

test('published Cottage restriction supersedes the two-night configuration and matches quote evaluation', () => {
  const published = plan(rule(3));
  assert.equal(minimumStayForArrival(published, input, 2), 3);
  const quote = simulatePricing(published, { ...input, departure: '2027-01-13', guests: 2, pets: 0 });
  assert.equal(quote.eligible, false);
  assert.equal(quote.lines.find(line => line.category === 'restriction')?.detail, 'Requires at least 3 nights.');
  assert.equal(simulatePricing(published, { ...input, departure: '2027-01-14', guests: 2, pets: 0 }).eligible, true);
});

test('the configuration remains a lower bound and applies without a published plan', () => {
  assert.equal(minimumStayForArrival(null, input, 2), 2);
  assert.equal(minimumStayForArrival(plan(rule(1)), input, 2), 2);
  assert.equal(minimumStayForArrival(plan(rule(6, {}, false)), input, 2), 2);
});

test('date, listing, lead time, channel and rate-plan conditions match the quote engine', () => {
  for (const conditions of [
    { arrivalDateFrom: '2027-02-01' }, { arrivalDateTo: '2027-01-10' }, { listingIds: ['main-house'] },
    { minimumLeadDays: 100 }, { maximumLeadDays: 1 }, { channel: 'airbnb' }, { cancellationPlan: 'non_refundable' },
  ]) assert.equal(minimumStayForArrival(plan(rule(7, conditions)), input, 2), 2);
  assert.equal(minimumStayForArrival(plan(rule(3), rule(5, { arrivalDateFrom: '2027-01-11', arrivalDateTo: '2027-01-11' })), input, 2), 5);
});

test('stay-length conditions are evaluated for each candidate rather than taking the largest configured minimum', () => {
  assert.equal(minimumStayForArrival(plan(rule(5, { maximumNights: 2 })), input, 2), 3);
  assert.equal(minimumStayForArrival(plan(rule(5, { minimumNights: 3 })), input, 2), 2);
  assert.equal(minimumStayForArrival(plan(rule(366)), input, 2), null);
});
