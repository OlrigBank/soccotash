import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { createLocalFixtureDatabase } from '../../../tests/support/local-fixture-database.mjs';
registerHooks({resolve(specifier,context,next){try{return next(specifier,context)}catch(error){if(!specifier.startsWith('.')||/\.[a-z0-9]+$/i.test(specifier))throw error;return next(`${specifier}.ts`,context)}}});

test('first-payment confirmation deadlines cancel and release only unconfirmed bookings', async t => {
  const fixture=await createLocalFixtureDatabase('confirmation_deadline');const db=fixture.database;
  const { getPool }=await import('../../src/lib/booking/db.ts');
  const { cancelElapsedInitialPaymentConfirmations,confirmationDeadlineLabel }=await import('../../src/lib/booking/payment-confirmation-deadline.ts');
  const { bookerContext }=await import('../../src/lib/booker/context.ts');
  const { reportManualBankTransfer,getBookingPaymentHistory,rejectReportedPayment }=await import('../../src/lib/booking/payment-lifecycle.ts');
  const { startCardCheckout,recordPaidCheckout }=await import('../../src/lib/booking/stripe-checkout.ts');
  const { getBlocks }=await import('../../src/lib/booking/repository.ts');
  const create=async(status='payment_pending',overdue=true,balance=30000)=>{
    const account=(await db.query('INSERT INTO booker_accounts DEFAULT VALUES RETURNING id')).rows[0];
    const row=(await db.query(`INSERT INTO provisional_bookings(property_id,arrival,departure,guests,guest_name,guest_email,booker_account_id,status,deposit_pence,balance_due_pence,initial_payment_confirmation_due_at)
      VALUES('whole-property','2099-06-10','2099-06-14',2,'Deadline fixture','deadline@example.test',$1,$2,10000,$3,clock_timestamp()+$4::interval) RETURNING id::text,public_id::text AS reference`,[account.id,status,balance,overdue?'-1 second':'1 hour'])).rows[0];
    const offer=(await db.query(`INSERT INTO booking_offers(provisional_booking_id,line_items,total_pence,recipient_email,subject,customer_status,published_at,delivery_status)
      VALUES($1,'[]',40000,'deadline@example.test','Deadline fixture',$2,clock_timestamp(),'not_requested') RETURNING id`,[row.id,status==='offered'?'active':'accepted'])).rows[0];
    return {...row,offerId:offer.id,run:<T>(fn:()=>Promise<T>)=>bookerContext.run({accountId:account.id},fn)};
  };
  const clean=()=>db.query('DELETE FROM provisional_bookings');
  try {
    await t.test('UK midnight handles winter, summer and both daylight-saving changes',async()=>{
      for(const [input,expected] of [['2027-01-05T23:59:59Z','2027-01-06T00:00:00.000Z'],['2027-06-05T14:00:00Z','2027-06-05T23:00:00.000Z'],['2027-03-28T00:30:00Z','2027-03-28T23:00:00.000Z'],['2027-10-31T00:30:00Z','2027-11-01T00:00:00.000Z']]) {
        assert.equal((await db.query('SELECT booking_initial_payment_deadline($1::timestamptz) AS due',[input])).rows[0].due.toISOString(),expected);
      }
      assert.equal(confirmationDeadlineLabel('2027-06-05T23:00:00Z'),'5 June 2027');
    });
    for(const status of ['offered','offer_accepted','payment_pending']) await t.test(`${status} cancels once with its reason and releases both Max resources`,async()=>{
      await clean();const booking=await create(status);
      await db.query(`INSERT INTO accommodation_resource_reservations(resource_id,provisional_booking_id,booking_offer_id,starts_on,ends_on)
        SELECT id,$1,$2,'2099-06-10','2099-06-14' FROM accommodation_resources WHERE stable_key='olrig-bank-core'`,[booking.id,booking.offerId]);
      await db.query("INSERT INTO calendar_availability_overrides(property_id,available_on,reason,provisional_booking_id) VALUES('main-house','2099-06-10','Fixture',$1)",[booking.id]);
      const results=await Promise.all([cancelElapsedInitialPaymentConfirmations(),cancelElapsedInitialPaymentConfirmations()]);
      assert.equal(results.reduce((sum,n)=>sum+n,0),1);
      assert.equal((await db.query('SELECT status FROM provisional_bookings WHERE id=$1',[booking.id])).rows[0].status,'cancelled');
      assert.equal((await db.query('SELECT release_reason FROM accommodation_resource_reservations WHERE provisional_booking_id=$1',[booking.id])).rows[0].release_reason,'payment_confirmation_not_received');
      assert.equal((await db.query('SELECT count(*)::int AS n FROM calendar_availability_overrides')).rows[0].n,0);
      const activity=(await db.query("SELECT details FROM booking_activity WHERE provisional_booking_id=$1 AND event_type='booking_cancelled'",[booking.id])).rows;
      assert.equal(activity.length,1);assert.equal(activity[0].details.reasonCode,'payment_confirmation_not_received');
      assert.match(activity[0].details.reason,/did not confirm/);
      assert.equal((await getBlocks('main-house','2099-06-10','2099-06-14')).length,0);
      assert.equal((await getBlocks('cottage','2099-06-10','2099-06-14')).length,0);
    });
    await t.test('before the deadline, no cancellation occurs and a bank confirmation preserves the hold',async()=>{
      await clean();const booking=await create('payment_pending',false);
      assert.equal(await cancelElapsedInitialPaymentConfirmations(),0);
      assert.equal(await booking.run(()=>reportManualBankTransfer(booking.reference)),'payment_reported');
      await db.query("UPDATE provisional_bookings SET initial_payment_confirmation_due_at=clock_timestamp()-INTERVAL '1 second' WHERE id=$1",[booking.id]);
      assert.equal(await cancelElapsedInitialPaymentConfirmations(),0);
      assert.equal((await db.query('SELECT status FROM provisional_bookings WHERE id=$1',[booking.id])).rows[0].status,'payment_reported');
      assert.equal((await getBlocks('cottage','2099-06-10','2099-06-14')).length,1);
    });
    await t.test('late bank confirmation cannot revive an unconfirmed booking even before the worker runs',async()=>{
      await clean();const booking=await create();
      assert.equal(await booking.run(()=>reportManualBankTransfer(booking.reference)),'payment_not_due');
      assert.equal((await getBookingPaymentHistory(booking.reference)).length,0);
      assert.equal((await db.query('SELECT status FROM provisional_bookings WHERE id=$1',[booking.id])).rows[0].status,'cancelled');
    });
    await t.test('full payment has the same deadline; an untouched request is not cancelled',async()=>{
      await clean();await create('payment_pending',true,0);await create('pending');
      assert.equal(await cancelElapsedInitialPaymentConfirmations(),1);
      assert.deepEqual((await db.query('SELECT status FROM provisional_bookings ORDER BY id')).rows.map((r:{status:string})=>r.status),['cancelled','pending']);
    });
    await t.test('confirmed deposit/balance bookings and verified first payments are protected',async()=>{
      await clean();const confirmed=await create('confirmed');const paid=await create();
      for(const b of [confirmed,paid]) await db.query("INSERT INTO booking_payments(provisional_booking_id,booking_offer_id,stage,amount_pence,currency,method,status,verified_at) VALUES($1,$2,'deposit',10000,'GBP','bank_transfer','verified',NOW())",[b.id,b.offerId]);
      assert.equal(await cancelElapsedInitialPaymentConfirmations(),0);
      assert.equal(await confirmed.run(()=>reportManualBankTransfer(confirmed.reference)),'payment_reported');
      assert.equal((await getBookingPaymentHistory(confirmed.reference))[0].stage,'balance');
    });
    await t.test('a rejected transfer gets a fixed new UK midnight to correct its payment',async()=>{
      await clean();const booking=await create('payment_pending',false);
      assert.equal(await booking.run(()=>reportManualBankTransfer(booking.reference)),'payment_reported');
      const [report]=await getBookingPaymentHistory(booking.reference);
      await db.query("UPDATE provisional_bookings SET initial_payment_confirmation_due_at=clock_timestamp()-INTERVAL '1 day' WHERE id=$1",[booking.id]);
      assert.equal(await rejectReportedPayment(booking.reference,report.publicId,'Not received'),'rejected');
      const row=(await db.query('SELECT initial_payment_confirmation_due_at=booking_initial_payment_deadline(clock_timestamp()) AS renewed FROM provisional_bookings WHERE id=$1',[booking.id])).rows[0];
      assert.equal(row.renewed,true);assert.equal(await cancelElapsedInitialPaymentConfirmations(),0);
    });
    await t.test('card checkout after the deadline is blocked and a late provider payment cannot confirm the booking',async()=>{
      await clean();const booking=await create();
      process.env.STRIPE_SECRET_KEY='sk_disposable';process.env.STRIPE_WEBHOOK_SECRET='whsec_disposable';
      assert.match((await booking.run(()=>startCardCheckout(booking.reference,'http://127.0.0.1'))).error!,/deadline has passed/);
      await db.query("INSERT INTO booking_checkout_attempts(provisional_booking_id,booking_offer_id,stage,amount_pence,currency,status,stripe_session_id) VALUES($1,$2,'deposit',10000,'GBP','open','cs_deadline_late')",[booking.id,booking.offerId]);
      assert.equal((await recordPaidCheckout({object:'checkout.session',id:'cs_deadline_late',payment_status:'paid',amount_total:10000,currency:'gbp',client_reference_id:booking.reference})).result,'refund_required');
      assert.equal((await db.query('SELECT status FROM provisional_bookings WHERE id=$1',[booking.id])).rows[0].status,'cancelled');
    });
  } finally {await getPool().end();await fixture.close();}
});
