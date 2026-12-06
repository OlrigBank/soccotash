# Consistent booking panels and remembered selections

## Status and objective

Implemented and verified on `feat/consistent-booking-panels`, based on
`development`. Ready for review; not merged or deployed.

Pull request: [#195 — Unify booking panels and retain stay selections across
public pages](https://github.com/OlrigBank/soccotash/pull/195).

Public pages now offer a consistent availability and booking entry point while
preserving the visitor's selection throughout the current tab session.

## Implemented UI patterns

- **Mobile booking dock** is a custom bottom-anchored overlay below 700px.
  The homepage, Ways to stay, individual stays, local guide, contact, welcome,
  plaque and other eligible public pages use the same controls and behaviour.
- **In-page booking band** is the corresponding custom control at 700px and
  above. It occupies document space and scrolls with the page. Individual stay
  pages retain their photograph-first placement; Ways to stay retains its band
  after the comparison cards; other public pages expose the shared band.
- Both patterns reuse native HTML form controls and the existing custom date
  calendar. On mobile, date and guest selection use mutually exclusive sheets
  above the dock, with keyboard focus management and cancellation.
- The homepage's extra availability disclosure and inline mobile popovers have
  been removed. Ways to stay no longer substitutes an in-page mobile form.
- `/book/` (Request a stay) receives the selection in its full request form
  without a duplicate dock or band. Administrative and account screens are
  outside the public-page rule. The separate welcome print view is unchanged.

## Selection, defaults and validation

- Dates, selected stay and guest numbers persist across navigation, refresh,
  back/forward and responsive presentation changes in the current tab session.
- Entering an individual stay page selects that stay and checks retained inputs
  against its capacity, stay rules and availability. An Olrig Bank success is
  never reused as a Cottage success. Existing quote expiry and protection from
  stale in-flight responses remain in use.
- Invalid guest counts and well-formed dates remain visible with the applicable
  capacity, stay-length or availability message. The panel does not silently
  reduce visitor-entered guest numbers or clear dates to make a stay valid.
- Until the visitor edits guest numbers, the selected stay defaults to its
  configured maximum as adults, with children, infants and pets initially zero.
  Changing stays updates this untouched default. After editing, guest numbers
  remain unchanged, including when they exceed the next stay's capacity.
- Session snapshots retain `guestsEdited` to distinguish a default from a
  deliberate choice. Cancelling a mobile guest sheet restores counts and edit
  status. Legacy snapshots without the flag preserve their counts as choices.
- Generic pages without a selected stay retain the existing initial count until
  a stay is chosen or suggested; that stay then supplies its maximum.
- Olrig Bank's shared configured maximum has been corrected from ten to eight
  guests, matching its public description. Cottage remains four and Olrig Bank
  Max remains twelve. Defaults and capacity validation use these same values.
- Request a stay receives the current selection. Its authoritative availability
  and pricing checks remain in place. No public API or database migration was
  required; the snapshot metadata change is internal to the browser session.

## Verification evidence — 6 December 2026

- Production build passed. Astro check reported zero errors, zero warnings and
  four existing hints. The booking lifecycle suite passed all 95 test files.
- The combined Playwright run passed 187 checks with five intentional
  viewport-specific skips and no failures at 320×800, 390×844, 768×1024 and
  1440×900. After the eight-guest correction, the build, all 95 lifecycle test
  files and 12 targeted Playwright checks passed again.
- Automated coverage includes public placement, untouched defaults, guest edits,
  navigation before choosing dates, refresh/back navigation, invalid Cottage
  capacity, minimum stays, unavailable dates, network errors, quote expiry,
  stale responses, responsive transitions, keyboard sheets and request
  continuation. Existing conflicting placement/default expectations were updated.
- Chrome DevTools inspected the rebuilt application at all four viewports.
  Confirmed bottom anchoring on phones, in-page tablet/desktop placement,
  retained values and no document overflow in the inspected states. Keyboard
  Enter opened the mobile calendar dialog, Tab showed a solid focus outline,
  and Escape closed it and returned focus to its trigger.
- Direct inspection confirmed six guests remain invalid for Cottage, with dates
  retained, no Book action and no availability/quote request. A locally stubbed
  successful Olrig Bank check displayed its total and Book action. No console
  warnings or errors were observed in the inspected listing states.
- After the capacity correction, Chrome DevTools confirmed a fresh eight-adult
  default and a retained nine-adult selection with the eight-guest error. No
  document overflow appeared at the four recorded widths.
- Lighthouse navigation audits for the homepage (mobile), Ways to stay (mobile)
  and Olrig Bank listing (mobile and desktop) scored 100 for accessibility, best
  practices, SEO and agentic browsing, with no failed audits. A final desktop
  snapshot audit of a checked-result state also scored 100 in all categories.
  Reports were generated under `/tmp/booking-lighthouse-*`; performance was not
  audited. The later capacity-only correction did not require a layout audit.

### Repeat verification

Run `npm run check`, `npm run build` and `npm run test:booking-lifecycle`.
Start the disposable local preview:

```sh
PORT=8097 node --experimental-strip-types tests/support/public-review-preview.mjs
```

In another terminal:

```sh
PUBLIC_EXPERIENCE_REGRESSION_BASE_URL=http://127.0.0.1:8097 npx playwright test \
  --config=playwright.landing-page.config.ts \
  ways-to-stay.spec.ts quick-check.spec.ts homepage-clarity.spec.ts \
  landing-page.spec.ts welcome-page.spec.ts --workers=4
```

## Limitations and release hand-off

Verification used a rebuilt bundle, disposable local database, intercepted
availability/quote responses and blocked request creation. No real customer
credentials, notifications, payments or reservations were used. Live calendar
and payment integrations were not exercised.

Persistence lasts for the current tab session, not closed-tab return visits. If
browser storage is disabled, explicit stay links can transfer inputs, but
arbitrary navigation cannot provide session persistence. Availability and prices
remain provisional until the booking journey validates them.

This feature supersedes the mobile in-flow form in
[Ways to stay listings](ways-to-stay-listings.md). Existing unrelated workspace
changes are excluded from this feature. Merge and deployment remain separate
owner-controlled steps; no production data changes are included.

## PR #195 CI follow-up

The initial CI run exposed two remaining tests tied to previous behaviour.
The phone public booking journey attempted to open the removed homepage
availability disclosure. It now verifies the visible panel and responsive band
position before exercising the calendar, request, local mailbox verification,
payment-page continuation and booking resumption.

The storage-disabled continuation test clicked the generic submit button after
incoming dates had already been checked automatically. That click could perform
the Book continuation before the test expected the Book button. The test now
waits for the checked total and Book action, then continues once and verifies
that the checked intent reaches the request details without session storage.

Both original failures were reproduced locally. After correction, all 72
request-page browser checks and all nine public booking journeys passed with
local disposable fixtures. These are test-only corrections; no rendered UI or
application behaviour changed, so no additional Chrome DevTools or Lighthouse
inspection was required. Real customer messages, payments and reservations were
not used.
