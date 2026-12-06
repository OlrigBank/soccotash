# Common Footer Booking Panel

## Purpose and current behaviour

The **Common Footer Booking Panel** is a custom UI pattern using native links,
semantic headings and a labelled navigation landmark. It provides consistent
booking information and contact details at the end of public pages. It scrolls
with the document; it is not pinned to the viewport.

The panel appears on public pages including Request a stay, Welcome and the
plaque landing page. Private booking/account screens, administration and printed
documents retain their separate layouts.

### Booking and contact column

The left column contains, in order:

1. **Stay with us** and **Book direct**.
2. The owner-approved paragraph:

   > The best way to stay at Olrig Bank is by making a direct booking. It will
   > always be the cheapest way to get a reservation, and we can provide a more
   > flexible and personal service than we could ever offer through an
   > intermediary platform.

3. **Request a stay** or make contact in one of the ways given here.
4. **Contact Jenna**, followed by:
   - Telephone: **+44 7340 035507** — `tel:+447340035507`
   - WhatsApp: **+44 7340 035507** — `https://wa.me/447340035507`
   - Email: **olrig.bank@gmail.com** — `mailto:olrig.bank@gmail.com`

Only “Request a stay” is linked in the request sentence. There is no Check
availability button or availability reassurance in this panel. Availability
controls elsewhere on the site retain their behaviour.

The request link targets `/book/`. Individual listing pages pass their configured
property through the optional `footerPropertyId` layout prop, producing
`/book/?propertyId=…`. Its accessible name includes the configured property name.
The request page intentionally retains the same public footer and request link.

### Navigation and responsive layout

The right column contains navigation only: Home, Guest reviews, Ways to stay,
Guest information, Local guide and Contact. Copyright spans the footer below
both columns, with the current year generated automatically.

On phones, the order is booking text, request sentence, contact details,
navigation and copyright. Links retain underlining and a visible gold keyboard
focus outline. Contact links can wrap without widening the document.

## Contact consolidation

The Contact page retains its heading, introduction and guidance about what to
include in an enquiry. Its former Contact Jenna heading and telephone/email list
have been removed: visitors now use the shared footer list.

The shared telephone and WhatsApp values both use the new number. Listing-page
WhatsApp links now read the shared setting, and the bespoke listing's Markdown
link has been updated. Welcome content inherits the shared telephone change.
Historical captures and documents have not been rewritten.

## Pages CMS editing

Use **Admin → Website content**:

| Editor | Editable content | Repository source |
| --- | --- | --- |
| Public-page footer | Eyebrow, heading, main paragraph, request-link label, following sentence, contact labels, navigation labels/destinations and copyright wording | `site/src/data/settings/public-footer.yml` |
| Contact page | Title, description, heading, introduction and enquiry guidance | `site/src/content/pages/contact.md` |
| Contact details | Contact name, telephone, WhatsApp, email and address | `site/src/data/settings/contact.yml` |

The Contact page remains available through General pages → Contact as well.
The dedicated editor constrains its slug to `contact`. The existing Contact
details editor is the single source for the footer's contact values; the footer
editor does not duplicate numbers or email addresses.

CMS configuration is in `.pages.yml`. Admin shortcuts target the GitHub
`development` branch. Saving in Pages CMS commits repository content; it does
not change an already-running website. For local publication, bring those
commits into the checkout and rebuild the Docker application. The new editors
become available in hosted Pages CMS when this configuration reaches development.

## Implementation and validation rules

`BaseLayout.astro` renders the shared footer. `public-footer-content.ts` loads
YAML and validates it using the schemas in `public-footer.ts`.

Required text must be non-empty. Telephone values must be international-format
numbers; email must be valid. Navigation accepts local paths or HTTPS URLs and
rejects protocol-relative URLs, unsafe schemes, whitespace and backslashes.
Astro escapes text. Invalid content fails the build rather than publishing an
incomplete footer. The year and property-specific booking destinations remain
application-controlled. No database migration or booking API change is required.

## Related changes on this feature branch

The branch also includes the approved Ways to stay redesign, documented in
[Ways to stay listings](ways-to-stay-listings.md): revised introduction, four
existing option cards and one in-flow availability form below them. Its layout
and date-input accessibility corrections are included in the same PR.

## Verification

Verification used the rebuilt application with a disposable local database and
non-notifying availability/quote fixtures. No customer credentials, messages,
bookings or payments were used, and telephone/WhatsApp/email actions were not
activated.

- Build passed; Astro check reported zero errors, zero warnings and four existing
  hints.
- Content-schema/CMS configuration test passed, including invalid content and
  unsafe navigation destinations.
- A temporary content fixture changed the booking and contact headings, rebuilt
  the application and verified the edited values in generated Contact HTML.
  The original content was restored and rebuilt afterwards.
- 52 Playwright footer/listings checks passed at 320×800, 390×844, 768×1024 and
  1440×900. Coverage includes generic/property request links, public-page footer
  presence, contact destinations and placement, removal of duplicate Contact
  content, keyboard sequence, overflow and booking continuation.
- Chrome DevTools inspected 390×844, 768×1024 and 1440×900: correct column order,
  wrapping, no document overflow, visible keyboard focus and no console errors
  in the inspected listing.
- Lighthouse Contact desktop and Cottage mobile audits scored 100 for
  accessibility, best practices, SEO and agentic browsing, with no failed audits.
  These audits do not include performance.
- The plaque regression assertion was updated for the newly visible footer;
  its dedicated analytics suite was not rerun. Public-page tests cover the
  plaque footer. Hosted CMS login/save was not exercised; local configuration
  and generated output were checked.

### Repeat checks

```sh
npm run build
npm run check
node --experimental-strip-types site/tests/booking-lifecycle/public-footer.test.ts
PORT=8117 node --experimental-strip-types tests/support/public-review-preview.mjs
# Once the preview is ready, in another terminal:
PUBLIC_EXPERIENCE_REGRESSION_BASE_URL=http://127.0.0.1:8117 npx playwright test --config=playwright.landing-page.config.ts common-footer.spec.ts ways-to-stay.spec.ts --workers=2
```

## Release

Merge through the feature PR into development. No production data changes are
needed. Rebuild/redeploy the application to publish the templates and content.
CMS changes made later must follow the same content publication process.

## PR #194 regression follow-up

The full CI suite exposed stale expectations beyond the focused feature tests:
old listings heading/footer link text, the former mobile-only listings panel,
legacy Quick Check labels, and an assumption that Welcome was the first CMS
editor. Tests now select the Welcome editor by identity, distinguish the
in-flow listings form from generic mobile panels, and open the homepage's
collapsed availability disclosure before interacting on phones.

The welcome guidance still links to /contact/#contact-jenna. That permanent
fragment now targets the moved footer contact list, preserving existing links.
Chrome inspection confirmed exactly one matching target containing the current
telephone, WhatsApp and email details.

Follow-up validation: lifecycle and dedicated Welcome unit commands passed;
build and Astro check passed (zero errors/warnings, four existing hints). The
full public suite passed 335 scenarios and skipped five, exposing four phone
cases in the two navigation tests. After correcting their disclosure handling,
all eight viewport variants of those two tests passed on rerun. No cases were
removed or disabled to resolve failures.
