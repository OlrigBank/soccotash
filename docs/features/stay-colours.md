# Consistent stay colours

Implemented 19 December 2026.

| Stay | Colour | Token |
| --- | --- | --- |
| Olrig Bank | Green | `#246548` |
| Olrig Bank Max | Purple | `#75438b` |
| Cottage at Olrig Bank | Blue | `#22678b` |
| Bespoke | Amber | `#895b18` |

The shared palette lives in `site/src/styles/stay-colours.css`. Stable property identifiers connect the same colours across homepage descriptions, listing cards, detail-page introductions, stay choices, public date calendars and admin calendar entries.

## Named UI patterns

- **Stay identity edge** — custom pattern: a coloured leading edge on stay descriptions, cards and admin calendar entries.
- **Stay identity marker** — custom pattern: a coloured dot beside the stay name in choices, selected-stay summaries and calendar headings. Names remain visible; colour is supplementary.
- **Stay date selection** — custom pattern on the existing custom date calendar: pale stay-coloured range with stronger coloured arrival/departure outlines. Unavailable hatching and date labels remain independent.
- **Stay colour key** — custom pattern in the admin calendar, separate from the existing booking-status key. Event fills and status text retain their meanings.

## Verification

- Production build passed; Astro check: zero errors, zero warnings, three existing hints.
- Eight Playwright checks passed. Coverage in `tests/landing-page-regression/stay-colours.spec.ts`: matching description, marker and calendar identities, switching all four stays, document overflow and selected-date styling at 320×800, 390×844, 768×1024 and 1440×900.
- Chrome DevTools inspected the rebuilt application with disposable local database fixtures at widths 390, 768 and 1440. No document overflow or calendar-month overflow; no console errors. Public price endpoint returned 200. Calendar availability used stored fixture data with an expected missing-Airbnb-configuration warning. No real credentials or customer contact used.
- Inspected accessible headings, named stay controls, calendar open state, available/past-date labels, keyboard Tab navigation and visible 3px focus outline. Stay names accompany every colour. Full booking submission and notifications were not exercised for this presentation change.
- Fixed a theme cascade hiding description edges, then repeated responsive checks. Admin calendar fixtures covered all four stay identities on unavailable entries; live customer bookings were not inspected.
- Lighthouse snapshot: public detail page accessibility/best practices/SEO 100; admin calendar accessibility/best practices 100. Corrected existing calendar explanation/status-key contrast and repeated audit. Private admin SEO remains 80 because its existing layout has no meta description. Reports in the adjacent assets directory. Snapshot audits do not measure loading performance.
