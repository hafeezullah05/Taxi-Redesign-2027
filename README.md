# City Taxi Saarbrücken — 2027
The local-first redesign lives in [hafeezullah05/Taxi-Redesign-2027](https://github.com/hafeezullah05/Taxi-Redesign-2027/tree/redesign/airport-experience) on branch `redesign/airport-experience`. The original site and old Netlify project are separate.

## Start on your Mac
1. For a first installation only, run the following in Terminal. If you already have this folder, keep it and check `git status`, `git remote -v` and `git branch --show-current` before updating. For a clean working tree on the correct redesign branch, use `git pull --ff-only origin redesign/airport-experience`. Preserve any local work first.
   ```bash
   git clone --branch redesign/airport-experience https://github.com/hafeezullah05/Taxi-Redesign-2027.git "$HOME/Desktop/Taxi Redesign 2027"
   ```
2. Open Terminal and paste these commands one at a time:
   ```bash
   cd ~/Desktop/"Taxi Redesign 2027"
   node --version
   npm run dev
   ```
   Requires Node.js 22 or newer (LTS recommended: https://nodejs.org/). No npm dependencies or installation are required. If the folder has a different location, type `cd ` then drag the folder from Finder into Terminal.
3. Go to http://localhost:5173/?lang=en in Chrome or Safari.
4. To stop the server, press Control+C in Terminal. If port 5173 is occupied, run `PORT=5174 npm run dev` and open http://localhost:5174.
5. Check the current history and remote.
   ```bash
   git status
   git log --oneline
   git remote -v
   ```
   The remote should point to the 2027 repository. A push to the review branch is separate from release approval.

## What to review
- The fleet selector contains vehicle names, capacities and a button to carry the vehicle preference into the request.
- The next section is the city tour. Select one of seven landmarks or the Apartment Club shortcut. Test replay, reduced motion and the chosen destination.
- The homepage, interactive tools and Nova support German, English, French, Turkish and Arabic. The legal drafts are in German. Check mobile layout, accessibility, keyboard use and text in each language.
- Five airport shortcuts from central Saarbrücken; select a card to populate the booking destination.
- Compare the calculator at /en/#fares with the full rate table at /en/#rates. Switch tabs with arrow keys. Check that the calculation is retained.
- Nova: local guided simulation, sample ride, review details, edit or explicitly submit. Preview sends nothing to the operator or to Anthropic.
- Booking form: complete with test details, verify the preview status. This is a request workflow, never automatic confirmation or a driver-tracking service.

## Source and verification
This redesign builds on the original project and [PR #5](https://github.com/hafeezullah05/CityTaxiSaarbrucken/pull/5). It includes the local assets and serverless functions. No production credentials are required for local review.

```bash
npm test
npm run build
```
The build generates the ignored dist folder. The automated suite covers the booking boundary, notifications with mock providers, rates, services, Nova, languages, SEO and local file serving. See [release checks](docs/RELEASE-CHECKLIST.md) and [booking automation](docs/BOOKING-AUTOMATION.md).

## 2027 tariff and airport estimates
Saarland tariff effective 1 January 2027: 5.30 EUR base; 3.40 EUR/km first 3 km; day 3.10 EUR/km from 3–10 km, 2.80 EUR/km after 10 km; night/Sunday/holiday 3.20 EUR/km beyond 3 km; waiting 45 EUR/hour; qualifying large vehicle surcharge 11 EUR from 5 passengers. The calculator gives indicative values, excluding other applicable conditions and exact meter increments.

Sources checked 29 December 2026:
- https://comforttaxi.de/preise.html (2027 tariff comparison, not competitor business claims)
- https://www.lvs-saar.de/fileadmin/user_upload/Taxitarif_im_Pflichtfahrgebiet_Saarland_ab_1._Januar_2027.pdf (tariff overview)
- https://www.lvs-saar.de/fileadmin/user_upload/Taxitarif-Verordnung_ab_1._Januar_2027.pdf (ordinance)
- https://recht.saarland.de/bssl/search (official law portal)

Airport planning distances/times rounded conservatively from Rome2Rio's driving route figures from Saarbrücken and Comfort Taxi's approximate time references:
- SCN 13 km / 20 min — approx. €45
- LUX 96 km / 1h15 — approx. €280
- HHN 103 km / 1h30 — approx. €300
- FRA 168 km / 2h — approx. €480
- ETZ 85 km / 1h15 — approx. €245

Long-distance prices are arithmetic extrapolations of the 2027 day tariff, rounded to €5 for planning, not actual offers or mandatory tariffs outside the compulsory tariff area. Confirm actual fares and traffic-dependent times with the owner before publication. Source routes:
https://www.rome2rio.com/de/s/Saarbr%C3%BCcken/Flughafen-Saarbr%C3%BCcken-SCN
https://www.rome2rio.com/de/s/Saarbr%C3%BCcken/Flughafen-Luxemburg-LUX
https://www.rome2rio.com/de/s/Saarbr%C3%BCcken/Frankfurt-Hahn-Airport
https://www.rome2rio.com/s/Saarbr%C3%BCcken/Frankfurt-Airport-FRA
https://www.rome2rio.com/s/Saarbr%C3%BCcken/Metz-Nancy-Airport-ETZ

## Netlify migration — after explicit approval only
The 2027 repository is independent. Retain the original Netlify project and domain configuration until a separately approved release.

1. Review the branch and complete the checklist before a release.
2. In Netlify create a **new** isolated site from that new repository. The committed `netlify.toml` uses Node 22, `npm run build`, publish directory `dist`, and the existing serverless function folder. Keep the staging URL private or access-controlled; `noindex` is not an access control.
3. Keep the staging app non-live initially. The frontend flag in `js/config.js` is false; the functions additionally require `CTS_LIVE_ENABLED=true`. No keys are ever in browser code. Configure server-side environment variables in Netlify (see .env.example). Do not enable until privacy and production testing completed. Test with controlled test data and operator approval only. 
4. Confirm the FormSubmit destination, delivery, anti-spam controls and privacy terms. Keep AI, address suggestions and optional notifications off until individually configured and approved. See [booking automation](docs/BOOKING-AUTOMATION.md).
5. After release approval, remove preview-only legal warnings once the actual details are completed, set `CTS_INDEXING_ENABLED=true` only when the production Netlify site uses the verified custom domain, and set `CTS_LIVE_ENABLED=true` separately to enable bookings. Review the DNS configuration and custom domain, redirects, TLS certificate, domain verification, and search console. Preserve previous Netlify project for rollback; only switch citytaxisaarbrucken.de after staging acceptance. Generate a new status badge from the new Netlify project's dashboard, not the existing badge.

## Release blockers / German legal review
The legal pages and implementation are drafts, not a legal compliance certification. The operator must verify:
- DDG §5: exact owner, business address, business form, VAT ID, competent licensing/supervisory authority including address, any registration details, and applicable dispute resolution information.
- GDPR Arts. 5, 6, 13, 28, 44ff: actual controller, providers and recipients (Netlify, FormSubmit, Google, Resend, Meta, Anthropic), DPA and third-country safeguards, legal bases, retention and deletion periods, and complaint authority. Do not enable live functionality until these are documented. Do not collect medical diagnoses or other sensitive information in Nova or the booking form.
- TDDDG §25: no cookies, browser storage, tracking scripts, external fonts or embedded external maps are used here; revisit if optional tools are introduced. External links initiate third-party access only when clicked.
- EU AI Act Art. 50: Nova is identified as AI before use and not a driver/dispatcher. Verify obligations for the deployed implementation.
- BFSG: determine applicability (including possible microenterprise service exemption) and audit real website against applicable accessibility standard. Reduced motion, keyboard focus, semantic labels, language support and contrast precautions are implemented, but no conformity audit is claimed.
- Confirm vehicle passenger capacities, payment methods, service list, tariff and actual airport estimates. The Touran capacity is deliberately not stated as seven passengers, because seats may include the driver.
- Confirm current brand, images and asset usage rights. 
- Perform real browser, mobile, screen reader, keyboard, security and live delivery testing. Set a production rate limit on public chatbot endpoints; monitor abuse, avoid logging customer messages and review any provider changes through 2027.

Legal references:
https://www.gesetze-im-internet.de/ddg/__5.html
https://www.gesetze-im-internet.de/ttdsg/__25.html
https://eur-lex.europa.eu/eli/reg/2016/679/oj
https://eur-lex.europa.eu/eli/reg/2024/1689/oj
https://www.bundesfachstelle-barrierefreiheit.de/DE/Barrierefreiheitsstaerkungsgesetz/barrierefreiheitsstaerkungsgesetz

## Airport photo experience
The airport selector uses five real, locally hosted archival photographs from Wikimedia Commons. A separate ground-to-air route animates the right-facing side-profile VW Touran, its wheels and a small aircraft route symbol. This is a conceptual trip illustration, not live airport footage or flight tracking. The photographs may show an earlier airport configuration; transfer prices and drive times remain estimates. All credits and source licences are linked in the footer through sources.html. Responsive cropping, resizing and CSS overlays are documented there.

| Airport | Photo and author | License |
|---|---|---|
| SCN | [Saarbrücken - Flughafen - SCN - Terminal.JPG](https://commons.wikimedia.org/wiki/File:Saarbr%C3%BCcken_-_Flughafen_-_SCN_-_Terminal.JPG) — Kleinblittersdorfer | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| LUX | [Luxembourg Findel Airport Terminal BW 2026-10-15 15-20-27.jpg](https://commons.wikimedia.org/wiki/File:Luxembourg_Findel_Airport_Terminal_BW_2026-10-15_15-20-27.jpg) — Berthold Werner | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| HHN | [Flughafen Frankfurt-Hahn, Terminal-0300.jpg](https://commons.wikimedia.org/wiki/File:Flughafen_Frankfurt-Hahn%2C_Terminal-0300.jpg) — © Raimond Spekking | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| FRA | [Lufthansa Technik and Frankfurt Airport DFS-tower.jpg](https://commons.wikimedia.org/wiki/File:Lufthansa_Technik_and_Frankfurt_Airport_DFS-tower.jpg) — Olga Ernst | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| ETZ | [Aéroport Metz-Nancy Lorraine4.JPG](https://commons.wikimedia.org/wiki/File:A%C3%A9roport_Metz-Nancy_Lorraine4.JPG) — Ketounette | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |

## Fleet livery
The City Taxi Saarbrücken logo supplied by the owner matches the higher-resolution logo already included in the repository. The website renders this logo as a door decal on both original fleet photographs in the hero, and on the side-profile Touran in the Saarbrücken journey and airport transfer animations. The dark Touran uses warm-white lettering, the silver Mercedes uses the original dark lettering, and both use transparent paint-like placement without a rectangular backing. These are illustrative branded composites, not new photos of physically signwritten vehicles.

## Saarbrücken landmark photography
The original Ludwigskirche image is retained. The other photos are locally hosted Commons previews displayed with responsive cropping only.

| Landmark | Author and source | License |
|---|---|---|
| St. Johanner Markt | [AnRo0002](https://commons.wikimedia.org/wiki/File:20130829St_Johanner_Markt.jpg) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Alte Brücke | [Flocci Nivis](https://commons.wikimedia.org/wiki/File:20201019_Alte_Br%C3%BCcke_Saarbr%C3%BCcken.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Saarbrücker Schloss | [EpsilonEridani](https://commons.wikimedia.org/wiki/File:Saarbruecken_Schloss_2024.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

### Additional local destinations and photos
| Landmark | Author and source | License |
|---|---|---|
| Saarbrücken Hauptbahnhof | [LoKiLeCh](https://commons.wikimedia.org/wiki/File:Saarbr%C3%BCcken_HPF.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| Europa-Galerie | [Dguendel](https://commons.wikimedia.org/wiki/File:Saarbr%C3%BCcken,_the_Europa_Galerie-1.jpg) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Bahnhof Saarbrücken-Burbach | [Stefan Oemisch](https://commons.wikimedia.org/wiki/File:BurbachBf.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |

Apartment Club is a booking shortcut, not an illustrated partner business. The address, Bahnhofstraße 37, is sourced from [the club's official website](https://apartmentclub.de/); the Europa-Galerie address (Trierer Straße 1) is sourced from [Saarbrücken Tourism](https://tourismus.saarbruecken.de/besuchen/sehenswuerdigkeiten/bergwerksdirektion). No club photo is used. Place shortcuts are editable destination text, not live routing or a booking confirmation.

### Customer journey review
- Visitors see the fleet, city tour, services, airports and booking form in that order. The header and mobile toolbar keep direct booking available.
- Ride details precede contact details; optional preferences and notes are collapsed but remain accessible.
- The airport direction control pre-fills pickup or destination; its animation reveals distance, time and estimated price along the route. Prices remain non-binding planning estimates.
- Nova opens from the homepage, booking section and mobile action bar. In local demo mode it guides customers with typed date/time and passenger controls. The live API remains disabled until release approval. Its bounded context now retains up to 18 recent messages to reduce lost fields during a multi-turn request.
- Test on real devices, verify live delivery with authorized test data, and complete legal review before launch. See docs/RELEASE-CHECKLIST.md.

### Quick contact and page navigation
The fixed contact control exposes WhatsApp, phone and email on both desktop and mobile. Its popup closes on selection, outside click or Escape. No external service is contacted until the customer selects its link. A back-to-top button appears after scrolling, and honors the user's reduced-motion preference.

### Optional Google Places address suggestions
Local destinations work without a key. Google Places (New) is disabled by default and requires a separate billing-enabled, API-restricted server key. Enable the Places API (New), set a daily quota/budget alerts, restrict the key to that API and use appropriate server IP restrictions where available. Never put the key into JavaScript or Git. In Netlify configure `GOOGLE_PLACES_API_KEY` and `CTS_PLACES_ENABLED=true` only after reviewing the privacy notice and Google terms. Mac local testing (zsh):
```sh
read -s "GOOGLE_PLACES_API_KEY?Google Places API key: "
export GOOGLE_PLACES_API_KEY
export CTS_PLACES_ENABLED=true
npm run dev
```
Google receives address queries only when the customer enables suggestions. The preview does not submit bookings. Google integration is a paid external service; manual entry remains available.

Fleet background: [Alte Brücke Saarbrücken](https://commons.wikimedia.org/wiki/File:20201019_Alte_Br%C3%BCcke_Saarbr%C3%BCcken.jpg), Flocci Nivis, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Cropped by browser with color overlay.

### Fare calculator and payment information
The distance slider starts at 300 km and expands as customers type longer distances in the numeric field; no 100 km cap is imposed. The calculator remains a planning estimate, not a quotation. The payment section restores the methods advertised in the original City Taxi website (cash, card, contactless, PayPal and DB vouchers). Each method uses a matching line icon and a short instruction. The booking form does not collect card details or process payments. Confirm actual methods, voucher conditions and receipt arrangements before production launch.

### Interactive journey explorer
Select city, airport, business, medical or school transport to reveal service-specific choices. City and airport routes can prefill the booking form; receipt, return-trip and recurring-ride requests can be carried into booking notes without requesting health or children's personal information in the explorer. An existing address is only replaced after explicit confirmation. No submission takes place until the customer completes the booking form. Imagery for business, medical and school transport is reused from the original City Taxi repository and is illustrative; local airport and landmark credits are preserved.

## Cookie and privacy choices
The first-visit banner is in the page flow. Essential only and Allow Google Maps have the same emphasis. The form checkbox and footer settings control the same optional service. Local address suggestions and manual requests work without it. Google queries remain gated by the server configuration and consent. Nova uses a separate prompt.

A versioned localStorage preference (citytaxi.privacy) holds only a boolean, a version and an expiry up to 180 days away. No trip data or unique visitor ID is stored. Changing the choice closes suggestions and cancels outstanding queries. Bump the preference version if its purpose changes. Review all production integrations, the notice and retention period before release.

## Languages and contact

German is the default at / and /index.html. Use dist/index.html as the source for standalone previews. An explicit language link or supported lang parameter takes precedence.

Use the globe menu to switch between /, /en/, /fr/, /tr/ and /ar/. Arabic pages use right-to-left layout. Phone numbers, vehicle names and the illustrated route keep their visual order. The booking form keeps typed fields during a language change. Changing language clears an active Nova chat. The Contact menu offers WhatsApp, phone and email. Nova is optional. A passenger must review a request before dispatch receives it, and the team confirms availability separately.

## Google reviews

The default build links to the Google listing and feedback URL from the operator's original site. Its animated route is local artwork. No stored testimonials, sample ratings or review markup are published.

After approval for production, follow these steps to show Google's current selection of reviews for the operator's own office.

1. Verify the [listing](https://www.google.com/maps?cid=13072678545120459337), feedback link and ownership of the location. Obtain the matching [Place ID](https://developers.google.com/maps/documentation/places/web-service/place-id). The numeric CID is a separate identifier. Check [EEA permitted uses](https://cloud.google.com/terms/maps-platform/eea-places-api-permitted-uses), [attribution rules](https://developers.google.com/maps/documentation/places/web-service/policies), [review disclosures](https://www.gesetze-im-internet.de/uwg_2004/__5b.html) and the privacy draft.
2. Enable Places API (New) on the operator's Google Cloud project, check the Place Details billing tier and set usage quotas. Configure GOOGLE_PLACES_API_KEY for Netlify Functions only. Keep the key out of Git and browser code. Set CTS_GOOGLE_PLACE_ID and CTS_REVIEWS_ENABLED=true for builds and functions. The site also requires its existing production environment and CTS_LIVE_ENABLED=true. A new approved production build is required to show the load button. Leave this feature off for local review.
3. At /en/#reviews choose “Show reviews here”. This is a separate one-time choice from address suggestions. The browser sends the language to /api/reviews. The server checks the listing against the original Google CID or, if absent, the dispatch phone. Profile pictures load directly from Google's image host without a referrer. Review data stays in page memory until hidden, navigation or a language change. No customer trip data is sent to Google by the viewer.
4. Verify original text, dates, author links and source links. The viewer shows up to five reviews in Google's relevance order, including lower ratings. Check arrow keys, reduced motion and failure fallback. If the listing cannot be matched or a review lacks required fields, the page retains its external links. Google is the source. We do not independently verify each ride.
