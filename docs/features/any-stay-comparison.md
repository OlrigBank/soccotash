# Any stay calendar and comparison

Implemented 19 December 2026 on `codex/any-stay-comparison`, targeting `development`.

Related records: [stay colours](stay-colours.md), [minimum-stay guidance](minimum-stay-guidance.md), [published minimum nights](published-minimum-stays.md) and [rollback instructions](any-stay-rollback.md). Implementation commit: `a50750d`; documentation and evidence are separate so a complete implementation rollback can retain the feature history.

## Guest behaviour

Generic public booking widgets start with **Any stay**. Listing pages and editable bookings retain their specific stay initially. Any stay is available in the shared stay menu; Bespoke remains a separate choice.

The calendar presents selected dates first, followed by the applicable stay rows, then month navigation and calendars. Specific-stay mode displays one row. Any stay displays the three enabled standard stays in the established order and colours: Olrig Bank, Olrig Bank Max and Cottage at Olrig Bank. Names include the arrival-specific published minimum in brackets. Before arrival is chosen, differing minima are labelled “minimum varies by arrival”.

Dates are selectable only when a particular standard stay can accommodate the entire visit and current party under its published rules. Available nights from different stays are never combined. Minimum/maximum nights, allowed arrival/departure days, party/pet policies, shared accommodation resources and positive published prices contribute. The earliest-departure guidance in Any stay uses the earliest actually permitted range, rather than assuming that meeting the minimum alone is enough.

After departure selection, the calendar stays open. Matching rows show checked totals and any review requirement, and become native buttons for explicit selection. Other rows remain visible with a reason. No stay is selected automatically. Choosing a match closes the calendar, preserves the party and dates, and refreshes the selected stay’s quote before enabling the existing continuation. No booking record ever uses “Any stay” as its property.

Closing an Any stay calendar preserves selected dates. Reopening checks matches again. Session restoration retains the mode and edited dates without overriding a new listing’s default accidentally. Explicit `stayMode=any` URLs permit comparison from a listing page. Choosing a specific stay removes that mode flag. Session metadata records only existing non-contact selection fields and a navigation signature; no customer contact details are stored.

Unknown checks are distinguished from unavailable stays. Verified matches remain selectable when another stay is unknown. A failed or malformed response clears dates’ availability and old match prices, and provides retry. A confirmed empty result offers separate Bespoke exploration. A real network failure presents a useful retry message; successful retry restores matches.

## Named UI patterns

- **Date-first stay summary** — custom arrangement: selected dates, stay identity and minimum-night brackets above the calendar months. Existing stay colours accompany visible names.
- **Matching stay rows** — custom comparison pattern using off-the-shelf native HTML buttons. Each selectable row contains its stay name, minimum nights, checked total and review label. Non-matches remain descriptive rows.
- The existing **Minimum-stay tooltip** remains a custom presentation using the browser’s native manual Popover API. In Any stay mode it explains dates that are too early for every viable candidate, while each stay’s minimum remains available in its row.

The calendar’s existing mobile dialog now uses an appropriately labelled generic container rather than assigning a dialog role to a fieldset. Button accessible names come from their visible content, including minimum nights, total and action.

## Server and compatibility

`POST /api/stay-options/` accepts the visible `from`/`to` range, optional `arrival`/`departure`, adult/child/infant/pet counts, and an optional editable booking reference. It returns per-stay status/reason, arrival-specific minima, selectable arrivals and departures, earliest permitted departure and any checked quote, plus combined selectable dates. It returns customer-facing assessments only, not raw pricing rules.

The visible request window is limited to 62 days and follows the existing calendar’s future-navigation bounds. Stay lengths remain bounded at 365 nights. The service loads published plans and policies once per stay, shares resource-refresh work, checks complete ranges, and reuses the quote engine’s restriction evaluator and public quote-decision/payload functions. The existing single-stay availability and quote APIs remain compatible. Editable booking exclusions require an authenticated owner and an eligible booking, using the existing request-journey checks. Responses are private and non-cacheable.

Any stay responses are validated before they can enable choices. Client requests are aborted/superseded on changes; obsolete responses cannot replace a newer selection. Changing dates, party or mode invalidates prior quote and continuation state. A healthy comparison awaiting a guest choice is not reported as a failed individual quote.

There are no database migrations or production policy changes. The implementation uses existing browser controls and project dependencies.

## Automated verification

- `npm run test:any-stay`: five direct unit checks and **64 Playwright checks passed**, using the real local API and disposable database policies, prices, shared-resource blocks and an editable booking. Includes touch/keyboard selection, explicit continuation, date order and price labels, differing/date-dependent minima, review plans, maximum nights and allowed weekdays, party/pets, non-mixable ranges, empty/partial/failed checks, malformed responses, stale requests, session restoration, listing defaults and authenticated booking exclusions.
- Four additional focused checks passed after adding explicit parity assertions for individual quote HTTP statuses and eligibility.
- Existing booking, minimum-stay, stay-colour, Quick Check and stay-summary regression set: **240 passed, four intentionally skipped mobile-only cases** at wider viewports.
- `npm run test:booking-lifecycle`: **97 test files passed**. Removed obsolete assertions that required automatic smallest-stay selection or exact source formatting. Their user-visible behaviour is covered by the browser/API tests; remaining structural/privacy checks stay in place.
- Production build and Astro checks passed: zero errors, zero warnings and three existing hints. `git diff --check` passed.
- The public-experience GitHub Actions workflow runs the Any stay suite and retains its failure traces/screenshots alongside existing public-experience evidence. The workflow change is wired for future CI runs; it was not run remotely during this task.

## Chrome DevTools and Lighthouse

Inspected the rebuilt application at 320×900, 390×844, 768×900 and 1440×900. Checked selected-date order, three coloured rows, bracketed minima, prices/review labels, single-stay defaults, native button names, visible keyboard focus, calendar/dialog structure, document and intentional local scrolling, and horizontal overflow. No horizontal overflow or unexpected console errors remained.

Exercised a real empty result, separate Bespoke exploration, a real offline request, retry recovery and explicit selection of a review-required stay through the contact-details step. Offline mode removed old choices and prices; retry restored verified matches. Relevant base-price, stay-options, availability, session and quote requests returned 200 on successful paths. No booking creation, notifications or payment submission was performed; the local fixture server rejects unrelated write routes.

Corrected a visible-label/accessibility-name mismatch found by the first audit, then repeated the audits. Final mobile navigation and desktop snapshot Lighthouse reports have accessibility, best practices, SEO and agentic browsing all **100**, with no failed audits. The exposed categories do not include a performance score, so no performance score is claimed.

Reports, screenshots and logs are in [the evidence directory](assets/any-stay-2026-12-19/). All verification used disposable local data and non-notifying previews. Live inventory, real customer accounts and external payment/notification services were not exercised. Deployment remains separate.

## PR #207 CI follow-up

The initial remote checks passed except the public booking journey: its generic-entry tests still expected automatic stay selection. Updated that journey to choose a priced Cottage match explicitly, assert that comparison stays open until selection, and retain the specific-stay path from the Cottage listing. All nine complete journeys passed locally at 390×844, 768×1024 and 1440×900, including verification, payment navigation and booking resumption.

The preview and Playwright configuration accept `PUBLIC_JOURNEY_PREVIEW_PORT` (default 8087), allowing an isolated fixture port when a development server already occupies the default. Verified with `PUBLIC_JOURNEY_PREVIEW_PORT=8097 CI=true npm run test:public-booking-journey`. No rendered UI or production booking behaviour changed in this follow-up; no additional Chrome DevTools or Lighthouse audit was needed.
