# Compact Booking Panel phone refinement

The **Compact Booking Dock** is a custom responsive UI pattern built from native
buttons and details/summary disclosures. The **Stay disclosure** is a native
browser disclosure with custom presentation and stay-navigation links.

The phone dock now uses an opaque background, fills the dates column, increases
control text sizes and aligns the action with the selected stay. Room counts and
base-price information appear when Stay is opened on phones; tablet and desktop
retain the expanded summary. Below 360px, date-specific spacing and type sizes
keep each date on one line. The unchecked total is a dash rather than £0.

Quotes requiring host review use “Request to book”; other priced results retain
“Book”. The saved provisional result now retains its review reason and decision
flags, so reloading does not silently remove review guidance. Quote calculation,
availability checks and server continuation remain authoritative.

## Verification — 14 December 2026

- Development server: current checkout via Docker Compose development override,
  http://localhost:8080. Build passed; Astro check: zero errors/warnings, three
  existing hints.
- Chrome DevTools: 320×800, 390×844, 768×1024 and 1440×900. Inspected selected
  dates, quote, review guidance, Stay disclosure and Escape/focus return. No
  document overflow; 320px date values fit without internal text overflow.
- The 18–23 January 2027 Max quote for 12 adults is £3,125 and requires additional
  accommodation review. At 390×844 the closed dock reduced from approximately
  230px to 183px with that guidance visible.
- Automated fixtures cover unchecked/invalidated totals, selected stay details,
  ordinary and review quotes, reload persistence, responsive layout and booking
  continuation. Focused selected-stay checks passed at all four widths (20 cases);
  corrected host-estimate and review/reload checks passed (8 cases). Final date
  text-fit assertions passed at all four widths (4 cases).
- The broader booking-page/Quick Check/selected-stay run passed 200 of 204 cases.
  Two host-estimate assertions still expected the old Book label; the corrected
  assertions passed on rerun at all widths. Two tablet navigation cases failed
  during development hot reloads and both passed on a settled-server rerun.
  No implementation changes were needed for those navigation reruns.
- Lighthouse mobile: accessibility, best practices, SEO and agentic browsing all
  100; no failed audits. Performance is not included in this tool's audit.
- No real customer credentials or messages were used. Live local inspection
  only requested availability and provisional quotes. Automated booking workflow
  checks intercept their APIs with disposable, non-notifying responses.

This change does not revise the listing's immediate-booking marketing copy or
add an itemised price breakdown to the compact dock.

## Reversible Stay Selector with Explore Link trial

The **Stay Selector with Explore Link** is a custom interaction using native
buttons inside a native details/summary disclosure and a separate native link.
The Stay label and selected name share a line; characteristics remain visible on
phones. A full-width mobile card and action provide space for the separate
Explore link. This increases the quoted 390px dock to about 281px, a deliberate
trial trade-off against the earlier 183px version with hidden characteristics.

Selecting another stay now preserves the current page, dates and party, clears
obsolete pricing and rechecks where valid. Capacity errors remain inline; the
party is not silently reduced. Selecting the current stay retains its checked
result. Only Explore stay opens the selected listing and transfers the inputs.

Trial verification: build and Astro check passed (zero errors/warnings, three
existing hints). Chrome inspected 320×800, 390×844, 768×1024 and 1440×900,
including overflow, selected/review quote, over-capacity state, disclosure Escape
and visible focus return, and explicit Explore navigation preserving 12 adults.
Twenty final targeted Playwright cases passed at four widths; 28 broader
selection/validation cases passed. Earlier failures revealed an unnecessary
same-stay quote refresh and a CSS rule overriding hidden bespoke characteristics;
both were corrected and the affected scenarios passed in the final run.
Lighthouse mobile reported 100 in all four reported categories and no failures;
performance was not included. No live request, payment or customer message was
submitted.

The pre-trial component, tests and this record are saved in
`/tmp/stay-selector-before-trial/`; `/tmp/stay-selector-rollback.patch` reverses
only this trial back to the earlier uncommitted improvements. These are local
session artefacts; the trial has not been committed or deployed.

## Spacing and single bespoke action follow-up

The existing custom Compact Booking Dock and Stay Selector with Explore Link
patterns now use smaller outer padding and grid gaps, tighter Stay-card padding
and no extra gap above the characteristics. Main controls retain 44px targets.
On phones, the unchecked-total explanation is visually hidden but remains
available to assistive technology; the dash still indicates no quoted total.

The compact bespoke state now has one primary button, used for continuation,
and one review explanation. It no longer appends a duplicate result button or
repeats the separate bespoke introduction. Non-compact result handling remains
unchanged. Bespoke continuation still makes no availability or pricing requests.

Build and Astro check passed (zero errors/warnings, three existing hints).
Sixteen focused Playwright cases passed at 320×800, 390×844, 768×1024 and
1440×900, including single bespoke action and continuation, switching in/out of
Bespoke, review-quote reload and landing-page preservation. Chrome inspected
those widths: no document overflow, one bespoke action, persistent
characteristics, keyboard Enter/Escape and visible focus return. No console
errors or unintended availability/quote requests occurred in the bespoke view.
The 390px Max quoted dock reduced from approximately 281px to 266px.

Lighthouse mobile landing-page accessibility/best practices/SEO scored 100;
agentic browsing scored 98 due to a cumulative layout shift of 0.075 during
navigation with client-populated selection. Bespoke listing best practices/SEO/
agentic browsing scored 100 and accessibility 98 due to the pre-existing Markdown
h4 “How it works” skipping heading levels (also present in HEAD). These findings
are outside the spacing and duplicate-action change; no panel accessibility
failure was reported. Performance is not included in the tool's audit.
No customer contact, real credentials, booking submission or payment was used.

The pre-spacing component, Quick Check tests and feature record are saved in
`/tmp/booking-spacing-before/`. `/tmp/booking-spacing-rollback.patch` reverses
this follow-up only; the broader `/tmp/stay-selector-rollback.patch` has also
been refreshed to reverse the entire selector trial and this follow-up while
preserving the preceding phone improvements. Both patches were checked locally.
