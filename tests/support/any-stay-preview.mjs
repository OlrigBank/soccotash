import http from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { createLocalFixtureDatabase } from './local-fixture-database.mjs';

// Disposable policies, prices and calendar blocks; no customer notifications or bookings.
const fixture = await createLocalFixtureDatabase('any_stay_preview');
let server;
const sessionToken = randomBytes(32).toString('base64url');
let editableReference;
try {
  for (const [property, price, minimum, capacity, review] of [
    ['main-house', 20000, 2, 8, false], ['whole-property', 30000, 2, 12, true], ['cottage', 10000, 3, 4, false],
  ]) {
    const plan = (await fixture.database.query('INSERT INTO pricing_plans(property_id,name,status,version,requires_review) VALUES($1,$2,\'published\',1,$3) RETURNING id', [property, `Disposable ${property} prices`, review])).rows[0].id;
    const rules = [
      ['default_nightly_price', { amountPence: price }, {}], ['minimum_stay', { nights: minimum }, {}],
      ['deposit_percentage', { percentage: 25 }, {}], ['initial_payment_deadline', { days: 7 }, {}], ['balance_payment_deadline', { days: 42 }, {}],
    ];
    if (property === 'cottage') rules.push(['minimum_stay', { nights: 4 }, { arrivalDateFrom: '2027-01-01', arrivalDateTo: '2027-01-31' }]);
    const march = { arrivalDateFrom: '2027-03-01', arrivalDateTo: '2027-03-07' };
    if (property === 'main-house') rules.push(['maximum_stay', { nights: 2 }, march], ['departure_day_restriction', { daysOfWeek: [3] }, march]);
    if (property === 'whole-property') rules.push(['arrival_day_restriction', { daysOfWeek: [1] }, march]);
    for (const [position, [type, action, conditions]] of rules.entries()) await fixture.database.query('INSERT INTO pricing_rules(plan_id,type,name,position,action,conditions) VALUES($1,$2,$2,$3,$4,$5)', [plan, type, position, action, conditions]);
    const policy = (await fixture.database.query('INSERT INTO occupancy_policies(property_id,name,status,version) VALUES($1,$2,\'published\',2) RETURNING id', [property, `Disposable ${property} policy`])).rows[0].id;
    for (const [subject, maximum] of [['guests', capacity], ['adults', capacity], ['children', capacity], ['infants', 2], ['pets', property === 'cottage' ? 0 : 2], ['service_animals', 0]]) {
      await fixture.database.query("INSERT INTO occupancy_rules(policy_id,subject,maximum_standard_count,exceed_outcome) VALUES($1,$2,$3,'bespoke')", [policy, subject, maximum]);
    }
  }
  // The house covers the first two nights, the Cottage covers the following
  // nights, but no standard stay covers 20–24 February as a whole.
  for (const [property, startsOn, endsOn] of [
    ['main-house', '2027-02-22', '2027-02-25'], ['cottage', '2027-02-19', '2027-02-22'],
  ]) await fixture.database.query("INSERT INTO booking_blocks(property_id,source,external_uid,starts_on,ends_on) VALUES($1,'manual',$1,$2,$3)", [property, startsOn, endsOn]);
  await fixture.database.query("INSERT INTO calendar_sync_status(property_id,last_success_at,last_attempt_at) VALUES('main-house',NOW(),NOW()),('cottage',NOW(),NOW())");
  const account = (await fixture.database.query('INSERT INTO booker_accounts DEFAULT VALUES RETURNING id')).rows[0].id;
  await fixture.database.query("INSERT INTO booker_sessions(token_hash,account_id,expires_at) VALUES($1,$2,NOW()+INTERVAL '1 hour')", [createHash('sha256').update(sessionToken).digest('hex'), account]);
  const booking = (await fixture.database.query(`INSERT INTO provisional_bookings(property_id,arrival,departure,guests,adults,children,infants,pets,guest_name,guest_email,status,booker_account_id,request_journey_revision)
    VALUES('main-house','2027-04-20','2027-04-23',2,2,0,0,0,'Disposable booker','any-stay@example.invalid','offered',$1,1) RETURNING id, public_id`, [account])).rows[0];
  editableReference = booking.public_id;
  await fixture.database.query(`INSERT INTO booking_offers(provisional_booking_id,line_items,total_pence,recipient_email,subject,customer_status)
    VALUES($1,'[]',60000,'any-stay@example.invalid','Disposable offer','active')`, [booking.id]);
  for (const key of Object.keys(process.env)) if (/^(BOOKING_|BOOKER_|STRIPE_|SMTP_|EMAIL_|RESEND_|TWILIO_|WHATSAPP_)/u.test(key)) delete process.env[key];
  process.env.ASTRO_NODE_AUTOSTART = 'disabled';
  const { handler } = await import('../../site/dist/server/entry.mjs');
  server = http.createServer((request, response) => {
    if (request.method === 'GET' && request.url === '/__any-stay-account/') {
      response.writeHead(200, { 'Set-Cookie': `olrig_booker_session=${sessionToken}; HttpOnly; SameSite=Lax; Path=/`, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify({ bookingReference: editableReference })); return;
    }
    if (!['GET', 'HEAD'].includes(request.method) && !['/api/stay-options/', '/api/quote/'].includes(request.url)) {
      response.writeHead(405); response.end('Disposable read-only preview.'); return;
    }
    handler(request, response);
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(Number(process.env.PORT || 8091), '127.0.0.1', resolve); });
  const stop = async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await fixture.close(); process.exit(0); };
  process.once('SIGINT', stop); process.once('SIGTERM', stop);
} catch (error) { server?.close(); await fixture.close(); throw error; }
