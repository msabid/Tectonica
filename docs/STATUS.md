# Tectonica: project status

A living report, updated at the end of every development cycle. Newest cycle first. Everything marked **Done** has a test or a measurement behind it; anything else says what it is.

## At a glance (2026-12-07, end of cycle 2)

| | |
|---|---|
| Live site | **Published** at https://msabid.github.io/Tectonica/ (GitHub Pages, public repository). Cycle 2 merged into `main` on 2026-12-07; CI passed on `main`. All site links use `/Tectonica/` (GitHub Pages paths are case-sensitive). |
| Running cost | **$0 a month.** No new recurring costs in cycles 1–2. |
| Tests | 34 browser tests (incl. axe scans of 3 pages), 9 unit tests (about 8,000 random cases), 6 validator tests: **all passing** (end of cycle 2) |
| Findings | 62 audit findings (F01–F62), 11 review findings (all fixed), 100 product opportunities (P01–P100) |
| Owner actions waiting | Allow Actions to create pull requests (Settings → Actions → General); connect Zenodo and publish a release for the DOI |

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
| Pulsing rings on a separate overlay canvas; spinning pauses when the globe is off screen | `js/app.js` | CPU per 5 s: 5,001 → 278–457 ms and 5,003 → 208–344 ms (`docs/bench/`) |
| Screen-reader description of the globe (view, centre, country, layers, quakes on screen, selection); search as an ARIA combobox with a result count | `index.html`, `js/app.js` | 2 browser tests; axe scans of 3 pages: no serious or critical issues |
| Fixed F61 (Andes text) and F62 (zoom buttons) | `js/app.js`, `index.html` | Regression tests, desktop and phone |
| Request timeout for the live USGS feed (15 s, then the saved copy) | `js/app.js` | Covered by "still starts when every outside server is blocked" |
| Repeatable benchmark | `tools/bench.js` (`npm run bench`) | Before/after results in `docs/bench/` |

### Measured before and after (headless Chromium, same machine, median of 3 runs)

| Metric | Before (209d0a1) | After | Change |
|---|---|---|---|
| Requests to other servers while starting | 1 (Google Fonts) | 0 | Better (privacy) |
| CPU per 5 s, idle, volcano layer on | 5,001 ms | 278–457 ms | 11–18× less |
| CPU per 5 s, spinning, scrolled out of view | 5,003 ms | 208–344 ms | 15–24× less |
| Time until the globe is ready | 608 ms | 642 ms | Same within noise (runs ranged 589–737 ms before) |
| Bytes from the site until ready | 1,646 KB | 1,706 KB | +60 KB: fonts now come from the site instead of Google |

The ranges cover 9 runs over three benchmark sessions; re-running an identical build moved the numbers by up to ±30%, so treat small differences as noise. These are lab numbers from a fast machine with outside servers blocked. They show relative change, not what a visitor on a phone will see.

### Not done, partly done, or blocked

| Item | State |
|---|---|
| DOI (P52, F39) | **Ready**: the repository is public; waiting for the owner to connect Zenodo and publish a release (D4) |
| Publishing the site | **Done**: live on GitHub Pages |
| Plate-rotation fits (F04) | Partly done: uncertainty is shown; the fits still need review by a geoscientist (P65) |
| Live A/B testing | **Not built, deliberately**: it conflicts with the no-analytics promise (D2). An offline comparison method is in `07-premium-experiments.md` §7.4 |
| Premium entitlements and payments | **Not built, deliberately**: non-commercial (D1), and a static site can't enforce paid access. Design ready in §7.2 |
| Agency links for India, Iran, Nepal, Pakistan, Venezuela | Not added: their sites did not answer the check; global services are shown instead |

### Agents used in cycle 2

| Agent | Role | Contribution |
|---|---|---|
| Lead engineer (this session) | Investigation, implementation, tests, documentation | Everything above |
| Independent reviewer (separate agent, told to report only and edit nothing) | Adversarial review and exploratory testing of the cycle-2 changes | 11 reproduced defects, all fixed (below) |

Two roles were enough for this cycle. More agents would have added coordination cost without changing the result (see `05-agent-organization.md` §5.1).

### Independent review

A separate agent with report-only access reviewed and tested the work: 35 tool runs, its own browser scripts, desktop and phone. It found **no crashes, no XSS and no security-policy violations**. It checked every place where text reaches the page, and every URL parameter. It reproduced **11 defects**. All 11 were checked against the code, fixed, and given regression tests:

| # | Finding | Severity | Fix |
|---|---|---|---|
| 1 | A time-machine link made after tapping *near* a city didn't follow that city when reopened | Medium | Links use the city's own position |
| 2 | "Good estimate: ±0 mm per year": the fit's misfit measures agreement with the model, not accuracy | Medium (truthfulness) | Labels now say "model estimate", show misfit as "less than 0.5 mm per year" when tiny, and always note that GPS can differ; methodology rewritten |
| 3 | Link parameters stayed in the address bar, so reloads reopened the old place or view | Medium | Parameters are removed once read; copy buttons build fresh links |
| 4 | On phones the zoom row covered part of the globe; the test passed for the wrong reason | Low–medium | Row moved below the globe; the test now checks that it is below the globe and above the credits |
| 5 | CSV files began with comment lines, which Excel and pandas read as data | Low–medium | Header is now the first line; source and link are columns |
| 6 | A cut copied in the Plates view reopened in the Earth view with the wrong layers; a cut in a time-machine link was dropped silently | Low | Keeps the view; the time-machine case is reported as an invalid part |
| 7 | Escape did nothing when a search result had focus; no `aria-selected` | Low | Both fixed |
| 8 | Some Caribbean countries never matched their regional service | Low | Name aliases added; the "in <country>" text uses the same lookup |
| 9 | Documentation pointed to a missing file; the 60 km rule omitted two details | Low | Fixed |
| 10 | The Andes cut names the Altiplano microplate rather than South America | Low (content) | Correct for PB2002; explained on the methodology page |
| 11 | A cut with nearly opposite ends was accepted (an undefined great circle) | Low | Refused in links and when drawn |

Suspected issues it raised, and what was done:
- The screen-reader description cost CPU while spinning: now a short fixed sentence while the globe turns.
- Data pull requests opened by the scheduled job don't trigger CI, because GitHub doesn't run workflows for pull requests opened with the built-in token. This predates cycle 2. The refresh job runs the validator itself before opening the pull request; documented in `docs/data-pipeline.md`.

**Value of the independent review:** 11 real defects that 28 passing tests had missed, including one that made a number look more precise than it is.

### Costs and risks introduced in cycle 2

- **New costs:** none. New development dependency: `@axe-core/playwright` 4.14.1 (MPL-2.0; tests only, never served).
- **Risks:** the security policy could block a future feature; tests catch any violation. Agency URLs can change; re-check them yearly (P59). The page now has 3 script files instead of 1 inline script: one more request each, measured as no slower.

### Next priorities (cycle 3 proposal)

1. Owner: connect Zenodo and publish a release for a DOI; allow Actions to open the data pull request.
2. P13 earthquake filters, P17/P31 "why here?" explanations, P21 PNG export.
3. P36/P37 anomaly checks and summaries in the data-refresh pull request.
4. P07 teacher pack, tested with 3–5 teachers (the first real user research).
5. P65 open call for review of the plate-rotation fits.
6. P81 embeddable view.

## Cycle 1 (2026-12-07): audit and foundations

Audit of the whole repository (`docs/audit/`, 60 findings), then: fixed the units bug (F06), invalid deep links (F07) and the CDN start-up failure (F01, F09); deleted dead quick-start code (F08); live earthquakes every 5 minutes; M5+ record merged with live events; dated eruptions with a 21-day staleness rule (F16, F17); 3-hourly data refresh through pull requests with validation (F14, F20, F37); reproducible reference-data build with a measured reproduction record (F18, F22); `CITATION.cff` and `.zenodo.json` (F39); decisions on licensing, analytics and domains (`docs/decisions.md`). 15 tests, all passing.
