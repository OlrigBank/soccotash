import http from 'node:http';
import { createLocalFixtureDatabase } from './local-fixture-database.mjs';

// Published/draft restrictions are disposable; no real bookings or notifications.
const fixture = await createLocalFixtureDatabase('minimum_stay_preview');
let server;
try {
  const published = (await fixture.database.query("INSERT INTO pricing_plans(property_id,name,status,version) VALUES('cottage','Disposable published Cottage plan','published',1) RETURNING id")).rows[0].id;
  const draft = (await fixture.database.query("INSERT INTO pricing_plans(property_id,name,status,version) VALUES('cottage','Disposable draft Cottage plan','draft',2) RETURNING id")).rows[0].id;
  const rules = [
    ['default_nightly_price', 'Nightly price', {}, { amountPence: 10000 }, true],
    ['minimum_stay', 'Cottage minimum', {}, { nights: 3 }, true],
    ['minimum_stay', 'January arrival minimum', { arrivalDateFrom: '2027-01-01', arrivalDateTo: '2027-01-31' }, { nights: 4 }, true],
    ['minimum_stay', 'Disabled minimum', {}, { nights: 7 }, false],
    ['deposit_percentage', 'Deposit', {}, { percentage: 25 }, true],
    ['initial_payment_deadline', 'Initial payment', {}, { days: 7 }, true],
    ['balance_payment_deadline', 'Balance', {}, { days: 42 }, true],
  ];
  for (const [position, [type, name, conditions, action, enabled]] of rules.entries()) {
    await fixture.database.query('INSERT INTO pricing_rules(plan_id,type,name,position,conditions,action,enabled) VALUES($1,$2,$3,$4,$5,$6,$7)', [published, type, name, position, conditions, action, enabled]);
  }
  await fixture.database.query("INSERT INTO pricing_rules(plan_id,type,name,position,action) VALUES($1,'minimum_stay','Draft minimum',0,'{\"nights\":9}')", [draft]);
  await fixture.database.query("INSERT INTO calendar_sync_status(property_id,last_success_at,last_attempt_at) VALUES('cottage',NOW(),NOW()),('main-house',NOW(),NOW())");
  for (const key of Object.keys(process.env)) if (/^(BOOKING_|BOOKER_|STRIPE_|SMTP_|EMAIL_|RESEND_|TWILIO_|WHATSAPP_)/u.test(key)) delete process.env[key];
  process.env.ASTRO_NODE_AUTOSTART = 'disabled';
  const { handler } = await import('../../site/dist/server/entry.mjs');
  server = http.createServer((request, response) => {
    if (!['GET', 'HEAD'].includes(request.method) && request.url !== '/api/quote/') {
      response.writeHead(405); response.end('Disposable read-only preview.'); return;
    }
    handler(request, response);
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(Number(process.env.PORT || 8089), '127.0.0.1', resolve); });
  const stop = async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await fixture.close(); process.exit(0); };
  process.once('SIGINT', stop); process.once('SIGTERM', stop);
} catch (error) { server?.close(); await fixture.close(); throw error; }
