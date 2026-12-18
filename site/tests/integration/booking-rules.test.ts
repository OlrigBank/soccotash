import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createLocalFixtureDatabase } from '../../../tests/support/local-fixture-database.mjs';
import { directOfferDecision } from '../../src/lib/booking/direct-offer.ts';
import { getPool } from '../../src/lib/booking/db.ts';
import { registerHooks } from 'node:module';
registerHooks({resolve(specifier,context,next){try{return next(specifier,context)}catch(error){if(!specifier.startsWith('.')||/\.[a-z0-9]+$/i.test(specifier))throw error;return next(`${specifier}.ts`,context)}}});

const scenarios = JSON.parse(await readFile(new URL('../../../tests/fixtures/booking-rules/scenarios.json', import.meta.url), 'utf8'));

test('booking catalogue, shared-resource races and published review setting', async t => {
  const repository = await import('../../src/lib/booking/repository.ts');
  const { assessPublishedOccupancy } = await import('../../src/lib/occupancy/assessment.ts');
  const { getPublishedPricingQuote } = await import('../../src/lib/pricing/public.ts');
  const { createDraftFromPlan,setDraftPlanReview,publishPricingPlan } = await import('../../src/lib/pricing/repository.ts');
  const fixture = await createLocalFixtureDatabase('booking_rules');
  const db = fixture.database;
  try {
    await db.query("UPDATE pricing_plans SET status='archived' WHERE status='published'");
    for (const property of ['main-house','cottage','whole-property','bespoke-arrangement']) {
      const plan = (await db.query("INSERT INTO pricing_plans(property_id,name,status,version,published_at) VALUES($1,'Rule fixture','published',100,NOW()) RETURNING id", [property])).rows[0];
      await db.query(`INSERT INTO pricing_rules(plan_id,type,name,action) VALUES($1,'default_nightly_price','Nightly','{"amountPence":30000}')`, [plan.id]);
      for(const [type,action] of [['deposit_percentage',{percentage:25}],['initial_payment_deadline',{days:7}],['balance_payment_deadline',{days:42}]]) await db.query('INSERT INTO pricing_rules(plan_id,type,name,action,position) VALUES($1,$2,$2,$3::jsonb,(SELECT COALESCE(MAX(position),0)+10 FROM pricing_rules WHERE plan_id=$1))',[plan.id,type,JSON.stringify(action)]);

    }
    await db.query("UPDATE occupancy_policies SET status='archived' WHERE status='published'");
    const policies = new Map<string,string>();
    for (const property of ['main-house','cottage','whole-property','bespoke-arrangement']) {
      const policy=(await db.query("INSERT INTO occupancy_policies(property_id,name,status,version,published_at) VALUES($1,'Rule fixture','published',100,NOW()) RETURNING id",[property])).rows[0];
      policies.set(property,policy.id);
      for(const subject of ['guests','adults','children','infants','pets','service_animals']) await db.query("INSERT INTO occupancy_rules(policy_id,subject,maximum_standard_count,exceed_outcome) VALUES($1,$2,12,'host_decision_required')",[policy.id,subject]);
    }
    for (const scenario of scenarios) await t.test(scenario.id, async () => {
      await db.query('DELETE FROM provisional_bookings');
      await db.query('DELETE FROM booking_blocks');
      let id;
      if (scenario.existing) {
        if (scenario.source === 'import') await db.query(`INSERT INTO booking_blocks(property_id,starts_on,ends_on,source,external_uid) VALUES($1,'2099-06-10','2099-06-14','airbnb',$2)`, [scenario.existing, scenario.id]);
        else id = (await db.query(`INSERT INTO provisional_bookings(property_id,arrival,departure,guests,guest_name,guest_email,status) VALUES($1,'2099-06-10','2099-06-14',2,'Scenario','scenario@example.test',$2) RETURNING id`, [scenario.existing, scenario.status || 'confirmed'])).rows[0].id;
      }
      const blocks = await repository.getBlocks(scenario.requested, scenario.from || '2099-06-10', scenario.to || '2099-06-14', scenario.excludeSelf ? String(id) : undefined);
      await db.query("UPDATE occupancy_policies SET status='published' WHERE id=ANY($1::bigint[])", [[...policies.values()]]);
      await db.query("UPDATE occupancy_rules SET maximum_standard_count=12 WHERE subject='pets'");
      if(scenario.maximumPets !== undefined) await db.query("UPDATE occupancy_rules SET maximum_standard_count=$2 WHERE policy_id=$1 AND subject='pets'",[policies.get(scenario.requested),scenario.maximumPets]);
      if(scenario.policyPublished === false) await db.query("UPDATE occupancy_policies SET status='archived' WHERE id=$1",[policies.get(scenario.requested)]);
      const assessment=await assessPublishedOccupancy(scenario.requested,scenario.party);
      const decision = directOfferDecision({ propertyId: scenario.requested, available: blocks.length === 0, occupancyOutcome: assessment.result.outcome, promoCode: scenario.promoCode,
        pricingQuote: scenario.priced === false ? null : { plan: { requiresReview: scenario.requiresReview }, result: { eligible: scenario.eligible !== false, guestTotalPence: scenario.total ?? 120000 } } });
      assert.equal(decision.bookingOutcome, scenario.expected);
      assert.deepEqual(decision.reasonCodes,scenario.expectedReason ? [scenario.expectedReason] : []);
    });
    await db.query('DELETE FROM provisional_bookings'); await db.query('DELETE FROM booking_blocks');
    const request = async (propertyId: string) => {
      const pricingQuote = await getPublishedPricingQuote({propertyId,arrival:'2099-07-10',departure:'2099-07-14',bookingDate:'2099-01-01',guests:2,pets:0,channel:'direct',cancellationPlan:'flexible'});
      return {propertyId,arrival:'2099-07-10',departure:'2099-07-14',guests:2,pets:0,name:'Race fixture',email:'race@example.test',pricingQuote,publishDirectOffer:true,occupancyAssessment:{policyId:null,policyVersion:null,input:{adults:2,children:0,infants:0,pets:0,serviceAnimals:0},result:{outcome:'standard' as const,reasons:[]},standardThresholds:{},assessedAt:new Date().toISOString()}};
    };
    for (const [left,right,expected] of [['whole-property','main-house',1],['whole-property','cottage',1],['main-house','cottage',2]] as const) await t.test(`concurrent ${left} / ${right}`, async () => {
      await db.query('DELETE FROM provisional_bookings');
      const inputs = await Promise.all([request(left),request(right)]);
      const results = await Promise.allSettled(inputs.map(input => repository.createProvisionalBooking(input)));
      assert.equal(results.filter(r => r.status === 'fulfilled').length, expected);
      for (const result of results) if(result.status === 'rejected') assert.match(String(result.reason), /DATES_UNAVAILABLE/);
    });
    await db.query('DELETE FROM provisional_bookings');
    await t.test('new Cottage conflict after quoting prevents Max creation', async()=>{
      const input=await request('whole-property');
      await db.query(`INSERT INTO booking_blocks(property_id,starts_on,ends_on,source,external_uid) VALUES('cottage','2099-07-10','2099-07-14','airbnb','late-conflict')`);
      await assert.rejects(repository.createProvisionalBooking(input),/DATES_UNAVAILABLE/);
      await db.query('DELETE FROM booking_blocks');
      assert.equal((await db.query('SELECT count(*)::int AS count FROM provisional_bookings')).rows[0].count,0);
    });
    const {bookerContext}=await import('../../src/lib/booker/context.ts');
    const {reportManualBankTransfer,getBookingPaymentHistory,verifyReportedPayment}=await import('../../src/lib/booking/payment-lifecycle.ts');
    const {recordPaidCheckout}=await import('../../src/lib/booking/stripe-checkout.ts');
    const ownedMax = async () => {
      await db.query('DELETE FROM provisional_bookings');await db.query('DELETE FROM booking_blocks');
      const account=(await db.query('INSERT INTO booker_accounts DEFAULT VALUES RETURNING id')).rows[0];
      const booking=await repository.createProvisionalBooking({...await request('whole-property'),requestJourney:true});
      await db.query('UPDATE provisional_bookings SET booker_account_id=$2 WHERE public_id=$1',[booking.reference,account.id]);
      return {booking,account,run: <T>(action:()=>Promise<T>)=>bookerContext.run({accountId:account.id},action)};
    };
    const addConflict=()=>db.query(`INSERT INTO booking_blocks(property_id,starts_on,ends_on,source,external_uid) VALUES('cottage','2099-07-10','2099-07-14','airbnb','payment-conflict')`);
    await t.test('Cottage conflict after Max offer blocks acceptance',async()=>{
      const {booking,run}=await ownedMax();await addConflict();
      assert.equal(await run(()=>repository.respondToCustomerBookingOffer(booking.reference,'accept',1)),'dates_unavailable');
      assert.equal((await repository.getProvisionalBookingRequest(booking.reference))?.status,'offered');
    });
    await t.test('bank confirmation rechecks resources; balance collection honours an already confirmed booking',async()=>{
      const {booking,run}=await ownedMax();
      assert.equal(await run(()=>repository.respondToCustomerBookingOffer(booking.reference,'accept',1)),'accepted');
      assert.equal(await run(()=>reportManualBankTransfer(booking.reference)),'payment_reported');
      const [report]=await getBookingPaymentHistory(booking.reference);
      await addConflict();assert.equal(await verifyReportedPayment(booking.reference,report.publicId),'dates_unavailable');
      assert.equal((await repository.getProvisionalBookingRequest(booking.reference))?.status,'payment_reported');
      await db.query('DELETE FROM booking_blocks');assert.equal(await verifyReportedPayment(booking.reference,report.publicId),'verified');
      assert.equal(await run(()=>reportManualBankTransfer(booking.reference)),'payment_reported');
      const [balance]=await getBookingPaymentHistory(booking.reference);assert.equal(balance.stage,'balance');
      await addConflict();assert.equal(await verifyReportedPayment(booking.reference,balance.publicId),'verified');
    });
    await t.test('a late card payment with a Cottage conflict requires refund review instead of confirmation',async()=>{
      const {booking,run}=await ownedMax();
      assert.equal(await run(()=>repository.respondToCustomerBookingOffer(booking.reference,'accept',1)),'accepted');
      const [offer]=await repository.getBookingOffers(booking.reference);
      const row=(await db.query('SELECT id,deposit_pence FROM provisional_bookings WHERE public_id=$1',[booking.reference])).rows[0];
      await db.query(`INSERT INTO booking_checkout_attempts(provisional_booking_id,booking_offer_id,stage,amount_pence,currency,status,stripe_session_id) VALUES($1,$2,'deposit',$3,'GBP','open','cs_rules_conflict')`,[row.id,offer.id,row.deposit_pence]);
      await addConflict();
      const result=await recordPaidCheckout({object:'checkout.session',id:'cs_rules_conflict',payment_status:'paid',amount_total:row.deposit_pence,currency:'gbp',client_reference_id:booking.reference,payment_intent:'pi_rules_conflict'});
      assert.equal(result.result,'refund_required');assert.equal((await repository.getProvisionalBookingRequest(booking.reference))?.status,'payment_pending');
    });
    await db.query('DELETE FROM provisional_bookings');await db.query('DELETE FROM booking_blocks');
    await t.test('draft setting is isolated, cloned and published; stale submissions are rejected', async () => {
      const admin = (await db.query("INSERT INTO admin_users(email,display_name,password_hash) VALUES('rules@example.test','Rules','fixture') RETURNING id")).rows[0];
      const original = await request('whole-property');
      const draft = await createDraftFromPlan(original.pricingQuote!.plan.id, String(admin.id));
      assert.equal(draft.requiresReview,false);
      await setDraftPlanReview(draft.id,true);
      assert.equal((await request('whole-property')).pricingQuote!.plan.requiresReview,false);
      await publishPricingPlan(draft.id,String(admin.id));
      const current = await request('whole-property');
      assert.equal(directOfferDecision({propertyId:'whole-property',occupancyOutcome:'standard',pricingQuote:current.pricingQuote}).bookingOutcome,'review');
      await assert.rejects(repository.createProvisionalBooking(original), /published booking plan changed/);
      await assert.rejects(setDraftPlanReview(draft.id,false), /DRAFT_PLAN_NOT_FOUND/);
      const clone = await createDraftFromPlan(draft.id,String(admin.id)); assert.equal(clone.requiresReview,true);
    });
  } finally { await getPool().end(); await fixture.close(); }
});
