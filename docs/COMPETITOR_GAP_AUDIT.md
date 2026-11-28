# The Off Grid Mobile — Competitor Gap Audit & Upgrade Roadmap

**Review basis:** Public app-store descriptions for SNITCH, HOUSE OF RARE (Rare Rabbit group), WROGN and Nobero, plus a structural review of this app's repository. This is a feature benchmark, not hands-on testing of competitor apps or end-to-end verification of this app's backend integrations.

## Benchmark snapshot

| Capability | The Off Grid (repo evidence) | SNITCH | HOUSE OF RARE | WROGN | Nobero |
|---|---|---|---|---|---|
| Search/discovery | Search, suggestions, voice/image search, filters documented | Search suggestions, image search, voice search, discovery and filters | Seamless browsing, promotions | Search experience, discovery | App discovery and offers |
| Personalisation | Stylist, style quiz, recommendations, compare, Shop/Complete the Look | Personalised style discovery and recommendations | Personalised style advice | Curated looks | Curated categories |
| Reviews | Product reviews incl. photo review flow documented | Reviews and images | App description doesn't detail photo reviews | Not detailed in store listing | Not detailed |
| Loyalty | OFF GRID CLUB, points, referrals, rewards | SnitchX loyalty/rewards, member streaks | Promotions | Loyalty program | Indigo BluChip partner rewards |
| Delivery | Pincode/serviceability; order tracking UI | Quick commerce in select locations, delivery ETA, tracking improvements | Priority shipping, tracking | Fast delivery, tracking | Fast delivery, real-time tracking |
| Returns/refunds | Returns/exchanges UI; backend verification needed | Returns, refunds tracking; store listing mentions refund improvements | Easy returns; public FAQ details return centre | Easy returns | Easy returns |
| Retention | Push-token registration, notifications, deals, drops | Birthday sale, exclusive deals, early access, notifications | Promotions | New drops, exclusive deals | App-only offers |
| Trust/service | Support, invoice, account deletion, notifications | Chatbot/support, reviews, refunds | Dedicated customer service | Support | Support |

## Evidence notes

- SNITCH app-store release notes list search suggestions, image and voice search, store coupons, store discovery, personalised discovery, quick commerce in selected cities, upfront delivery times, tracking/refund improvements, customer photo reviews, creator programme and loyalty features. Availability can vary by release/city.
- HOUSE OF RARE app listing describes promotions, saved favourites, personalised fashion advice, priority shipping, secure payments, returns and dedicated service.
- WROGN listing describes intuitive discovery, checkout, order tracking, returns/exchanges, notifications, offers and a loyalty programme.
- Nobero listing describes app-only offers, fast delivery, tracking/returns and a rewards partnership with IndiGo BluChip.

## Audit of our app: present in code/docs, integration status unverified

Catalogue/search/filters, voice/photo search, product gallery, size finder/chart, reviews/photos, compare, recommendations, recently viewed, wishlist/cart, saved-for-later, coupon/gift-card checkout, COD and Razorpay flow, serviceability, orders/timeline, cancellation, returns/exchanges, invoice, Buy Again, loyalty/points/referrals, drops/countdown, Shop the Look/Complete the Look, community, stylist, style quiz, gift ideas, creator programme, push-token registration, notification inbox, support and account deletion.

A route or UI is not proof that its API, payment, shipping, or notifications work reliably in production.

## Highest-value gaps / verify and build in order

### P0 — Reliability and commerce safety (before more novelty features)
1. End-to-end payment verification (success, failure, duplicate callbacks, retry, COD, order creation, webhook reconciliation).
2. Inventory and size availability consistency; prevent overselling and stale cart prices.
3. Returns/refunds: real status, eligibility rules, pickup tracking, refund destination and reconciliation.
4. Carrier integration for tracking events and delivery estimates (not just a local order timeline).
5. Session/token security, API authorization, account/data deletion and privacy disclosures.
6. Error/crash monitoring, analytics funnels, retry/timeout UX, offline cache validation.
7. GST invoice correctness and downloadable/shareable invoice.
8. Verify push registration, notifications delivery, deep links and notification opt-out.

### P1 — Conversion and retention
1. Back-in-stock alerts and price-drop alerts (persisted server-side, opt-in, deduplicated).
2. Abandoned-cart recovery (consented email/push, throttling, opt-out).
3. Guest checkout and frictionless login; evaluate Google sign-in only after client configuration/security review.
4. Shareable wishlist and product/look links with working deep links.
5. Smart coupon discovery and transparent savings at checkout.
6. One-tap reorder with inventory/variant checks.
7. Product Q&A and verified buyer photo/video reviews.
8. Store locator and store availability, if physical stores are part of the operating model.
9. Search ranking, synonyms, typo tolerance and filter analytics.

### P2 — Differentiation
1. Personalised recommendations grounded in consented browsing/purchase signals.
2. Fit feedback and size recommendations improved by return/exchange outcomes.
3. Visual search quality and accessible fallback.
4. Styling bundles, outfit builder and one-tap look-to-cart.
5. Drop waitlist, early-access eligibility and reminders.
6. Referral attribution abuse controls and reward ledger auditability.
7. Loyalty tier progression, expiry/ledger transparency and redemption safeguards.
8. Accessibility audit, low-bandwidth optimisation and skeleton/empty/error state consistency.

## Recommended delivery sequence

- **Sprint 1:** release safety audit, analytics funnel, push/deep-link verification, inventory/payment edge cases.
- **Sprint 2:** back-in-stock alerts + shareable wishlist (only with authenticated, persisted backend APIs; otherwise implement API first).
- **Sprint 3:** abandoned cart recovery, one-tap reorder hardening, product Q&A.
- **Sprint 4:** carrier tracking/refunds integrations and returns lifecycle.
- **Sprint 5:** personalisation, fit intelligence, store features and advanced discovery.

## Public references

- SNITCH app listing/release notes: https://apps.apple.com/in/app/snitch-online-shopping/id1574656675 and https://play.google.com/store/apps/details?id=co.shopney.snitch
- HOUSE OF RARE app listing: https://play.google.com/store/apps/details?id=rarerabbit.android.app
- WROGN app listing: https://play.google.com/store/apps/details?id=com.wrogn.android
- Nobero app listing: https://play.google.com/store/apps/details?id=com.nobero.app

**Decision:** Prioritise reliability and customer retention first. The Off Grid already has unusually broad feature coverage in its screen inventory; the biggest risk is backend/integration reliability and lifecycle completion, not the number of screens.
