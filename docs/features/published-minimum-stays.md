# Calendar minimum stays from published pricing rules

Implemented 19 December 2026.

## Problem and behaviour

The Cottage calendar displayed a two-night minimum from `site/src/data/booking/properties.yml`. The quote endpoint independently applied the published `minimum_stay` pricing rule, rejecting a two-night stay. A read-only check of the local published Cottage plan found an enabled three-night minimum with no conditions; it currently applies throughout the week, rather than only on specified weekdays.

The availability endpoint now includes `minimumNightsByArrival`, derived from the published plan for each arrival date in the calendar range. It loads the plan once per availability request, shares the quote engine’s condition evaluation, and finds the first permitted stay length above the configured lower bound. Published date, listing, lead-time, sales-channel, cancellation-plan and stay-length conditions apply. Disabled and draft rules do not contribute. The property configuration remains the lower bound used by server validation, and the fallback if there is no published plan. No pricing rules or production data were changed.

The custom **Minimum-stay tooltip** and **Earliest-departure guidance** patterns now use those arrival-specific values. The departure input’s minimum and calendar selection checks use the same value. Where visible arrival dates have different minima, the calendar asks the guest to choose arrival before claiming a number. Loading and failed availability states avoid claiming the static lower bound as the final rule. Unavailable nights and other quote restrictions remain separate checks.

There is no new UI control: these extend the existing custom calendar and its custom guidance/tooltip (the latter uses the browser’s native manual Popover API).

## Verification

- Four pricing unit tests compare the calendar calculation with quote restriction evaluation and cover configuration fallback, disabled rules, date/listing/channel/rate/lead-time conditions and stay-length-dependent conditions.
- `npm run test:minimum-stay-rules`: four unit tests and 12 real API/browser checks passed. Disposable published Cottage rules require three nights, with a January-specific four-night rule, a disabled seven-night rule and an unpublished nine-night draft. Tests verify the real availability and quote endpoints agree on rejecting two nights and accepting three, update guidance for date-specific rules, and retain the configured fallback for a property without a plan.
- Existing booking, minimum-stay tooltip and stay-colour Playwright regressions: 102 passed; two existing mobile-only cases skipped at wider viewports.
- Browser tests exercised 320×800, 390×844, 768×1024 and 1440×900. Chrome DevTools inspected the rebuilt Cottage page at 320×900, 768×900 and 1440×900: three-night tooltip, earliest departure, departure input minimum, visible keyboard focus, accessible guidance, date selection and overflow. No document or local horizontal overflow and no console errors. Price and availability requests returned 200.
- Lighthouse snapshot of the open desktop calendar: accessibility, best practices, SEO and agentic browsing all 100; no failed audits. Snapshot mode does not measure loading performance. Audit, screenshots and test logs are in the adjacent assets directory.
- Build and Astro checks passed (zero errors, zero warnings, three existing hints). Browser checks used disposable local schemas and fixture policies. No customer credentials, notifications or real booking creation were used. Verification covers the local published rules and disposable API fixtures; deployment has not been performed.
