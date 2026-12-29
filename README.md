# City Taxi Saarbrücken — 2027
A separate, local-first redesign for the 2027 operating year. Folder name: **Taxi Redesign 2027**. Repository name proposed for later: **CityTaxiSaarbrucken-2027**.

## Start on your Mac
1. Download the ZIP and open it in Finder (double-click). Move the extracted **Taxi Redesign 2027** folder onto your Desktop if it is in Downloads.
2. Open Terminal and paste these commands one at a time:
   ```bash
   cd ~/Desktop/"Taxi Redesign 2027"
   node --version
   npm run dev
   ```
   Requires Node.js 22 or newer (LTS recommended: https://nodejs.org/). No npm dependencies or installation are required. If the folder has a different location, type `cd ` then drag the folder from Finder into Terminal.
3. Go to http://localhost:5173/?lang=en in Chrome or Safari.
4. To stop the server, press Control+C in Terminal. If port 5173 is occupied, run `PORT=5174 npm run dev` and open http://localhost:5174.
5. Check the two local Git commits:
   ```bash
   git status
   git log --oneline
   git remote -v
   ```
   The last command deliberately returns nothing: this is independent and cannot accidentally push to the previous repository.

## What to review
- Fleet header: the Mercedes E-Class and Volkswagen Touran use the original business assets; switch between vehicles or pause their motion.
- Saarbrücken landmark scene: Ludwigskirche, St. Johanner Markt, Alte Brücke and Saarbrücker Schloss. The side-on Touran arrives, pauses for pickup and departs in a separate illustrated road timeline, with rotating wheels and landmark changes. No cartoon passenger or simulated real footage. Use Pause or Replay; reduced motion is respected.
- German, English and French home page; German legal draft pages. Check mobile layout, accessibility, keyboard use and text in each language.
- Five airport shortcuts from central Saarbrücken; select a card to populate the booking destination.
- Fare estimator with day/night/Sunday/holiday tariff, waiting time and qualifying large-vehicle surcharge.
- Nova: local guided simulation, sample ride, review details, edit or explicitly submit. Preview sends nothing to the operator or to Anthropic.
- Booking form: complete with test details, verify the preview status. This is a request workflow, never automatic confirmation or a driver-tracking service.

## Source and verification
This repository includes a local baseline commit reconstructed from the source files of PR #5 (`redesign/minimal-2026`) at https://github.com/hafeezullah05/CityTaxiSaarbrucken/pull/5 and the selected original images, legal pages, and Netlify functions. It is not a full clone of old Git history; protected network access prevented cloning. The second commit contains the 2027 implementation. All source needed for this new site is included. No credentials or real customer data are included.

```bash
npm test
npm run build
```
The build outputs `dist/`, which is ignored by Git and regenerated on demand. Five automated tests verify the 2027 tariff, local HTML paths, language changes and local simulation, disabled live functions, and the HTTP server's restricted file access. JavaScript syntax checked. Actual visual browser testing was unavailable because the execution environment lacked a browser binary; review in Safari/Chrome and run keyboard/assistive technology checks before launch. The production endpoints have not been truly invoked or tested with credentials.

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
**Do not link this project to Netlify or switch the domain yet.** The current repository, PR #5, current Netlify project and live site remain unchanged. No current status badge is copied: the badge supplied belongs to the existing Netlify project and would misrepresent this separate version.

1. Approve local design and resolve the checklist below. Create a new GitHub repository named `CityTaxiSaarbrucken-2027` (private recommended initially), attach it as `origin` only after confirming the URL, then push main. Do not copy or reuse the original remote.
2. In Netlify create a **new** isolated site from that new repository. The committed `netlify.toml` uses Node 22, `npm run build`, publish directory `dist`, and the existing serverless function folder. Keep the staging URL private or access-controlled; `noindex` is not an access control.
3. Keep the staging app non-live initially. The frontend flag in `js/config.js` is false; the functions additionally require `CTS_LIVE_ENABLED=true`. No keys are ever in browser code. Configure server-side environment variables in Netlify (see .env.example). Do not enable until privacy and production testing completed. Test with controlled test data and operator approval only. 
4. Existing FormSubmit booking integration uses the same recipient and POST shape once explicitly enabled. Nova retains the current Anthropic server function and validates returned booking data; customer presses Send separately. Confirm FormSubmit activation, delivery, spam/rate limiting and provider data protection. The optional CallMeBot notification endpoint is disabled, stripped of customer PII and protected with an authorization token; it needs a trusted server-side trigger if re-enabled. Do not expose a token in the frontend.
5. After release approval, remove preview-only legal warnings once the actual details are completed, remove noindex, update canonical/alternate links and set live flag for production. Review the DNS configuration and custom domain, redirects, TLS certificate, domain verification, and search console. Preserve previous Netlify project for rollback; only switch citytaxisaarbrucken.de after staging acceptance. Generate a new status badge from the new Netlify project's dashboard, not the existing badge.

## Release blockers / German legal review
The legal pages and implementation are drafts, not a legal compliance certification. The operator must verify:
- DDG §5: exact owner, business address, business form, VAT ID, competent licensing/supervisory authority including address, any registration details, and applicable dispute resolution information.
- GDPR Arts. 5, 6, 13, 28, 44ff: actual controller, providers and recipients (Netlify, FormSubmit, Google mail, Anthropic), DPA and third-country safeguards, legal bases, retention and deletion periods, and complaint authority. Do not enable live functionality until these are documented. Do not collect medical diagnoses or other sensitive information in Nova or the booking form.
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
The airport selector uses five real, locally hosted archival photographs from Wikimedia Commons. A separate ground-to-air route animates the right-facing side-profile VW Touran, its wheels and a small aircraft route symbol. This is a conceptual trip illustration, not live airport footage or flight tracking. The photographs may show an earlier airport configuration; transfer prices and drive times remain estimates. Credit and license links appear for every selected airport. Each photo is distributed under its original license; it was obtained as a resized preview and displayed with responsive cropping only.

| Airport | Photo and author | License |
|---|---|---|
| SCN | [Aerial image of the Saarbrücken airport.jpg](https://commons.wikimedia.org/wiki/File:Aerial_image_of_the_Saarbr%C3%BCcken_airport.jpg) — Carsten Steger | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| LUX | [Luxembourg-Findel International Airport.jpg](https://commons.wikimedia.org/wiki/File:Luxembourg-Findel_International_Airport.jpg) — Les Meloures | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| HHN | [Aerial image of the Frankfurt-Hahn airport.jpg](https://commons.wikimedia.org/wiki/File:Aerial_image_of_the_Frankfurt-Hahn_airport.jpg) — Carsten Steger | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| FRA | [FRA T3 2024.jpg](https://commons.wikimedia.org/wiki/File:FRA_T3_2024.jpg) — Yuezhi Huang | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| ETZ | [Aeroport Metz-Nancy3.jpg](https://commons.wikimedia.org/wiki/File:Aeroport_Metz-Nancy3.jpg) — Ske | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |

## Fleet livery
The City Taxi Saarbrücken logo supplied by the owner matches the higher-resolution logo already included in the repository. The website renders this logo as a door decal on both original fleet photographs in the hero and fleet cards, and on the side-profile Touran in the Saarbrücken journey and airport transfer animations. The dark Touran uses warm-white lettering, the silver Mercedes uses the original dark lettering, and both use transparent paint-like placement without a rectangular backing. These are illustrative branded composites, not new photos of physically signwritten vehicles.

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
- Booking directly follows the hero and trust band. A mobile action tray gives call, request and Nova access without two floating overlays.
- Ride details precede contact details; optional preferences and notes are collapsed but remain accessible.
- The airport direction control pre-fills pickup or destination; its animation reveals distance, time and estimated price along the route. Prices remain non-binding planning estimates.
- Nova can be opened from booking; in local demo mode it guides customers with typed date/time and passenger controls. The live API remains disabled until release approval. Its bounded context now retains up to 18 recent messages to reduce lost fields during a multi-turn request.
- All changes remain in the local review workspace. A real mobile/desktop browser audit, live delivery test, German legal review, production SEO and operator confirmation remain prerequisites for deployment.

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
The distance slider starts at 300 km and expands as customers type longer distances in the numeric field; no 100 km cap is imposed. The calculator remains a planning estimate, not a quotation. The payment section restores the methods advertised in the original City Taxi website (cash, card, contactless, PayPal and DB vouchers), and uses the original repository's PayPal and DB images. Payment information is informational only: the booking form does not collect card details or process payments. Confirm actual methods, voucher conditions and receipt arrangements before production launch.

### Interactive journey explorer
Select city, airport, business, medical or school transport to reveal service-specific choices. City and airport routes can prefill the booking form; receipt, return-trip and recurring-ride requests can be carried into booking notes without requesting health or children's personal information in the explorer. An existing address is only replaced after explicit confirmation. No submission takes place until the customer completes the booking form. Imagery for business, medical and school transport is reused from the original City Taxi repository and is illustrative; local airport and landmark credits are preserved.
