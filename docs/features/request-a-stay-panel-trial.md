# Request a stay panel trial — 16 December 2026

Implementation agreed after reviewing the landing-page and request-page
panels. Prepared on `feature/refine-request-a-stay`; no deployment is included.

## Behaviour and pattern names

- **In-page stay check** — custom responsive layout using native buttons,
  select and details controls. On phones the date pair occupies a complete row,
  followed by guests and total, stay selection, then the action. It remains in
  step one of the booking page rather than becoming a footer dock.
- **Mobile date dialog** — custom dialog sharing the landing-page date-selection
  implementation, independently of dock placement. It shows the selected month,
  restores previous dates on cancellation, returns focus to the trigger and traps
  keyboard focus while open. A completed replacement clears the previous quote
  and requires another availability check.
- **Mobile guest dialog** — custom dialog reusing the existing guest controls,
  cancellation and Done behaviour with native labelled controls.
- Checked request-page action: “Continue to your details”. Landing-page and
  other public-page actions keep their existing labels.

## Verification

- Production build passed; Astro check: zero errors/warnings, three existing hints.
- Playwright booking-page suite: 74 passed, two mobile-only cases skipped on
  tablet/desktop. Viewports: 320 × 800, 390 × 844, 768 × 1024, 1440 × 900.
  Covers empty selection, availability failure/retry, unavailable nights,
  minimum stays, date cancellation/reselection, quote invalidation, continuation,
  edit-stay preservation, contact verification and review validation. New mobile
  coverage checks full-width date controls, dialog bounds and focus return.
- Four shared-panel breakpoint/focus/continuation regression tests passed.
- Chrome DevTools inspected the rebuilt disposable application at phone, tablet
  and desktop sizes (390/768/1440 wide, with an additional 320-width check).
  Mobile date and guest dialogs have accessible names and visible focus.
  Date dialog scroll is intentional; no document overflow observed. Tablet and
  desktop retain wide date popovers. Visual inspection caught a shared grid
  override; it was corrected and the build/tests/audits repeated.
- No console errors observed; base-price and session requests returned HTTP 200.
- Final mobile and desktop Lighthouse: Accessibility, Best Practices, SEO and
  Agentic Browsing all 100; no failed audits. This tool excludes performance.
  Reports: /tmp/stay-trial-lighthouse-final and
  /tmp/stay-trial-lighthouse-desktop-final.
- Uses disposable local database and intercepted test responses. No customer
  notifications, real payment or external calendar verification performed.

## Follow-up — consistent stay selection

Replaced the request-page native select with the same **Stay disclosure selector**
used by the other panels: custom pattern built from native details, summary and
buttons. The selected stay and capacity information now use the shared control.
Stay summaries read that control rather than the removed select. Changing stay
preserves dates/party and rechecks availability. The subsequent Explore follow-up below adds the shared listing link.

Chrome DevTools checked the rebuilt selector at 390, 768 and 1440 widths,
including selected labels, menu bounds, visible focus and no document overflow.
No console errors observed. Mobile Lighthouse: all available categories 100.
Disposable local fixtures only; no customer notifications or real payments.

Follow-up checks: production build and Astro check passed (zero errors/warnings,
three existing hints). Booking-page regression: 70 cases passed initially; the
four obsolete-calendar-response cases passed after adapting their interaction
from native select to closing the date picker and opening the shared menu.
Two mobile-only cases are skipped on tablet/desktop as intended.
Saved-booking creation/edit/payment continuation passed on phone, tablet and
desktop (three tests), with the continuation assertion updated for the trial label.


## Follow-up — Explore stay

The request editor now includes the same **Explore stay link** as the landing
page: a native link with shared custom positioning and a selected-stay accessible
name. It opens the selected listing in the same tab and carries dates and party
in the existing shared query parameters. With no selected stay it opens listings.

Production build passed. Six targeted Playwright tests passed at 320 × 800,
390 × 844, 768 × 1024 and 1440 × 900, with two mobile-only cases skipped on
larger widths. Coverage includes keyboard activation after returning to Edit stay,
changing the selected stay, listing destination, dates and party preservation.
Chrome DevTools checked the rebuilt page at 390, 768 and 1440 widths: accessible
name, visible focus, 44px link height, no document overflow and navigation carrying
the selection. Local disposable fixtures only; no notifications or live payment.
