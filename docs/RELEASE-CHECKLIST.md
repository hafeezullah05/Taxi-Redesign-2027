# Engineering release checklist — City Taxi 2027

Local-first update; no deployment or customer requests are part of the test suite.

## Implemented
- Responsive touch targets, safe-area insets, small-phone form layout, iOS input font sizing, focus indicators, reduced motion and offscreen animation suspension.
- Smaller mobile hero image (~89 KB instead of ~293 KB); existing local photos and vehicle artwork preserved.
- Five pre-rendered language routes with reciprocal hreflang, canonical URLs, descriptive titles, social metadata, business and taxi structured data, and a production sitemap. Preview HTML and response headers are noindex. No fake ratings, reviews or doorway pages.
- Bounded Nova/Places JSON, origin and method checks, request limits, provider timeouts, stricter draft validation, generic errors, security headers and a restricted loopback preview server.
- The server-side booking relay retains FormSubmit delivery. Optional receipt and WhatsApp channels run after acceptance. See [setup and rollout](BOOKING-AUTOMATION.md).

## Required before launch
- [ ] Review at 320×568, 375×667, 390×844, 402×874, 430×932; 360×800, 393×873, 412×915; 768×1024, 820×1180, 834×1194, 1024×1366; landscape 844×390 and desktop. Test actual iOS Safari, Android Chrome, iPad Safari and desktop browsers, including on-screen keyboard, zoom, reduced motion, keyboard navigation, focus and screen readers. Responsive rules are implemented; rendered-device checks are not yet certified.
- [ ] Measure Lighthouse and real-world Core Web Vitals (especially LCP, INP and CLS) on production-like hosting; resolve failures and test slow connections.
- [ ] Verify legal identity, address, tariff, service/payment claims, image licences, imprint, privacy notice, processor agreements, retention and accessibility requirements with the operator and qualified counsel.
- [ ] Booking: test delivery and failure recovery with approved non-customer test data. FormSubmit still requires verified provider-side anti-bot/rate limiting and spam protection before launch. A browser validation check is not server-side security. Confirm quotas, key restrictions, logs without PII and cost alerts for the AI and Places services. Netlify rate limits must be tested on the actual plan. No absolute cyberattack immunity is possible.
- [ ] Keep staging access-controlled; noindex is not a security control.
- [ ] Confirm custom domain, HTTPS, redirects from old URLs, Netlify build environment, verified domain ownership and rollback. Enable CTS_LIVE_ENABLED only after live booking approval, independently enable CTS_INDEXING_ENABLED only after SEO/legal release approval. Both build flags require CONTEXT=production and URL=https://citytaxisaarbrucken.de. Never enable on staging.
- [ ] Verify Search Console property, submit /sitemap.xml, inspect German, English, French, Turkish and Arabic URLs, verify robots/meta and canonical consistency. Keep business name, address, phone, hours and service area consistent with Google Business Profile; encourage genuine reviews. Ranking is determined externally; no #1 guarantee.
- [ ] Check the actual production security headers, static assets and API limits after deployment; verify provider configurations and dependency maintenance.

- [ ] Verify the Google Place ID and listing against dispatch records. Confirm Google review terms, data processing notices and the review display on production before enabling its dedicated flag. No API responses are bundled into preview builds.
- [ ] Review Turkish and Arabic wording with native speakers. Check Arabic input, navigation, telephone order and right-to-left layout on a physical phone.

## Local verification
`npm test` exercises tariffs, language/localization, preview controls, contact, fleet/journey, booking validation, Places, Nova, security and SEO. `npm run build` generates a non-indexable, non-live review. To test indexing locally without sending bookings:
`CONTEXT=production URL=https://citytaxisaarbrucken.de CTS_INDEXING_ENABLED=true npm run build`.
Run `npm run build` again to restore the normal preview. This does not deploy anything.

## Review evidence and beta plan

The local Chrome layout harness completed 110 checks across five languages and 22 viewport sizes. No measured overflow, overlap, dropdown positioning errors or rate-table clipping was reported. This covers selected elements and bounding rectangles, not all interactions. To repeat, build the site, copy scripts/viewport-check.html to dist/ temporarily and serve dist/ on loopback with a static server supporting same-origin frames, for example `python3 -m http.server 4180 --bind 127.0.0.1 --directory dist`. Open /viewport-check.html and click Run all checks. Rebuild before release so the test page stays out of the published files. The normal preview server deliberately refuses frames.

Before pilot approval invite local riders, a non-German speaker and a screen-reader user to try the following tasks with synthetic details. Measure completion, time, errors and any point where help is needed. Stop release on lost details, duplicate delivery, hidden controls or any confusion about whether a taxi is confirmed.

- Request a vehicle from the header and a pickup at the main station. Correct a destination without losing other fields.
- Compare a night fare with the printed schedule. Try decimal and long-distance entries, and a return trip from Luxembourg Airport.
- Submit a test request with and without a receipt address. Check the dispatcher reference in email and WhatsApp against the rider receipt.
- Find how to cancel, call the operator and contact the company about a driving role. Repeat with zoom, keyboard only, VoiceOver and TalkBack.

Human beta feedback, physical-device results, real provider delivery and field performance data remain open.
