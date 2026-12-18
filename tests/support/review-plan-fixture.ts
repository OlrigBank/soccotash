import type { Client } from 'pg';

// A real priced plan explicitly requiring review keeps account/request tests
// independent of the public policy for unpriced bespoke enquiries.
export async function reviewPlanFixture(db: Client, property = 'bespoke-arrangement') {
  if (!process.env.DATABASE_URL || !['127.0.0.1', 'localhost'].includes(new URL(process.env.DATABASE_URL).hostname)) throw new Error('Review-plan fixtures require an explicit local disposable database.');
  const plans = (await db.query("UPDATE pricing_plans SET status='archived' WHERE property_id=$1 AND status='published' RETURNING id", [property])).rows.map(row => row.id);
  const policies = (await db.query("UPDATE occupancy_policies SET status='archived' WHERE property_id=$1 AND status='published' RETURNING id", [property])).rows.map(row => row.id);
  const plan = (await db.query("INSERT INTO pricing_plans(property_id,name,status,version,published_at,requires_review) SELECT $1,'Disposable review fixture','published',COALESCE(MAX(version),0)+1,NOW(),TRUE FROM pricing_plans WHERE property_id=$1 RETURNING id", [property])).rows[0].id;
  for (const [type, action] of [['default_nightly_price', { amountPence: 30000 }], ['deposit_percentage', { percentage: 25 }], ['initial_payment_deadline', { days: 7 }], ['balance_payment_deadline', { days: 42 }]] as const) await db.query('INSERT INTO pricing_rules(plan_id,type,name,action,position) VALUES($1,$2,$2,$3::jsonb,(SELECT COALESCE(MAX(position),0)+10 FROM pricing_rules WHERE plan_id=$1))', [plan, type, JSON.stringify(action)]);
  const policy = (await db.query("INSERT INTO occupancy_policies(property_id,name,status,version,published_at) SELECT $1,'Disposable review fixture','published',COALESCE(MAX(version),0)+1,NOW() FROM occupancy_policies WHERE property_id=$1 RETURNING id", [property])).rows[0].id;
  for (const subject of ['guests', 'adults', 'children', 'infants', 'pets', 'service_animals']) await db.query("INSERT INTO occupancy_rules(policy_id,subject,maximum_standard_count,exceed_outcome) VALUES($1,$2,12,'host_decision_required')", [policy, subject]);
  return async () => {
    await db.query('DELETE FROM pricing_plans WHERE id=$1', [plan]);
    await db.query('DELETE FROM occupancy_policies WHERE id=$1', [policy]);
    await db.query("UPDATE pricing_plans SET status='published' WHERE id=ANY($1::bigint[])", [plans]);
    await db.query("UPDATE occupancy_policies SET status='published' WHERE id=ANY($1::bigint[])", [policies]);
  };
}
