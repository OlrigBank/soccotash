# Booking rule scenarios

Generated from `tests/fixtures/booking-rules/scenarios.json`. Edit that catalogue and regenerate this table when agreeing a new rule. Existing bookings occupy 10–14 June 2099. Valid published pricing and suitable occupancy default on; review defaults off.

| Scenario | Existing booking | Requested stay / dates | Party | Plan review | Expected outcome / reason |
| --- | --- | --- | --- | --- | --- |
| empty--main-house | None | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| empty--cottage | None | cottage, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| empty--whole-property | None | whole-property, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| main-house--main-house | main-house | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| main-house--cottage | main-house | cottage, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| main-house--whole-property | main-house | whole-property, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| cottage--main-house | cottage | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| cottage--cottage | cottage | cottage, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| cottage--whole-property | cottage | whole-property, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| whole-property--main-house | whole-property | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| whole-property--cottage | whole-property | cottage, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| whole-property--whole-property | whole-property | whole-property, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| explicit-review | None | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Required | review / plan_requires_review |
| review-off | None | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| promo-no-review | None | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| max-with-promo | None | whole-property, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| missing-price | None | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | price_unavailable / published_price_unavailable |
| zero-price | None | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | price_unavailable / published_price_unavailable |
| rejected-price-rules | None | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unsuitable / stay_rules_not_met |
| too-many-adults | None | main-house, 2099-06-10–2099-06-14 | 13 adults, 0 children, 0 infants, 0 pets | Not required | unsuitable / party_not_suitable |
| party-needs-review | None | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 1 pets | Not required | unsuitable / party_not_suitable |
| missing-occupancy-policy | None | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unsuitable / party_not_suitable |
| review-cannot-override-conflict | cottage | whole-property, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Required | unavailable / dates_unavailable |
| review-cannot-override-capacity | None | main-house, 2099-06-10–2099-06-14 | 13 adults, 0 children, 0 infants, 0 pets | Required | unsuitable / party_not_suitable |
| review-cannot-override-missing-price | None | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Required | price_unavailable / published_price_unavailable |
| cancelled-cottage | cottage (cancelled) | whole-property, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| expired-max | whole-property (expired) | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| declined-house | main-house (declined) | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| active-offer | whole-property (offered) | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| active-payment-hold | whole-property (payment_pending) | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| active-review-hold | whole-property (pending) | main-house, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| bespoke-enquiry-does-not-hold | bespoke-arrangement (pending) | whole-property, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| imported-cottage | cottage (import) | whole-property, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| imported-house | main-house (import) | whole-property, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| checkout-boundary | cottage | whole-property, 2099-06-14–2099-06-18 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| arrival-boundary | main-house | whole-property, 2099-06-06–2099-06-10 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| partial-overlap | cottage | whole-property, 2099-06-12–2099-06-16 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| enclosing-overlap | cottage | whole-property, 2099-06-08–2099-06-16 | 2 adults, 0 children, 0 infants, 0 pets | Not required | unavailable / dates_unavailable |
| self-edit | whole-property | whole-property, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
| bespoke-unpriced | None | bespoke-arrangement, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | price_unavailable / published_price_unavailable |
| priced-bespoke-uses-plan | None | bespoke-arrangement, 2099-06-10–2099-06-14 | 2 adults, 0 children, 0 infants, 0 pets | Not required | payment |
