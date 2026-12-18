# First payment due today

The first payment (deposit or full payment) must be made and its confirmation
received before midnight UK time on the day the offer is published. The booking
is confirmed only after verified receipt. This applies to automatic offers and
administrator-published offers; enquiries still awaiting an offer are unaffected.

## Payment page

**Due-today payment schedule** is a custom presentation using a native HTML
`details`/`summary` disclosure. It shows the first amount with a **Due today**
badge and the explicit UK midnight deadline. Where applicable, a second row shows
the remaining balance, its amount and scheduled date. A full-payment booking has
one row. Confirmed and reported payments use **Received** and **Confirmation
received**, rather than continuing to display a demand for payment.

**First-payment deadline notice** is a custom inline notice. It explains the
receipt check, required bank-transfer confirmation and automatic cancellation/date
release. The mobile payment bar also says **due today**. Instructions mention
only enabled payment methods. The bank copy asks the guest to make the payment
and confirm it before midnight; confirmed bookings' balance payments do not carry
this first-payment cancellation warning.

## Deadline and cancellation

Migration `069_initial_payment_confirmation_deadline.sql` stores
`initial_payment_confirmation_due_at`. The database calculates the start of the
following day in `Europe/London`, including summer time and daylight-saving
changes. Publishing an offer fixes this deadline. Page views, requesting bank
details and starting/retrying checkout cannot extend it.

This same-day requirement overrides the historic initial-payment deadline-days
rule for published offers. The plan's deposit percentage and balance deadline
remain effective. Accepted offers snapshot the effective initial deadline.
An administrator rejecting a bank report gives the guest a fresh deadline at the
end of that rejection day to correct the payment; financial terms stay unchanged.

At/after the deadline, an offered, legacy accepted or payment-pending booking with
no reported/verified first payment becomes **cancelled**. Its activity records
`reasonCode: payment_confirmation_not_received` and the reason:

> The guest did not confirm the first payment before midnight (UK time). The booking was automatically cancelled and the dates were released.

The reason is also visible on the payment page and recorded in the private booking
conversation. Active accommodation reservations are released, booking-specific
availability overrides are restored with an audit record, and open initial
checkout attempts are marked expired. Imported blocks and other bookings are
retained. A late card payment uses the existing refund-required path and cannot
revive the cancelled booking.

Bank reports received before midnight protect the hold while Olrig Bank checks
receipt. A verified first payment, a confirmed booking and its balance collection
are protected. Merely requesting bank details or opening card checkout does not
count as payment confirmation.

Cancellation uses booking-row locks, is idempotent and serialises with payment
reporting/provider confirmation. A runtime worker starts on server requests,
including health checks, and sweeps every 30 seconds; multiple instances safely
skip locked rows. It catches up after restart. Availability reads and payment
writes also enforce the deadline synchronously, so the interval cannot be used
to report an overdue payment or retain dates during a new availability check.
No external cron or new credentials are required. The server must be running for
its background sweep; while down, catch-up occurs on restart/first request.

## Rollout

The migration gives existing unpaid offers the remainder of the migration day;
it does not cancel them retrospectively during migration. Already reported and
confirmed bookings are unaffected. The migration has been applied to local dev.
No production database change, deployment or merge has been performed.

## Automated scenarios

`site/tests/integration/payment-confirmation-deadline.test.ts` uses disposable
local data and covers:

| Scenario | Expected result |
| --- | --- |
| Winter, summer, spring/autumn clock changes | Correct next UK midnight |
| Offered / legacy accepted / payment pending after deadline | Cancel once, record reason, release dates/resources |
| Concurrent sweepers | One cancellation activity |
| Before deadline | Payment can be reported |
| Reported before deadline, awaiting host check | Retain hold |
| Late transfer report before the worker runs | Reject report and cancel |
| Deposit vs full payment | Same initial deadline |
| Unpriced enquiry awaiting an offer | No cancellation |
| Confirmed deposit/balance and verified first payment | Protected |
| Rejected bank report | New fixed deadline for correction |
| Late card checkout/provider confirmation | Block checkout; use refund-required path |

Playwright covers the schedule, disclosure keyboard operation, bank confirmation,
full-payment row, all payment-method flags and unattended worker cancellation.
The worker test polls a fixture database-only endpoint, so it proves cancellation
without an application page request triggering the sweep.

## Verification completed

| Check | Result |
| --- | --- |
| Lifecycle and source-contract tests | 336 passed |
| Full integration suite | 114 passed |
| Final focused deadline integration suite | 11 passed |
| Saved-request / payment journeys | 34 passed; 2 intentional timer duplicates skipped |
| Payment layouts / enabled-method flags | 12 passed |
| Simulated card deposit and balance completion | 3 passed |
| Astro check | 0 errors, 0 warnings; 3 existing hints |
| Production build | Passed |

The unattended Playwright case observed cancellation by the actual background
worker in approximately 28 seconds, polling only its database-only fixture route.
No page visit or explicit sweep caused that cancellation. The final rerun uses
separate date ranges for standard preview stays, fixed rule scenarios and full
payments to prevent fixture overlap.

Chrome DevTools inspected the rebuilt application at **320×800**, **390×844**,
**768×1024** and **1440×900**. There was no document or schedule overflow. The
schedule's native disclosure worked with Enter, showed a visible focus outline,
and retained its accessible name. Submitting without bank-transfer confirmation
focused the required native checkbox and did not report payment. Confirmed and
reported states showed Received / Confirmation received and removed the due-today
notice. Desktop has two columns; phone/tablet stack the panels. The phone
screenshot was visually inspected. No browser console errors or unexpected
network requests were observed.

Mobile and desktop Lighthouse audits each scored **100 accessibility**, **100
best practices** and **100 agentic browsing**. SEO scored 66 solely because the
private booking page is intentionally `noindex`; this protection remains in
place. No applicable audit failures remained on the changed payment page.
The earlier mobile listing-page layout-shift warning was subsequently resolved
during [merge verification](booking-payment-merge-readiness.md), with CLS 0.

Temporary local evidence: `/tmp/payment-due-today-phone-final.png`,
`/tmp/payment-deadline-lighthouse-mobile/`,
`/tmp/payment-deadline-lighthouse-desktop/` and the corresponding
`/tmp/payment-deadline-*.log` files. All browser checks used disposable local
records, fake bank details and simulated/blocked providers. No real customer was
contacted and no production data was changed.
