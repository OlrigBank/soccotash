import assert from 'node:assert/strict';
import test from 'node:test';
import { directOfferDecision } from '../../src/lib/booking/direct-offer.ts';
const standard = {propertyId:'main-house',occupancyOutcome:'standard',pricingQuote:{plan:{requiresReview:false},result:{eligible:true,guestTotalPence:120000}}};
test('all suitable priced stays can proceed without a name or promo-code restriction',()=>{
 for(const propertyId of ['main-house','cottage','whole-property','bespoke-arrangement']) {
  const decision=directOfferDecision({...standard,propertyId,promoCode:'SUMMER'});
  assert.equal(decision.bookingOutcome,'payment');assert.equal(decision.reviewReason,null);
 }
});
test('only an explicit plan setting requires review',()=>{
 const decision=directOfferDecision({...standard,pricingQuote:{...standard.pricingQuote,plan:{requiresReview:true}}});
 assert.equal(decision.bookingOutcome,'review');assert.equal(decision.automaticOffer,false);
});
test('unpriced and unsuitable stays are blocked rather than converted to review',()=>{
 for(const total of [0,-1,NaN,Infinity,.5]) assert.equal(directOfferDecision({...standard,pricingQuote:{result:{eligible:true,guestTotalPence:total}}}).bookingOutcome,'price_unavailable');
 assert.equal(directOfferDecision({...standard,occupancyOutcome:'host_decision_required'}).bookingOutcome,'unsuitable');
 assert.equal(directOfferDecision({...standard,pricingQuote:null}).bookingOutcome,'price_unavailable');
});
