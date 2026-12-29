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
- Saarbrücken landmark scene: existing Ludwigskirche night photograph and alternating Mercedes-Benz / VW Touran fleet image assets. Watch the photographic car arrive, the animated passenger approach and board, and the car depart. The scene is a photo composite, not actual pickup footage. Use Pause or Replay. System reduced motion is respected at startup; Replay is an explicit opt-in.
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
The airport selector uses five real, locally hosted archival photographs from Wikimedia Commons. The animated aircraft and fleet vehicle are illustrative overlays, not live airport footage or flight tracking. The photographs may show an earlier configuration of the respective airport; the transfer prices and drive times remain estimates. Credit and license links appear in the photo panel for every selected airport. Each photo is distributed under its original license; it has been obtained as a resized preview and displayed with responsive cropping only.

| Airport | Photo and author | License |
|---|---|---|
| SCN | [Saarbrücken - Flughafen - SCN - Terminal.JPG](https://commons.wikimedia.org/wiki/File:Saarbr%C3%BCcken_-_Flughafen_-_SCN_-_Terminal.JPG) — Kleinblittersdorfer | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| LUX | [Luxembourg-Findel International Airport, April 2017-101.jpg](https://commons.wikimedia.org/wiki/File:Luxembourg-Findel_International_Airport,_April_2017-101.jpg) — Jwh | [CC BY-SA 3.0 Luxembourg](https://creativecommons.org/licenses/by-sa/3.0/lu/) |
| HHN | [Flughafen Frankfurt-Hahn.jpg](https://commons.wikimedia.org/wiki/File:Flughafen_Frankfurt-Hahn.jpg) — 123FB | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| FRA | [Terminal 3, Frankfurt (LRM 20240515 063741-RR).jpg](https://commons.wikimedia.org/wiki/File:Terminal_3,_Frankfurt_(LRM_20240515_063741-RR).jpg) — Matti Blume | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| ETZ | [Aeroport Metz-Nancy2.jpg](https://commons.wikimedia.org/wiki/File:Aeroport_Metz-Nancy2.jpg) — Ske | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |

## Fleet livery
The City Taxi Saarbrücken logo supplied by the owner matches the higher-resolution logo already included in the repository. The website renders this logo as a door decal on both original fleet photographs in the hero, fleet cards, Saarbrücken journey and airport transfer animation. The dark Touran uses a light decal background for readability. These are illustrative branded composites, not new photos of physically signwritten vehicles.
