import type { PoolClient } from 'pg';
import { getPool } from './db.ts';
import { assertBookingTransitionAllowed } from './lifecycle.ts';
import { insertBotBookingMessage } from './messaging.ts';
import { releaseBookingResourceReservations } from '../accommodation/allocation.ts';

export const PAYMENT_CONFIRMATION_FAILURE_REASON = 'The guest did not confirm the first payment before midnight (UK time). The booking was automatically cancelled and the dates were released.';

// The caller owns the transaction. Locking the booking serialises cancellation
// with reporting and provider confirmation; a report already received is safe.
export async function cancelOverdueInitialPaymentInTransaction(client: PoolClient, bookingId: string): Promise<boolean> {
  const selected = await client.query(`SELECT pb.id, pb.status, pb.initial_payment_confirmation_due_at,
    (SELECT id FROM booking_offers WHERE provisional_booking_id=pb.id AND published_at IS NOT NULL ORDER BY published_at DESC,id DESC LIMIT 1) AS offer_id
    FROM provisional_bookings pb WHERE pb.id=$1
      AND pb.status IN ('offered','offer_accepted','payment_pending')
      AND pb.initial_payment_confirmation_due_at <= clock_timestamp()
      AND NOT EXISTS (SELECT 1 FROM booking_payments bp WHERE bp.provisional_booking_id=pb.id
        AND bp.stage IN ('deposit','full_payment') AND bp.status IN ('reported','verified'))
    FOR UPDATE OF pb`, [bookingId]);
  if (!selected.rowCount) return false;
  const row = selected.rows[0];
  const decision = assertBookingTransitionAllowed({status: row.status, action:'cancel_unconfirmed_payment', actor:'system'});
  await client.query('UPDATE provisional_bookings SET status=$2 WHERE id=$1', [row.id,decision.nextStatus]);
  await client.query("UPDATE booking_checkout_attempts SET status='expired',updated_at=clock_timestamp() WHERE provisional_booking_id=$1 AND stage<>'balance' AND status IN ('creating','open')", [row.id]);
  await releaseBookingResourceReservations(client,String(row.id),'payment_confirmation_not_received');
  const restored = await client.query('DELETE FROM calendar_availability_overrides WHERE provisional_booking_id=$1 RETURNING property_id, available_on::text', [row.id]);
  if (restored.rowCount) await client.query(`INSERT INTO booking_activity(provisional_booking_id,booking_offer_id,actor,event_type,details)
    VALUES($1,$2,'system','booking_availability_overrides_restored',$3::jsonb)`, [row.id,row.offer_id,JSON.stringify({overrides:restored.rows})]);
  await client.query(`INSERT INTO booking_activity(provisional_booking_id,booking_offer_id,actor,event_type,details)
    VALUES($1,$2,'system','booking_cancelled',$3::jsonb)`, [row.id,row.offer_id,JSON.stringify({
    reason:PAYMENT_CONFIRMATION_FAILURE_REASON, reasonCode:'payment_confirmation_not_received',
    lifecycleRule:decision.rule.id,confirmationDueAt:row.initial_payment_confirmation_due_at,
  })]);
  await insertBotBookingMessage(client,{bookingId:row.id,offerId:row.offer_id,body:PAYMENT_CONFIRMATION_FAILURE_REASON,audience:'both',sourceKey:`payment-confirmation-cancelled:${row.id}`});
  return true;
}

export async function cancelElapsedInitialPaymentConfirmations(): Promise<number> {
  const client=await getPool().connect();
  try {
    await client.query('BEGIN');
    const due=await client.query(`SELECT id::text FROM provisional_bookings
      WHERE status IN ('offered','offer_accepted','payment_pending')
      AND initial_payment_confirmation_due_at <= clock_timestamp()
      ORDER BY id FOR UPDATE SKIP LOCKED`);
    let cancelled=0;
    for (const row of due.rows) if (await cancelOverdueInitialPaymentInTransaction(client,row.id)) cancelled++;
    await client.query('COMMIT');return cancelled;
  } catch(error) {await client.query('ROLLBACK');throw error;} finally {client.release();}
}

// Started on runtime requests (including health checks), never during prerender.
// A shared state prevents duplicate timers during development module reloads.
const workerKey=Symbol.for('olrig.initial-payment-confirmation-worker');
type WorkerState={timer:ReturnType<typeof setInterval>;running:boolean};
export function ensurePaymentConfirmationWorker(): void {
  const global=globalThis as typeof globalThis & {[workerKey]?:WorkerState};
  if (!process.env.DATABASE_URL || global[workerKey]) return;
  const tick=async()=>{
    const state=global[workerKey];if (!state || state.running) return;
    state.running=true;
    try {await cancelElapsedInitialPaymentConfirmations();}
    catch(error) {console.error('Payment confirmation deadline processing failed.', error instanceof Error ? error.message : String(error));}
    finally {state.running=false;}
  };
  const timer=setInterval(()=>void tick(),30_000);timer.unref();
  global[workerKey]={timer,running:false};void tick();
}

export function confirmationDeadlineLabel(deadline: string): string {
  return new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'Europe/London'}).format(new Date(new Date(deadline).getTime()-1));
}
