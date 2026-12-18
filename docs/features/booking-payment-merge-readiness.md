# Booking and payment merge readiness

Target: `feature/plan-controlled-booking` → `development`.

Validation used clean detached checkouts containing only this feature, based on
the latest development commit `4ae36e2`. Unrelated working files and staged notes
were excluded. A new disposable local database was migrated from empty through
069. All delivery/payment providers were local fixtures, simulated or blocked.

| Required/applicable check | Result |
| --- | --- |
| Astro check / production build | 0 errors, 0 warnings; build passed; 3 existing hints |
| Lifecycle and generated-source contracts | 336 passed |
| Full database integration | 114 passed |
| Responsive public experience | 375 passed; 9 expected viewport-specific skips; no retries |
| Booker accounts | 36 passed |
| Existing booking regression | 5 passed |
| Booking-rule scenarios | 15 passed |
| Saved requests and same-day payment cancellation | 34 passed; 2 duplicate timer checks intentionally skipped |
| Administrator booking creation | 9 passed |
| Payment layouts / enabled methods | 12 passed |
| Signed card payment completion | 3 passed |
| Complete public booking journeys | 9 passed |
| Holiday planner | 3 passed |
| Historical pricing / reservation export UI | 24 passed |
| Capture and review-date unit tests | 27 passed; 1 private-evidence test skipped as in public CI |
| Airbnb import runner | 7 passed |
| Airbnb date integration | 3 passed |
| Reservation export unit / integration | 12 / 2 passed |
| Welcome history / edited-content web and print builds | Passed |
| Whitespace/error-marker check | Passed |

The reservation-analysis workflow is path-filtered and its inputs are unchanged.
The live-smoke workflow is manually invoked or limited to its dedicated branch;
no live service was contacted for this PR. Repository rulesets require the
Actions `validate` check and a pull request; no protections were changed.

## Browser evidence

The new **Mobile outcome tray** is a custom, non-modal pattern which presents
blocked-stay guidance above the mobile dock. It prevents feedback from moving the
dock, retains normal keyboard navigation and 44px recovery links, and leaves
phone date/guest dialogs and tablet/desktop flow intact.

Chrome DevTools checked 390×844, 768×1024 and 1440×900, plus automated 320px
coverage. No document overflow or console errors were observed. Focus advances
from Compare other stays to Contact Olrig Bank to enquire with a visible outline.
The final mobile unsuitable-Cottage Lighthouse audit reports **CLS 0** and
**100 accessibility, best practices, SEO and agentic browsing**, with no failing
audits. This closes the previously documented layout-stability warning.

Payment-page mobile/desktop inspection and audits remain as recorded in
[first payment due today](initial-payment-confirmation-deadline.md): all relevant
categories score 100; private-page noindex is intentional. The native payment
schedule disclosure and confirmation checkbox were exercised with the keyboard.

Local evidence is stored in `/tmp/merge-*.log`,
`/tmp/merge-lighthouse-mobile/` and `/tmp/merge-mobile-outcome-tray.png`.
These temporary artefacts are not required to run tests or deploy the feature.

## Rollout

Migration 068 defaults published plans to no explicit review requirement.
Migration 069 gives existing unpaid offers until UK midnight on the migration
day; reported/verified payments and confirmed balance collection are protected.
The application starts its 30-second confirmation-deadline worker on runtime
requests, including health checks, and enforces overdue cancellation during
availability reads and payment writes. No external cron is required.

The migrations are applied locally. No production migration, deployment or merge
has been performed. GitHub Actions must also pass on the final PR commit.

## Site-only CI dependency check

The shared disposable-database helper resolves `pg` from `site/package.json`,
so the booking access job needs only its existing site dependency installation.
This was verified in the clean checkout with root `node_modules` absent:
114 integration tests passed, Astro reported zero errors/warnings and the
production build passed. Browser workflows continue to use the same helper and
site-declared driver.
