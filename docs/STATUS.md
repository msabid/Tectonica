# Tectonica: project status

A living report, updated at the end of every development cycle. Newest cycle first. Everything marked **Done** has a test or a measurement behind it; anything else says what it is.

## At a glance (2026-12-07, end of cycle 2)

| | |
|---|---|
| Live site | **Not published.** The repository is private and GitHub Pages is off (decision D4). Every change is on branch `claude/admiring-hawking-r4h844`, waiting for the owner. |
| Running cost | **$0 a month.** No new recurring costs in cycles 1–2. |
| Tests | 28 browser tests, 9 unit tests (about 8,000 random cases), 6 validator tests: **all passing** (cycle 2 run) |
| Findings | 62 defects and opportunities (F01–F62), 100 product opportunities (P01–P100) |
| Owner actions waiting | Merge the branch; allow Actions to open pull requests; decide public repo vs Cloudflare Pages (D4); then publish |

## Original product (before cycle 1)

A single static `index.html` with a D3 globe: Earth, Plates and Time machine views; layers for live earthquakes (USGS), volcanoes and eruptions (Smithsonian), seafloor age, plate edges and day/night; tap-to-inspect cards; cross-sections; search; accessible mode; km or miles. Data in `data/` with no build scripts, tests or automation. Libraries and fonts loaded from CDNs.

## Cycle 2 (2026-12-07): trust, sharing, open data, accessibility and speed

**Investigated:** all of `index.html` (re-read after cycle 1), the data formats behind each card, the plate-rotation fits, and 44 official agency websites (reachability checked). Baseline measured before any change (`docs/bench/before-209d0a1.json`).

**New problems found:** F61 (the Andes cross-section named the Nazca plate twice), F62 (zoom buttons covered the search box), and F30/F31 confirmed by measurement (about 100% CPU while the volcano layer was on, or while spinning off-screen). Details in `docs/audit/02-improvement-backlog.md` §2.4. Findings from the independent review are below.

**New opportunities:** 100, screened, in `docs/audit/06-product-opportunities.md`. Premium, experiments and no-loss rules in `docs/audit/07-premium-experiments.md`.

### Implemented and tested

| Feature | Files | Evidence |
|---|---|---|
| Shareable links for view, place, zoom, time, cross-section and layers; copy buttons for each | `js/lib.js` (parseLink, buildLink), `js/app.js`, `index.html` | Unit tests incl. 5,000-link fuzz and 2,000-state round trip; 4 browser tests |
| Cross-section download as SVG and CSV (with line, period, source and a link back); earthquake layer as CSV; formula-safe CSV | `js/lib.js` (toCSV), `js/app.js` | Unit tests (round trip of 1,000 random rows); 2 browser tests read the downloaded files |
| "Not a warning service" note and official-agency links on place, earthquake and volcano cards (36 countries and territories, 28 national or regional services, plus USGS and EMSC everywhere); a link to each earthquake's USGS page | `js/lib.js` (agenciesFor), `js/app.js` | 2 browser tests; URLs checked 2026-12-07 |
| Plate-speed confidence label (good, fair, rough) from each plate's fit | `js/lib.js` (speedConfidence) | Unit test of the rule; browser test |
| Methodology page explaining every number | `methodology.html` | Accessibility scan; reviewed against the code |
| Open-data catalogue with formats, licences, sizes, hashes and update dates; refreshed by the data job and checked by the validator | `tools/catalog.py`, `data/catalog.json`, `tools/validate.py`, `.github/workflows/refresh-data.yml`, `docs/open-data.md` | 2 new validator tests |
| Self-hosted fonts and a Content-Security-Policy; no request to any server except USGS | `vendor/fonts/`, `index.html` | Browser tests: no policy violations through a full tour; no outside hosts contacted |
| JavaScript moved out of the page into `js/`; pure helpers separated and unit-tested | `js/boot.js`, `js/lib.js`, `js/app.js` | All earlier tests still pass |
| Pulsing rings on a separate overlay canvas; spinning pauses when the globe is off screen | `js/app.js` | CPU per 5 s: 5,001 → 278 ms and 5,003 → 208 ms (`docs/bench/`) |
| Screen-reader description of the globe (view, centre, country, layers, quakes on screen, selection); search as an ARIA combobox with a result count | `index.html`, `js/app.js` | 2 browser tests; axe scans of 3 pages: no serious or critical issues |
| Fixed F61 (Andes text) and F62 (zoom buttons) | `js/app.js`, `index.html` | Regression tests, desktop and phone |
| Request timeout for the live USGS feed (15 s, then the saved copy) | `js/app.js` | Covered by "still starts when every outside server is blocked" |
| Repeatable benchmark | `tools/bench.js` (`npm run bench`) | Before/after results in `docs/bench/` |

### Measured before and after (headless Chromium, same machine, median of 3 runs)

| Metric | Before (209d0a1) | After | Change |
|---|---|---|---|
| Requests to other servers while starting | 1 (Google Fonts) | 0 | Better (privacy) |
| CPU per 5 s, idle, volcano layer on | 5,001 ms | 278 ms | 18× less |
| CPU per 5 s, spinning, scrolled out of view | 5,003 ms | 208 ms | 24× less |
| Time until the globe is ready | 608 ms | 642 ms | Same within noise (runs ranged 589–737 ms before) |
| Bytes from the site until ready | 1,646 KB | 1,706 KB | +60 KB: fonts now come from the site instead of Google |

These are lab numbers from a fast machine with outside servers blocked. They show relative change, not what a visitor on a phone will see.

### Not done, partly done, or blocked

| Item | State |
|---|---|
| DOI (P52, F39) | **Blocked**: needs a public repository or a manual Zenodo upload (D4) |
| Publishing the site | **Blocked** on the owner (D4) |
| Plate-rotation fits (F04) | Partly done: uncertainty is shown; the fits still need review by a geoscientist (P65) |
| Live A/B testing | **Not built, deliberately**: it conflicts with the no-analytics promise (D2). An offline comparison method is in `07-premium-experiments.md` §7.4 |
| Premium entitlements and payments | **Not built, deliberately**: non-commercial (D1), and a static site can't enforce paid access. Design ready in §7.2 |
| Agency links for India, Iran, Nepal, Pakistan, Venezuela | Not added: their sites did not answer the check; global services are shown instead |

### Agents used in cycle 2

| Agent | Role | Contribution |
|---|---|---|
| Lead engineer (this session) | Investigation, implementation, tests, documentation | Everything above |
| Independent reviewer (separate agent, report-only, no write access to the code) | Adversarial review and exploratory testing of the cycle-2 changes | See "Independent review" below |

Two roles were enough for this cycle. More agents would have added coordination cost without changing the result (see `05-agent-organization.md` §5.1).

### Independent review

_To be completed when the reviewer's report arrives._

### Costs and risks introduced in cycle 2

- **New costs:** none. New development dependency: `@axe-core/playwright` 4.14.1 (MPL-2.0; tests only, never served).
- **Risks:** the security policy could block a future feature; tests catch any violation. Agency URLs can change; re-check them yearly (P59). The page now has 3 script files instead of 1 inline script: one more request each, measured as no slower.

### Next priorities (cycle 3 proposal)

1. Owner: publish (D4), then connect Zenodo for a DOI.
2. P13 earthquake filters, P17/P31 "why here?" explanations, P21 PNG export.
3. P36/P37 anomaly checks and summaries in the data-refresh pull request.
4. P07 teacher pack, tested with 3–5 teachers (the first real user research).
5. P65 open call for review of the plate-rotation fits.
6. P81 embeddable view.

## Cycle 1 (2026-12-07): audit and foundations

Audit of the whole repository (`docs/audit/`, 60 findings), then: fixed the units bug (F06), invalid deep links (F07) and the CDN start-up failure (F01, F09); deleted dead quick-start code (F08); live earthquakes every 5 minutes; M5+ record merged with live events; dated eruptions with a 21-day staleness rule (F16, F17); 3-hourly data refresh through pull requests with validation (F14, F20, F37); reproducible reference-data build with a measured reproduction record (F18, F22); `CITATION.cff` and `.zenodo.json` (F39); decisions on licensing, analytics and domains (`docs/decisions.md`). 15 tests, all passing.
