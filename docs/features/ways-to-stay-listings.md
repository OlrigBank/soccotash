# Ways to stay listings page

## Superseding feature

The booking placement described below is historical.
[Consistent booking panels](consistent-booking-panels.md) replaces the mobile
in-flow form with the shared bottom dock and retains the desktop in-page band.

## Status and objective

Implemented locally on `feat/common-footer-panel`.
Explain the three predefined booking arrangements and bespoke alternative before
offering a single availability form below the four existing cards.

## UI pattern and behaviour

**Ways to Stay Comparison** is a custom composition of the existing listing cards
and CompactBookingPanel. The arrangement selector and guest fields are native
HTML controls; the date picker is the existing custom calendar.

- Heading and document title: “Ways to stay at Olrig Bank”.
- Introduction: “Olrig Bank is a single Victorian property, with three predefined
  ways to book your stay. The differences are explained below. If you need
  something different, you can also request a bespoke stay.”
- All four cards retain their content, order and destinations. A visually hidden
  section heading provides the correct heading hierarchy for their existing h3s.
- One in-flow “Check availability” form follows all cards on every screen size.
  The shared layout's automatic mobile booking panel is suppressed on this page.
- Visitors choose an arrangement, dates and guests using the existing component.
  Availability, pricing and request continuation retain their existing behaviour.
- The common footer and its direct-booking promotion remain.
- No database migration or public API changes.

## Corrections found during verification

The normal form variant exposed an overlapping desktop date-input layout and
unsupported aria-expanded attributes on native date inputs. The listings form
now uses four columns from 700px, keeping dates and guests separate. The shared
component removes the unsupported attributes from date inputs; the calendar's
button trigger retains its expanded state. An explicit “Choose a stay
arrangement” option replaces an unexplained blank selection.

## Acceptance and validation

- Build passed; Astro check: zero errors, zero warnings, four existing hints.
- 32 Playwright checks passed across 320×800, 390×844, 768×1024 and 1440×900:
  eight new listings checks plus 24 footer regressions.
- Tests verify heading, copy, four cards, one form below the cards, no mobile
  dock, document overflow, required arrangement selection, custom date picking,
  available and unavailable results, and property-preserving continuation.
- Chrome DevTools inspected the rebuilt application at 390×844, 768×1024 and
  1440×900. Reviewed layout and wrapping, normal document scrolling, form
  position, focus order and a visible 3px focus outline.
- Initial Lighthouse failures identified invalid date-input ARIA. After the
  correction, both mobile and desktop scored 100 for accessibility, best
  practices, SEO and agentic browsing, with no failed audits. Performance is
  excluded from these audits.
- Console inspection found no warnings/errors. Document and stylesheet requests
  returned 200.
- Used a disposable local database and local availability/quote response
  fixtures. Booking creation was blocked in tests. No real customer credentials,
  messages, payments or reservations were used. Real calendar and payment
  service integration was outside this presentation change.

## Repeat verification

```sh
npm run build
PORT=8097 node --experimental-strip-types tests/support/public-review-preview.mjs
# In another terminal:
PUBLIC_EXPERIENCE_REGRESSION_BASE_URL=http://127.0.0.1:8097 npx playwright test --config=playwright.landing-page.config.ts ways-to-stay.spec.ts common-footer.spec.ts --workers=2
npm run check
```

Changes are included in the common-footer-panel feature PR into development.
Docker deployment and production release remain separate. Unrelated work is preserved.
