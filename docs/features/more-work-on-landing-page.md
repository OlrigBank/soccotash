# Further refinement of the landing page

I wish to have clarity on what we mean the different types of stays being offered. Emphasize that Olrig Bank is
on property and the stay descriptions are the different ways that are offered for guests to book a stay at the 
property.

# Olrig Bank homepage hero text
## Title
    Stay at a secluded Victorian home in the heart of Kendal
## Text

There are 3 pre-defined ways of booking a comfortable stay at this spacious property. Olrig Bank provides for medium 
size groups of up to 8 adults. The Cottage independently accommodates a party of 4 and Olrig Bank Max provides for  
a large group of 12, by giving seamlessly returning the bedrooms and bathroom of the cottage to Olrig Bank.

Since listing on Airbnb and our first booking for attendees at Kendal's prestigious Mountain Festival in November 2024 
we have gained a reputation for exceeding expectations with a current rating of 4.97/5 from 64 Airbnb reviews. We now
take direct bookings, offering guests a more personalized service at a lower price cost when going through
intermediaries.


# New request a stay button

A "Request a stay" button goes directly beneath the introduction paragraph, so the line 
"Book direct for our lowest price" and the action sit together.


# Claude AI justification for Change

On a phone the hero would then read top to bottom like this:

The photo of the house.
The title, "Stay at a secluded Victorian home in the heart of Kendal".
The introduction, with the rating link and the direct-booking line.
A full-width "Request a stay" button, linking to /book/. Full width gives a thumb-sized target, and gold on dark green 
would match the logo styling.
The existing "Check availability" date and guest widget.

The button goes above the widget because the widget asks visitors to fill in dates and guests, which is more effort. 
Anyone who just wants to book direct can tap through to the request form, and anyone who wants 
to check dates first can carry on scrolling. It also resolves the two-booking-paths issue I raised earlier. 
The widget becomes the "check dates first" route, and the button becomes the "I'm ready" route.

I'd also add a second, smaller copy of the button as a sticky bar at the bottom of the screen. 
It would appear once the visitor has scrolled past the hero, so the booking action stays in reach through 
the long reviews and gallery sections. It would be hidden while the date picker is open, 
so it doesn't cover the calendar.

Both buttons would use the same wording and link, so the site only has one way to say "book".
## Implementation hand-off

Implemented the revised property introduction, booking history, published-data rating
link and direct-booking message. **Hero direct-booking action** is a custom visual
pattern using a native link to `/book/`, full-width on phones. The existing
availability dock remains unchanged; the additional sticky action was omitted as
clarified by the owner.

Validation: Astro check passed with zero errors and warnings (four hints). The
production build completed as part of the regression command, but the preview
server could not connect to PostgreSQL at 127.0.0.1:5433. Consequently Playwright
could not run and Chrome DevTools could not load localhost:8080. Phone, tablet,
desktop, interactive state checks and Lighthouse remain outstanding; no browser
verification is claimed. Updated regression expectations and added a keyboard
navigation check for the new booking link.

### Local Docker preparation

Work moved to `feature/refine-landing-page`; the development branch pointer was
not changed. Local image target: `olrigbank-web:refine-landing-page`, built with
`docker build -t olrigbank-web:refine-landing-page ./site`.
The existing Dockerfile runs Astro checks and the production build. No services
are started as part of this preparation: the application entrypoint runs database
migrations. Browser verification remains outstanding before release.

### Live Docker development (11 December 2026)

Added `compose.dev.yaml`, `site/Dockerfile.dev` and `docker:dev:*` commands.
The primary site now runs Astro development mode at http://localhost:8080/,
with the checkout mounted into `/app` and separate dependency/generated-content
volumes. Dependencies refresh at startup. Production migration startup is bypassed.
Health reported both application and database OK; homepage and `/book/` returned
200. A disposable mounted public file updated immediately without rebuilding and
was removed after the check. Chrome DevTools CLI failed to start its daemon
(timeout waiting for daemon.pid); browser, keyboard and viewport verification
remain outstanding. No new UI pattern was introduced by this configuration.

### Chrome DevTools verification — 13 December 2026

Rebuilt with `npm run build` and inspected the resulting application on
127.0.0.1:8095 using the existing disposable public-review preview. A separate
empty fixture ran on :8096. Notification configuration was removed by the
harness; no customer credentials or customer contact actions were used.
The Docker development instance on :8080 was also inspected for current copy.

Chrome DevTools CLI checks covered 320×800, 390×844, 768×1024 and 1440×900:
no document overflow, one visible H1, named landmarks and controls, intentional
horizontal gallery rails, and a roughly 50px-high booking action. Screenshots
were visually inspected for phone, tablet and desktop. The phone action fills
its copy container; keyboard focus has a visible 3px outline and Enter opens
`/book/`. The retained fixed phone availability dock initially covers lower
hero content, but scrolling the action into view leaves it unobscured.

Verified the mobile date picker exposes a dialog and expanded trigger; Escape
closes it. Missing-date checking displays validation. Adding a child updates
the guest summary; Done closes the selector. Review navigation advances the
count; the photo viewer opens, accepts ArrowRight and closes with Escape.
No unexpected console errors were observed; inspected local document, script,
stylesheet and image requests returned 200/304. Empty reviews hide the rating
and carousel while retaining the booking action, without overflow or errors.
Fixture base prices show “Ask for price”; the Docker instance displays prices.

Lighthouse mobile navigation audit: accessibility 100, best practices 100,
SEO 100, agentic browsing 100; 61 passed audits, zero failed audits. This CLI
run did not supply a performance score, so no performance result is claimed.
Evidence: [screenshots and Lighthouse reports](assets/landing-verification-2026-12-13/).

Content findings left unchanged because they are owner edits: the first hero
paragraph says November 2025 while the following paragraph says November 2024;
the first paragraph includes a literal URL rather than a clickable link and
uses “Olrig bank”. The earlier proposed replacement copy has not been applied.
The live published collection has 56 reviews; the disposable fixture has 52,
confirming that the rating/count remain data-driven.

Updated stale homepage heading/introduction expectations to the current source
copy. The homepage clarity repeat passed 18 tests with two viewport-specific
skips. The broader suite also exercises fixture-based availability success,
unavailable dates, network failure/recovery, keyboard operation and continuation.
No new UI pattern or production data change was introduced during verification.

Final regression result: the broad run finished with 340 passed, five intentional
skips and three stale-heading failures (phone 320, phone 390 and tablet). The
corrected homepage-clarity file was then rechecked across all four projects:
18 passed, two intentional skips, zero failures. Thus all observed failures
were resolved by updating obsolete copy expectations, with no UI code changes.

### Owner’s replacement introduction — 13 December 2026

Replaced the two historical introductory paragraphs with the requested Lake
District/Kendal/group-stay copy, correcting “teaming” to “teeming”. Removed the
hard-coded Mountain Festival paragraph; the introduction now lives in `home.md`.
This resolves the conflicting dates and literal URL noted above. Retained the
Hero direct-booking action (custom styling on a native link), published rating
and availability dock.

Rebuilt successfully and checked through Chrome DevTools at 320×800, 390×844,
768×1024 and 1440×900. No document overflow or console errors; visually inspected
phone, tablet and desktop screenshots. Longer copy wraps within the hero; the
existing phone dock still requires scrolling to reach the booking link.
Playwright landing-page file: 33 passed, three intentional desktop-only skips.
Coverage includes keyboard booking continuation, date/guest controls and galleries.
Lighthouse mobile: all four supplied categories 100, 61 audits passed, zero
failed; performance score unavailable. Used disposable, non-notifying review
fixtures (52 reviews) rather than the live collection (56).
Evidence: [screenshots and audit reports](assets/landing-copy-2026-12-13/).

### Two-paragraph replacement introduction — 13 December 2026

Applied the owner’s exact “Looking for easy access…” and “And for a stay…”
paragraphs above the review rating. `heroText` now supports blank-line-separated
paragraphs rendered as native paragraphs. Removed “Book direct for a more
personalised service.” Retained the lowest-price line and existing Hero
direct-booking action (custom styling on a native link).

Production build passed. Chrome DevTools inspected the rebuilt disposable local
preview at 320×800, 390×844, 768×1024 and 1440×900; no document overflow or console
errors. Visually inspected phone, tablet and desktop screenshots for paragraph
spacing and wrapping. Existing mobile dock remains unchanged; scrolling is
needed to see the lower hero content. Playwright landing-page file: 33 passed,
three intentional skips, including exact paragraph assertions, deleted-copy
assertion, keyboard booking continuation, calendar controls and galleries.
Lighthouse mobile: all four reported categories 100; 61 audits passed, zero
failed (no performance score supplied). No customer contact or requests sent;
the review fixture contains 52 reviews rather than the live collection’s 56.
Evidence: [screenshots and reports](assets/landing-two-paragraph-copy-2026-12-13/).

### Stay descriptions and selected stay summary

Replaced the comparison table with **Stay descriptions by party size**: native
list markup with custom styling, ordered Cottage (up to 4), Olrig Bank (up to 8)
and Max (up to 12). Each item links to its listing and includes bedroom/bathroom
counts and the published base nightly price, with “Ask for price” when missing.
Retained Bespoke and contact help.

Added **Selected stay summary**, a custom presentation of labelled decorative
SVG icons for capacity, bedrooms, bathrooms and base nightly price. Shared
presentation metadata supplies the descriptions and panel characteristics.
Neutral selection hides the statistics; Bespoke shows “Arrangement to be
agreed · Price on request”. Selection changes, restored state and automatic
recommendations update the summary. Automatic selection updates before pricing
completes, so a failed quote cannot leave the previous stay’s statistics visible.

Moved the booking action into Total’s former position on all screen sizes.
On phones, Dates/Guests/action occupy the upper row and Stay/Total the lower
row. The action stays there when a quote is invalidated and Total disappears.
Kept existing selection links, date/guest transfer, quote and continuation logic.

Listing pages are prerendered, so build-time prices alone would become stale.
Added read-only `GET /api/stay-base-prices/`, returning formatted public base-price
labels keyed by the three standard property IDs, with `Cache-Control: no-store`.
The shared panel refreshes those prices after loading; it retains its rendered
fallback if fetching fails. No booking API contract or database schema changed.

Verification used rebuilt previews with disposable non-notifying local schemas
on ports 8095/8097. Chrome DevTools inspected 320×800, 390×844, 768×1024 and
1440×900. No document overflow; intentional gallery scrolling retained. Visually
inspected icons, text wrapping and the taller phone dock. Calendar opens above
the dock; Escape closes it and restores visible trigger focus. No unexpected
console errors. Confirmed the live read-only price response updates a static
Max listing to “£595/night base price”, separately from checked Total. Also
checked missing-price fallback and Bespoke summaries. No customer contacts or
real booking requests were sent.

Production build and Astro check passed (zero errors/warnings, four pre-existing
hints). Targeted initial checks passed 26 tests with two intentional skips;
selection/reload checks passed 12 tests in a further run. Added permanent checks
for list order, stay parameters, Bespoke, base-price refresh, selection switching,
reloads, Book/Total order and quote invalidation. An early broad run was
interrupted; another preview needed restarting after rebuilding changed its
lazy-loaded assets. Final regression results are recorded below.

Final Lighthouse mobile navigation audit: accessibility, best practices, SEO
and agentic browsing all 100; 60 passed audits, zero failed. No performance
score was supplied. [Screenshots and reports](assets/stay-descriptions-2026-12-13/).

Final regression verification was split into one fresh disposable preview per
viewport to avoid runner termination of longer combined commands. Across
`landing-page`, `homepage-clarity`, `selected-stay-summary`, `quick-check` and
`booking-page`: 320×800 passed 63/skipped 1; 390×844 passed 63/skipped 1;
768×1024 passed 62/skipped 2; 1440×900 passed 63/skipped 1. Total: 251 passed,
five intentional viewport-specific skips, zero failures. These final runs include
the read-only price refresh and selection/reload changes. Final build/check and
diff whitespace checks passed. Docker development on :8080 serves the new price
response with Cottage £200, Olrig Bank £395 and Max £595. Disposable previews
were shut down and their schemas cleaned up; the development site stays running.

### Two-row booking panel and persistent Total

Revised the **Two-row booking panel**, a custom grid using native booking
controls. Every width now has Dates, Guests and Total on the upper row, with
the selected Stay and booking action on the lower row. The visual order matches
the document order for keyboard use. The existing Selected stay summary retains
its icons, parameters and refreshed base nightly price.

Total remains visible before a quote and when a quote is invalidated. It shows
“£0” with “Not yet checked” until a price is available; checked quotes replace
the zero and hide that qualifier. This also prevents an invalidated or failed
check from leaving a stale price visible. Quote validation, Bespoke guidance
and continuation behaviour remain intact.

Build and Astro checks passed with zero errors/warnings and four existing hints.
Chrome DevTools checked the rebuilt priced disposable preview at 320×800,
390×844, 768×1024 and 1440×900. Inspected screenshots, two-row geometry, visible
zero Total, labelled controls, document overflow, calendar opening/dismissal,
keyboard focus return, console and relevant fetch requests. No document overflow
or unexpected console errors. The taller phone dock remains measured so date
and guest sheets clear it. An initial nested Total placement was found during
inspection and corrected; initial test attempts against an occupied stale preview
port were discarded and repeated with a fresh preview on 8105.

Repeated Lighthouse after correction: accessibility, best practices, SEO and
agentic browsing all 100; 58 audits passed, zero failed. No performance score
was supplied. Disposable fixture checks do not contact customers or create real
requests. Strengthened permanent geometry tests passed all 16 cases across four
viewports, including quote invalidation, stay switching and base-price refresh.
[Final screenshots and reports](assets/two-row-booking-2026-12-13/).

Final revised-layout regressions: 320×800 passed 63/skipped 1; 390×844 passed
63/skipped 1; 768×1024 passed 62/skipped 2; 1440×900 initially passed 62/skipped 1 with one warning-visibility failure.
The taller desktop panel could push over-capacity guidance below the viewport;
added scrolling to keep that validation message visible. Final repeats follow.
An additional 16 selected-stay/row-geometry checks passed across all four
viewports after strengthening the alignment assertions. Tests now assert a
visible zero Total on invalidation rather than hiding its box. Docker :8080
remains healthy with database OK. Disposable verification previews were stopped.

After the validation-visibility correction, the complete desktop repeat passed
63 tests with one intentional skip, resolving the only observed regression.
Together with the completed phone/tablet runs, the main coverage is 251 passed
and five intentional skips. An additional cross-viewport repeat of capacity
warning visibility and row alignment passed eight tests. Chrome confirmed the
warning is visible on desktop entry. Final build, Astro check (zero errors and
warnings), whitespace checks and repeated Lighthouse passed; Lighthouse retained
all four reported scores of 100, 58 passed audits and zero failed audits. The
final audit replaces the earlier report in the evidence directory.

### Stay order and availability wording

Reordered Stay descriptions by party size (native list with custom styling):
Olrig Bank up to 8, Olrig Bank Max up to 12, then Cottage at Olrig Bank up to 4.
Olrig Bank’s description now says it is available throughout the year. Added:
“Olrig Bank Max and the Cottage are generally available only when the property
owners are away from Kendal.” The owner confirmed this meaning. This is a
presentation/copy change; existing availability checking remains unchanged.

Production build passed. Playwright homepage, landing-page and selected-stay
checks passed across 320×800, 390×844, 768×1024 and 1440×900. Chrome DevTools
checked the rebuilt disposable review preview on :8106 at those same sizes:
correct order and availability copy, no document overflow, keyboard focus on
the first stay link and successful Enter navigation to Olrig Bank’s listing,
no console errors, public price refresh returned 200. Visually inspected phone,
tablet and desktop screenshots. Fixtures have no published prices and therefore
show “Ask for price”; the Docker site uses its published prices. No customer
contact or real requests were made. This narrow copy/order revision did not
change shared layout or controls, so Lighthouse was not repeated; the preceding
layout audit remains recorded above. [Evidence](assets/stay-order-2026-12-13/).
