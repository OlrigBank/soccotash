# Plan-controlled booking

Implemented on `feature/plan-controlled-booking`.

## Behaviour

Published pricing plans now own the explicit **Require review before payment**
setting. It defaults to off. Edit it in a draft and publish the draft to make it
live; cloning preserves it and saving the setting records an administrator audit
event. Migration `068_pricing_plan_booking_review.sql` adds the column. It has
been applied to the local development database; no production data was changed.

The shared decision is evaluated in this order:

| Condition | Result |
| --- | --- |
| Any required accommodation resource is blocked | Unavailable; choose other dates/stays |
| Party or published booking restrictions are unsuitable | Unsuitable; compare stays/contact |
| No usable positive published price | Price unavailable; contact/enquire |
| Published plan explicitly requires review | Review and send request |
| Otherwise | Continue to payment |

A promo code is recorded without applying a discount or forcing review. Olrig
Bank Max uses both the Main House and Cottage: either can block Max, and Max
blocks both. Independent house and Cottage stays can coexist. Resource locks are
ordered and the current booking is excluded during its own edit. Availability is
rechecked at submission, offer acceptance, initial checkout and payment
confirmation. A late conflicting card payment requires refund review. Conflicting
bank reports remain recorded for administrator resolution. Existing confirmed
bookings can still pay their balance. Legacy bespoke enquiries remain manageable.

Published plan changes invalidate unaccepted saved pricing. Accepted payment
terms remain snapshotted. Draft changes do not affect live quotes.

## UI patterns

- **Plan review setting**: native HTML checkbox and form, editable only in drafts.
- **Booking outcome guidance**: custom inline explanation with comparison and
  enquiry links. Dates and party are retained in comparison links. Blocked
  outcomes cannot open contact/payment continuation. On a mobile dock, the
  recovery links share two columns, retain 44px touch targets and wrap within
  their own space.

## Scenario catalogue

[Booking rule scenarios](booking-rule-scenarios.md) is generated from
`tests/fixtures/booking-rules/scenarios.json`. Regenerate with
`npm run generate:booking-rule-scenarios`. Unit and database tests consume the
same catalogue, including reciprocal resource conflicts, boundary dates, lifecycle
holds, plan review settings, unsuitable parties and missing prices. Database and
browser fixtures use disposable local data and intercepted delivery/providers.

## Verification

The completion hand-off below records the final regression counts and Chrome
inspection. The browser fixtures use phone 320/390, tablet 768 and desktop 1440
widths. No real customer credentials, messages or payment providers are used.

Completed regression runs:

| Suite | Result |
| --- | --- |
| Booking lifecycle | 336 passed |
| Database integration | 103 passed |
| Booker accounts, four widths | 36 passed |
| Existing booking regression | 5 passed |
| Saved-request journeys | 30 passed |
| Administrator booking creation | 9 passed |
| Simulated card completion | 3 passed |
| Public booking journey | 9 passed |
| Payment layouts and method flags | 12 passed |

Chrome DevTools inspected the native plan checkbox at 390×844, 768×1024 and
1440×900: normal sizing, correct accessible name and read-only state, and no
horizontal document overflow. The oversized control inherited from generic admin
form styling was corrected. Phone screenshots were visually inspected.

| Additional final verification | Result |
| --- | --- |
| Booking-rule browser scenarios | 15 passed |
| Full public regression | 373 passed; 7 expected viewport-specific skips; no retries |
| Final affected public checks after layout adjustments | 18 passed; 2 expected skips |
| Astro check | 0 errors, 0 warnings; 3 existing hints |
| Production build | Passed |
| Whitespace/error-marker check | Passed |

**Browser-quality issue resolved during merge verification.** The mobile
Cottage unsuitable-party audit now reports **CLS 0** and **100 in all four
reported categories**, with no failing audits. **Mobile outcome tray** is a
custom, non-modal feedback pattern: on mobile dock panels, blocked-stay recovery
appears above the fixed dock without resizing it. Tablet/desktop feedback remains
in normal document flow. Automated tests cover the tray position, keyboard focus
and absence of overflow. Chrome checked the rebuilt production bundle at phone,
tablet and desktop widths; its screenshot was visually inspected.

The final unpriced Request a stay mobile audit scores **100 in all four reported
categories**, with no failing audits. Keyboard Tab reaches the enquiry link with
a visible solid focus outline. Contact continuation remains disabled. Availability,
quote, base-price and session requests return 200; no browser console errors were
observed. Recovery was inspected in Chrome at 390×844, 768×1024 and 1440×900:
no document or link overflow. Automated tests also cover 320px, date cancellation,
empty selection, validation, payment/review continuation and stale edits.

**Stay facts** is the existing custom presentation of capacity, bedrooms,
bathrooms and base price; fixed listings now include its known content in the
initial markup. Live availability and prices remain revalidated by the browser.

Evidence from this local run is in `/tmp/booking-lighthouse-verified-request/`,
`/tmp/booking-lighthouse-verified-listing/`, `/tmp/booking-final-recovery-phone.png`
and `/tmp/booking-final-admin-phone.png`; these temporary artefacts are not
repository dependencies. All verification used local disposable records and
simulated providers. No production deployment or merge was performed.

Final clean-checkout merge verification is recorded in
[booking and payment merge readiness](booking-payment-merge-readiness.md).
