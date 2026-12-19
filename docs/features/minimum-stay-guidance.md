# Minimum-stay guidance in the booking calendar

Implemented 19 December 2026, following the reference video `docs/features/evidence/booking-example.mp4` (approximately 9–11 seconds).

The calendar derives the selected stay’s minimum from its published pricing rules, with the property configuration as the lower bound. See [published minimum stays](published-minimum-stays.md) for the correction to its original static source. After arrival is selected, it also shows the earliest departure permitted by that minimum, including the year when the range crosses a year boundary. For example: “2 nights minimum · earliest permitted departure 1 January 2027.” Availability is checked separately; the earliest permitted date is not a promise of availability.

Dates after arrival but before that departure display a floating minimum-stay explanation on hover, keyboard focus or tap. They remain focusable with `aria-disabled="true"`, an explanatory accessible name and a description linked to the persistent guidance. Activating them does not change either date. Escape dismisses the explanation first, preserving focus and keeping the calendar open; another Escape closes the picker. Available and unavailable dates retain their separate behaviour. One-night Bespoke stays have no intervening dates to warn about; no minimum is claimed until a stay is selected.

## Named UI patterns

- **Minimum-stay tooltip** — custom presentation and interaction using the off-the-shelf browser manual Popover API. The dark floating explanation is hoverable and dismissible, follows focus, is clamped horizontally to the calendar, and stays clear of the target date. Chromium’s scrolling-fieldset reset on opening a popover is compensated by preserving the calendar scroll position.
- **Earliest-departure guidance** — custom persistent text with a polite live region, placed before the calendar months. Guests can read it on touchscreens without hovering.

These extend the existing custom date-range calendar; configured minimum-night rules and server validation are unchanged.

## Verification

- Production build completed. Astro check: zero errors and zero warnings; three existing hints.
- Permanent Playwright coverage: `tests/landing-page-regression/minimum-stay-guidance.spec.ts`. Tests cover pointer hover, moving onto and off the tooltip, native Tab focus, Enter, Escape, touch activation, rejected short stays, successful earliest departure, reopening, month/year boundaries, one-night and neutral stays, unavailable nights, availability failure and retry. Existing calendar boundary-departure coverage was updated for the new explanatory control.
- Booking workflow, minimum-stay and stay-colour regression: 102 tests passed; two existing mobile-only cases were skipped at wider viewports. Targeted minimum-stay and stay-colour regression: 24 tests passed at 320×800, 390×844, 768×1024 and 1440×900.
- Final tooltip retention and Escape-dismissal regression: all 16 minimum-stay tests passed after the final interaction correction.
- Chrome DevTools inspected the rebuilt application at 320×800, 390×900, 768×900 and 1440×900. Checked open calendar, accessible date labels/descriptions and named dialog, visible focus, floating tooltip geometry, calendar scrolling and document/local horizontal overflow. No overflow or target-date overlap remained. Corrected tooltip positioning and a Chromium scrolling-fieldset issue found during inspection, then repeated the checks.
- No console errors. Local availability and base-price requests returned 200. Disposable database fixtures and intercepted API responses were used; no customer credentials, messages or real booking submissions were involved. Missing Airbnb configuration in the disposable preview produced the expected stored-availability warning.
- Lighthouse snapshot of the open phone calendar: accessibility 100, best practices 100, SEO 100. Its agentic-browsing audit flagged the existing fieldset carrying `role="dialog"` on mobile (“ARIA role should be appropriate for the element”). That role predates this change; no markup restructuring was undertaken for this tooltip. Snapshot mode does not measure loading performance. Audit and screenshot are in the adjacent assets directory.
