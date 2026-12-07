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
