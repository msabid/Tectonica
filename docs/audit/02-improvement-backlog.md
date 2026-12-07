# 2. Improvement Backlog: 60 evidence-based findings

## 2.1 Method

- Every *Verified* finding cites a file and line, or a reproduced runtime behaviour (headless Chromium, 2026-12-07). *Hypothesis* means plausible but not yet measured. *Opportunity* means a new capability, not a defect.
- Counts: 38 Verified, 2 Hypothesis, 20 Opportunities. Nothing was invented to reach 50. Where the repository is already strong (accessibility, licensing text, lazy loading), the findings are advanced opportunities, not defects.
- **Weighted score (0–100)** = (25·R + 20·U + 15·S + 10·P + 10·C + 10·K + 10·F) / 5, where each sub-score is 1–5:
  R security and risk reduction, U user impact, S research and societal value, P performance, C commercial value, K low cost (5 = cheapest), F feasibility.
  Security and user trust carry the most weight because the product's main asset is credibility with teachers and learners.
- To reproduce the ranking: `python3 docs/audit/score_backlog.py`. The sub-scores are the auditor's judgement; challenge them.

## 2.2 Ranked backlog

| Rank | ID | Finding | R U S P C K F | Score |
|---|---|---|---|---|
| 1 | F01 | Self-host D3/topojson; boot has no CDN fallback | 5 4 2 3 1 5 5 | 75 |
| 2 | F16 | Stale 'Erupting now' claim (frozen snapshot) | 5 4 4 1 1 4 5 | 75 |
| 3 | F14 | Scheduled data jobs instead of a backend | 4 4 4 1 2 4 5 | 72 |
| 4 | F29 | Inline hazard disclaimer on live layers | 4 3 3 1 1 5 5 | 65 |
| 5 | F49 | Automated tests (smoke, regression, unit) | 5 3 2 1 2 3 5 | 65 |
| 6 | F04 | Plate-speed uncertainty; 14 plates lack Euler fit | 3 3 5 1 2 3 4 | 62 |
| 7 | F37 | Nightly refresh workflow opening a PR | 4 3 4 1 1 3 4 | 62 |
| 8 | F53 | Bandwidth ceiling vs viral spike | 4 3 2 3 2 3 4 | 62 |
| 9 | F58 | Free teacher pack aligned to standards | 1 4 5 1 4 3 5 | 62 |
| 10 | F60 | Link to official national hazard agencies | 3 3 4 1 1 4 5 | 61 |
| 11 | F40 | Public methodology page | 3 2 5 1 2 3 5 | 60 |
| 12 | F20 | Data schema validation in CI | 4 2 3 1 1 4 5 | 59 |
| 13 | F27 | Self-host fonts (GDPR, speed) | 4 2 1 3 1 5 5 | 59 |
| 14 | F55 | Non-commercial licence blocks monetisation | 5 1 2 1 5 3 3 | 59 |
| 15 | F09 | Global error handler + boot failure message | 3 4 1 1 1 5 5 | 58 |
| 16 | F23 | Do NOT add an LLM chatbot now | 4 2 2 1 1 5 5 | 58 |
| 17 | F34 | Caching + service worker | 2 3 3 5 1 3 4 | 57 |
| 18 | F41 | Permalinks for cross-sections and time | 1 4 4 1 2 4 5 | 57 |
| 19 | F06 | Units switch skips places starting with 'M' | 2 4 2 1 1 5 5 | 56 |
| 20 | F36 | Free uptime and data-freshness monitor | 4 2 2 1 1 4 5 | 56 |
| 21 | F57 | Translations for high-hazard regions | 1 4 5 1 3 2 4 | 56 |
| 22 | F03 | Version/content-hash data files | 3 2 2 3 1 4 5 | 55 |
| 23 | F12 | Export cross-section/globe as PNG/SVG | 1 3 4 1 3 4 5 | 55 |
| 24 | F18 | Reproducible data build (missing scripts, paths) | 4 1 5 1 2 2 3 | 55 |
| 25 | F51 | Cloudflare Pages when traffic or commerce needs it | 3 2 2 3 3 3 4 | 55 |
| 26 | F52 | Own domain | 3 2 2 1 3 4 5 | 55 |
| 27 | F42 | Cookieless aggregate analytics (owner decision) | 2 2 2 1 5 4 5 | 54 |
| 28 | F17 | M5+ catalogue frozen; schedule refresh | 2 3 3 1 1 4 5 | 53 |
| 29 | F22 | Per-file provenance metadata | 2 1 5 1 2 4 5 | 53 |
| 30 | F24 | Rule-based 'why here?' explanations | 1 4 4 1 2 3 4 | 53 |
| 31 | F44 | Search combobox ARIA semantics | 2 3 3 1 1 4 5 | 53 |
| 32 | F59 | Offline classroom mode (PWA) | 1 3 4 3 2 3 4 | 53 |
| 33 | F15 | Static versioned open-data 'API' | 1 2 5 1 3 4 4 | 52 |
| 34 | F30 | Erupting-pulse rAF loop burns CPU | 1 3 1 5 1 5 5 | 52 |
| 35 | F45 | Text alternative for canvas view | 2 3 4 1 1 3 4 | 52 |
| 36 | F07 | Validate deep-link lat/lon/z | 3 2 1 1 1 5 5 | 50 |
| 37 | F10 | First-visit guided onboarding | 1 4 3 1 2 3 4 | 50 |
| 38 | F39 | Citable releases: CITATION.cff + Zenodo DOI | 1 1 5 1 2 5 5 | 50 |
| 39 | F54 | Architecture + data-pipeline docs | 3 1 3 1 1 4 5 | 50 |
| 40 | F26 | Add Content-Security-Policy | 4 1 1 1 1 5 4 | 49 |
| 41 | F56 | Grants/sponsorship compatible with NC status | 2 1 4 1 4 3 3 | 48 |
| 42 | F08 | Dead quick-start code: restore or delete | 1 3 2 1 1 5 5 | 47 |
| 43 | F35 | fetch timeout for data loads | 2 2 1 2 1 5 5 | 47 |
| 44 | F38 | Link/attribution checker | 3 1 2 1 1 4 5 | 47 |
| 45 | F31 | Pause spin when globe off-screen | 1 2 1 4 1 5 5 | 46 |
| 46 | F43 | Quake statistics panel (G-R, depth) | 1 2 4 1 2 3 4 | 45 |
| 47 | F13 | Debounce search / prebuilt index | 1 2 1 3 1 5 5 | 44 |
| 48 | F21 | Split cities.json (411 KB gz at boot) | 1 3 1 4 1 3 4 | 44 |
| 49 | F28 | Lint rule against unescaped innerHTML | 3 1 1 1 1 4 5 | 44 |
| 50 | F48 | CONTRIBUTING + issue templates | 1 1 3 1 1 5 5 | 42 |
| 51 | F11 | Time-machine tap identifies past landmass | 1 2 3 1 1 3 4 | 40 |
| 52 | F47 | Lint/format tooling without a build step | 2 1 1 1 1 4 5 | 39 |
| 53 | F02 | Split monolith into ES modules (no bundler) | 2 1 2 1 2 2 4 | 38 |
| 54 | F19 | Remove unused seafloor_age.webp | 1 1 1 2 1 5 5 | 38 |
| 55 | F33 | Lighter province borders | 1 2 1 3 1 3 4 | 38 |
| 56 | F32 | Cross-section boundary scan cost (measure) | 1 1 1 3 1 4 4 | 36 |
| 57 | F46 | Unnamed banner button | 1 1 1 1 1 5 5 | 36 |
| 58 | F25 | Agents only as dev-time tooling | 2 1 1 1 1 3 4 | 35 |
| 59 | F50 | Visual regression snapshots | 2 1 1 1 1 3 4 | 35 |
| 60 | F05 | WebGL renderer (defer) | 1 2 1 4 1 1 2 | 32 |

## 2.3 Findings by category

Each finding gives: **Status** (Verified, Hypothesis or Opportunity) · **Priority** · **Do now?** · Evidence · Why it matters and what happens if ignored · Solution and implementation · Complexity and time · Benefit · Dependencies.
Complexity: S < 1 day, M 1–5 days, L > 1 week. Times assume one experienced developer.

### Architecture and system design

**F01 · Boot depends on cdnjs with no fallback or integrity check**: Verified · **Critical** · Do now
- Evidence: `index.html:254-255` loads D3 and topojson from cdnjs with no `integrity` attribute. With cdnjs blocked in Chromium, the page stayed on "Loading the globe…" forever.
- Why it matters: school networks often block CDNs, and a compromised CDN could run any script on the page. If ignored, some users get a silent total failure, plus supply-chain exposure.
- Solution: vendor `d3.min.js` and `topojson.min.js` into `vendor/` with pinned versions and record their SHA-256 in `vendor/README.md`. Load them from the same origin.
- S · 1 h · Benefit: removes one external dependency from boot. Depends: none.

**F02 · Single 89 KB file mixes HTML, 7 style blocks and dense JS**: Verified · Medium · Later (Phase 2)
- Evidence: `index.html` is the whole app; functions are written on single lines (e.g. `:376-419`).
- Why it matters: it can't be unit-tested, diffs are hard to review, and contributors are put off. If ignored, every change carries more regression risk.
- Solution: native ES modules with no bundler (`js/geo.js`, `js/motion.js`, `js/render.js`, `js/ui.js`, `css/site.css`). Pure functions are exported for tests. The site stays static.
- M · 2–3 days · Depends: F49 (tests first, then refactor).

**F03 · Data files are not versioned**: Verified · Medium · Phase 2
- Evidence: fixed URLs such as `data/cities.json` (`:298` loader). GitHub Pages caches files for about 10 minutes, so after a deploy, old and new files can mix.
- Solution: a build step writes `data/manifest.json` with `{file: sha256}`, and `need()` appends `?v=<hash>`.
- S · 0.5 day · Depends: F18.

**F04 · Plate speeds shown with false precision; 14 of 52 plates have no Euler fit**: Verified · **High** · Phase 1–2
- Evidence: `data/euler.json` has null fits for NI, MO, SS, NB, JF, FT, SL, RI, MN, CR, BR, EA, JZ and GP. The worst fits are WL (RMS 28.5 mm/yr from 9 samples), SB (24.9 from 7) and NH (24.4 from 14). The fits come from Müller 2019 velocities sampled inside Bird 2003 polygons (`tools/build_v2_extras.py`). The UI prints one exact number (`:488`).
- Why it matters: research integrity. Juan de Fuca (JF), Cocos's neighbour Rivera (RI) and others are classroom favourites. Unflagged errors damage trust with teachers and researchers.
- Solution: store the RMS and sample count, and show "about X mm/yr (model estimate, ± Y)". When there is no fit, say so and name the fallback. Better still, compute rotations from the Müller model's own plate IDs, or use published relative motions (e.g. MORVEL, DeMets et al. 2010; check its licence first).
- M · 2–4 days · Depends: F18.

**F05 · WebGL renderer**: Opportunity · Low · Do **not** do now
- Canvas 2D is fast enough today (1.26 s to boot, smooth interaction). A rewrite is high cost with little user value. Revisit only if profiling on low-end phones shows a problem.

### Front end and user experience

**F06 · Switching units skips any place whose name starts with "M"**: Verified · High · Do now
- Evidence: `index.html:622`, `if(S.sel&&!S.sel.name?.startsWith('M'))`. The intent was to skip quake labels such as "M6.1", but it also skips Madrid, Mumbai, Manila and Mexico City. Reproduced: Madrid stays in km and Lisbon switches. Volcano cards (any name not starting with "M") are wrongly replaced by a generic place card.
- Solution: record `S.sel.kind = 'place'|'quake'|'volcano'` and redraw the right card for each kind.
- S · 30 min · Depends: none.

**F07 · Deep-link parameters are not validated**: Verified · Medium · Do now
- Evidence: `:675` checks only `isFinite`. `?lat=999&lon=999` showed "999.00°N", and a negative `z` gives a negative projection scale.
- Solution: clamp lat to ±90, wrap lon to ±180, clamp z to [0.8, 25], and ignore anything else.
- S · 30 min.

**F08 · Dead quick-start handler**: Verified · Medium · Do now (decide)
- Evidence: `:662-667` binds `[data-q]` buttons, and `grep` finds none in the HTML. A guided start ("See earthquakes", "Go to Pangaea") was evidently removed.
- Solution: restore it as a row of five starter buttons (this links to F10), or delete it.
- S · 1 h.

**F09 · No global error handling**: Verified · High · Do now
- Evidence: an error in the top-level script (e.g. `d3` undefined) leaves the loading text up forever. There is no `window.onerror`.
- Solution: a small inline handler that shows "Tectonica couldn't start. Reload or try another network", plus a `<noscript>` message.
- S · 1 h.

**F10 · No first-visit onboarding**: Hypothesis (no usage data) · Medium · Phase 2
- New users may never find cross-sections or the time machine. Restore the starter buttons (F08), and on the first visit only, show a three-step coach mark stored in `localStorage`. Measure the effect with F42.

**F11 · Tapping in the time machine only shows a hint**: Verified (`:591`) · Low · Phase 3
- Identify which present-day landmass sits under the tap at time *t* (reverse-interpolate `coast.json`). This answers "what was here?".

**F12 · No export of figures**: Opportunity · Medium · Phase 2
- Teachers want slides. Add "Download PNG/SVG" for the cross-section (already an SVG string at `:542-556`) and the globe (`canvas.toBlob`). The download must include attribution text.
- S · 0.5 day.

**F13 · Search does a full linear scan on every keystroke**: Verified (`:648-652`), cost not measured · Low
- About 19,000 entries are checked with string operations on each `input` event. Add a 60 ms debounce. Measure on a low-end Android phone before doing anything bigger.

### Back end and APIs

**F14 · Use scheduled jobs, not a server**: Opportunity · **High** · Phase 1
- There is no back end, and none is needed. What the product lacks is *fresh data*. GitHub Actions (free for public repos) can run the data scripts on a schedule and commit the results. This keeps cost at zero, the attack surface small and hosting static.
- Depends: F18 and F20.

**F15 · Static versioned open-data "API"**: Opportunity · Medium · Phase 3
- Publish the derived datasets (plate Euler fits with uncertainty, boundary classes, paleo city positions) as versioned JSON and CSV under `/data/v1/`, with a JSON Schema and a licence per file. Researchers and developers get an API at no running cost. Redistribution must follow each source licence; the GVP data needs care.

### Database and data management

**F16 · "Erupting now" comes from a frozen snapshot**: Verified · **Critical** · Do now
- Evidence: `data/erupting.json` has `asof: 2026-12-06`, and the volcano card says "Erupting now" (`:505`). The date appears only in the layer panel note (`:616`). Within weeks the claim becomes wrong.
- Why it matters: this is safety-adjacent misinformation, and the kind of error that ends teacher trust.
- Solution: immediately, label the card "Erupting as of <date>" and show the date in the legend. Then refresh it automatically every week (F37). After 30 days with no refresh, hide the "erupting" pulse.
- S · 1 h now; M for automation.

**F17 · M5+ catalogue frozen at 2026-12-06**: Verified · Medium · Phase 1
- `quakes_m5.json` covers 2016-01-01 to 2026-12-06. Refresh it weekly with F37. The UI already shows the date range, which is good.

**F18 · The data build can't be reproduced**: Verified · **High** · Phase 1
- Evidence: all scripts hard-code `/home/claude/probe/` (line 3 or 5 of each). No script produces `velocity.json`, `plates.json`, `plategrid.json`, `admin1.json`, `countries-*.json`, `paleo/*` or `seafloor_age.webp`. `build_v1_data.py` writes `seafloor_age.png`, which is not in the repo. `build_v2_data.py` ends with a debug `print`.
- Why it matters: if the maintainer leaves, nobody can update or fix the data. For research it can't be verified. Scientific credibility needs reproducibility.
- Solution: a single `tools/build.py` with download steps (URL, date and checksum for each source), relative paths, `requirements.txt` and a pinned mapshaper version. Write the missing scripts from knowledge of the GPlates Web Service calls.
- L · 1–2 weeks (rewriting the paleo pipeline is the bulk of it).

**F19 · Unused 330 KB `seafloor_age.webp`**: Verified (not referenced) · Low · Do now
- Delete it, or document why it is kept.

**F20 · No data validation**: Verified · High · Phase 1
- Add `tools/validate.py`: JSON parses, expected keys exist, coordinates are in range, record counts are within ±20% of the previous build, and the data is no older than N days. Run it in CI and before every automated data commit. This is the guard that stops a broken feed from shipping.

**F21 · `cities.json` (411 KB gzip) loads at boot**: Verified · Medium · Phase 2
- Ship a small `cities-labels.json` (rank ≤ 3, about 1,000 rows) at boot and load the full search index on the first focus of the search box. This saves about 350 KB on every first visit.

**F22 · No per-file provenance**: Verified · Medium · Phase 1
- `data/manifest.json` should record source, version, retrieval date, licence, sha256 and the script that produced each file. It is the basis for F03, F15 and F39.

### AI and machine learning

**F23 · Do not add an LLM chatbot now**: Opportunity (negative recommendation) · High
- Reasons: (a) an unbounded running cost on a site that costs nothing to run; (b) hallucinated science in a children's educational tool is a reputational and safety risk; (c) it breaks the "nothing leaves your browser" privacy promise. If AI is ever used, it should be **offline**: drafted explanations that experts check before they are published as static text.

**F24 · Rule-based "Why here?" explanations**: Opportunity · Medium · Phase 2
- The cross-section interpreter (`:530-536`) is a good, explainable model. Extend it to the inspect card, e.g. "Volcano here because the Pacific plate sinks beneath …". This is deterministic, testable and free to run.

### Agent intelligence and orchestration

**F25 · Use agents only as development tooling**: Opportunity · Low
- The product has no agent need. Agents help as *development* tools: a data-refresh PR bot, an independent code reviewer and a link/licence checker, all behind human merge approval. See `05-agent-organization.md`.

### Security and privacy

**F26 · No Content-Security-Policy**: Verified · Medium · Phase 1
- After F01 and F27, add `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' https://earthquake.usgs.gov; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'sha256-…'">`. The inline script needs a hash, or should move to a file (F02).

**F27 · Google Fonts sends visitors' IP addresses to Google**: Verified (`:27-28`) · High · Do now
- This is a GDPR risk under EU case law (LG München I, 3 O 17493/20, 2022). Self-host the Archivo and Inter WOFF2 subsets (about 100 KB, OFL licence). This also removes a render-blocking third-party request.
- S · 1 h.

**F28 · `innerHTML` safety relies on discipline**: Verified as correct today · Low
- Every dynamic string goes through `esc()`. Add a lint rule (eslint `no-unsanitized`) so future changes stay safe.

**F29 · Hazard disclaimer only in the footer**: Verified (`:219`, `:244`) · High · Do now
- When the Earthquakes or Volcanoes layer is on, show the one-line note "Not for emergency use. For alerts, follow your local authorities." in the legend, with a link.

### Performance and optimisation

**F30 · The erupting-volcano pulse redraws the whole globe at 60 fps**: Verified (`:398`) · Medium · Phase 1
- With the Volcanoes layer on and spinning off, `requestAnimationFrame` redraws everything continuously, which drains phone batteries. Fix: limit the pulse to 15 fps, or draw it on a separate overlay canvas.

**F31 · Spinning continues when the globe is scrolled off-screen**: Verified (`:468` checks only `document.hidden`) · Low
- Add an `IntersectionObserver` and pause when the globe is not visible.

**F32 · Cross-section boundary scan**: Hypothesis · Low
- `:524` checks 241 samples against every boundary segment. Measure first; prefiltering by bounding box is easy if it turns out to be slow.

**F33 · Province borders file is large**: Verified (497 KB gzip) · Low
- Simplify it further, or split it by continent.

**F34 · No caching strategy or offline support**: Verified · Medium · Phase 2
- A service worker that caches the app shell and the static data turns repeat visits into near-zero bandwidth. It also enables F59.

### Reliability and fault tolerance

**F35 · `fetch` calls have no timeout**: Verified (`:296`) · Low · Phase 1
- Use `AbortSignal.timeout(20000)` so the existing retry toast appears.

**F36 · No monitoring**: Verified · Medium · Phase 1
- A daily GitHub Actions job requests the live site, checks it returns 200, checks the data age in the manifest, and opens an issue on failure. Free.

### Automation

**F37 · Nightly or weekly data refresh as a pull request**: Opportunity · High · Phase 1
- A scheduled workflow runs the fetch and build steps (USGS, GVP weekly eruption list), runs F20 validation, and opens a PR. A human merges it, which is the approval gate. Once trusted, low-risk files (quakes) can be auto-merged.

**F38 · Link and attribution checker**: Opportunity · Low
- `lychee` in CI checks that all source, DOI and licence links still resolve.

### Research capabilities

**F39 · Make it citable**: Opportunity · Medium · Phase 1
- Add `CITATION.cff` and a GitHub–Zenodo release integration, which gives a DOI for each version. Researchers and teachers can then cite the exact version they used.

**F40 · Public methodology page**: Opportunity · High · Phase 2
- `methodology.html` documents the Euler fitting, the interpolation between 10 Myr frames, coastline back-rotation, the "vs the mantle" reference frame (**to be verified**: the velocity script is missing, so the reference frame can't be confirmed from the repo), the 250 km and 150 km search radii, and known limitations.

**F41 · Cross-sections and time can't be shared by link**: Verified (`:506` encodes only the point and view) · Medium · Phase 2
- Add `a=lon,lat&b=lon,lat&t=Ma` to permalinks so a teacher can send students to an exact cut.

### Data analytics and visualisation

**F42 · No usage measurement at all**: Verified · High (business) · **Owner decision**
- Without data, the demand assumptions in the financial model can't be tested. Option: cookieless aggregate counts (GoatCounter or Cloudflare Web Analytics, free), page views and feature clicks only. **This changes the privacy promise** (`:247`, FAQ), so the owner must decide and the text must be updated first.

**F43 · Earthquake statistics panel**: Opportunity · Low · Phase 3
- For a selected region, plot a magnitude–frequency (Gutenberg–Richter) chart and a depth histogram from the M5+ catalogue already loaded. Good for university teaching.

### Accessibility and usability

**F44 · Search lacks combobox semantics**: Verified (`:56-57`, `:654`) · Medium · Phase 1
- Add `role="combobox"`, `aria-expanded`, `aria-controls` and `aria-activedescendant` to the input, and announce the result count.

**F45 · Canvas content is invisible to screen readers**: Verified · Medium · Phase 2
- Add an `aria-live` summary of what is in view ("Centred on Japan; plates shown: Pacific, Philippine Sea…; 34 earthquakes in view") and a "list earthquakes in view" table.

**F46 · Banner button has no accessible name at load**: Verified (Playwright found 1 unnamed button) · Low · Do now.

### Developer experience

**F47 · No lint or format tooling**: Verified · Low · Phase 1
- Add a minimal `package.json` for dev tools only (eslint, prettier, playwright). The site stays build-free.

**F48 · No CONTRIBUTING file or issue templates**: Verified · Low · Phase 1
- The footer asks people to open issues for corrections and takedowns, so add "Data error" and "Rights holder request" templates.

### Testing and quality

**F49 · There are no tests**: Verified · **High** · Phase 1
- Add Playwright smoke tests (boot; each view; search; inspect; cross-section; time machine), regression tests for F06, F07 and F09, and unit tests for the pure functions (`segDist`, `eulerVel`, `sunPos`, the coordinate parser, `lev1`). Run them on every PR in GitHub Actions.
- M · 2 days.

**F50 · Visual regression**: Opportunity · Low · Phase 2
- Playwright screenshot comparisons of the three views at a fixed rotation.

### Infrastructure and deployment

**F51 · Move to Cloudflare Pages when needed**: Opportunity · Medium · Trigger-based
- GitHub Pages can't set headers (so no CSP header and no long cache lifetimes), has a 100 GB/month soft bandwidth limit, and per GitHub's docs is not meant to host a commercial business. Cloudflare Pages' free plan avoids these limits (verify its current terms before moving). **Trigger:** more than 50 GB/month, or any commercial activity.

**F52 · Own domain**: Opportunity · Medium · Phase 1
- About $10–15 a year. It makes the site portable between hosts and builds search value under your own name instead of `github.io`.

### Scalability

**F53 · Bandwidth ceiling vs. a viral spike**: Verified (by calculation) · High · Phase 1
- A first visit is about 0.8 MB compressed, and about 3.5 MB with the time machine. 100 GB ÷ 1–3.5 MB ≈ **30,000–100,000 visits a month** before reaching GitHub's soft limit. Comparable "where was my house on Pangaea" sites went viral in the press (Ancient Earth Globe coverage). Prepare F51 and F52 in advance so moving is a DNS change, not an emergency.

### Documentation

**F54 · No architecture or data-pipeline documentation**: Verified · Medium · Phase 1
- This audit starts it. Add `docs/architecture.md`, `docs/data-pipeline.md` and decision records (`docs/adr/`).

### Monetisation and business development

**F55 · The non-commercial licence blocks all monetisation**: Verified · **Critical (business)** · Owner decision
- Evidence: `DATA_LICENSES.md` ("Important" section). The GVP terms allow non-commercial use only and require written permission for anything else.
- Options: (1) stay non-commercial (recommended for now); (2) ask the Smithsonian GVP for permission; (3) replace the data with a source licensed for commercial use. NOAA NCEI's volcano locations database is listed on data.gov as public use, but it is *derived from* GVP, so get legal advice. Don't build paid features until this is resolved.

**F56 · Funding that fits non-commercial status**: Opportunity · Medium
- Education and outreach grants, university or society sponsorship without ads, donations (GitHub Sponsors). **Legal check needed:** whether donations or sponsor credits count as "commercial" under the Smithsonian terms.

### Social impact and public utility

**F57 · Translations**: Opportunity · High (societal) · Phase 3
- Hazard literacy matters most in Indonesia, Japan, Chile, Peru, Mexico, Türkiye, Nepal, the Philippines and Italy. Extract the strings into `i18n/<lang>.json`; start with Spanish and Bahasa Indonesia. Translators should be volunteers with domain review.

**F58 · Free teacher pack**: Opportunity · High · Phase 2
- 3–5 lesson plans mapped to the NGSS standards MS-ESS2-3 and HS-ESS2-1 (plate-tectonics evidence), using permalinks (F41) and exports (F12). This is the strongest growth channel and stays free.

**F59 · Offline classroom mode**: Opportunity · Medium · Phase 3
- A PWA with "Download for offline", building on F34. It serves schools with poor connections.

**F60 · Link to official hazard agencies**: Opportunity · High · Phase 1
- For the country tapped, link "Official earthquake and volcano alerts" (USGS, JMA, BMKG, PHIVOLCS, CSN, INGV and others) in a small static lookup table. This turns curiosity into safety information.

## 2.4 Findings added after the audit (cycle 2)

Found while testing the cycle-2 work in a browser. Both were present in commit 209d0a1 and are **fixed** in cycle 2, each with a regression test. They are scored with the same formula but kept out of the original ranking table, so that table still reproduces.

**F61 · The Andes cross-section said "the Nazca plate sinking under the Nazca plate"**: Verified · High · Fixed
- Evidence: `interpret()` (then `index.html`, now `js/app.js`) picked the largest plate on each side of the trench. On the overriding side the scan started at the trench sample, which still lies on the Nazca plate, and Nazca is larger than the Altiplano plate. Reproduced on the original commit with the "Andes (best example)" button.
- Why it matters: the flagship example taught a contradiction. A teacher would lose trust in every other explanation.
- Solution: the overriding plate is the largest plate on the far side *other than* the sinking plate. Now reads "the Nazca plate sinking under the Altiplano plate" (PB2002 puts the Altiplano microplate against the trench at 22°S).
- Score: R2 U4 S4 P1 C1 K5 F5 = 62. Test: `tests/e2e/features.spec.js` "the Andes cut names the overriding plate".

**F62 · Zoom buttons covered the search box on desktop**: Verified · Medium · Fixed
- Evidence: `#zb` was positioned against the page, not the globe, so on a 1100 px window the buttons (x 1023–1067, y 10–204) covered the right end of the search box (x 607–1067, y 12–56). Measured on the original commit.
- Solution: the buttons now sit inside the globe's frame (top right on desktop, a row in the bottom-right corner on phones).
- Score: R1 U4 S1 P1 C1 K5 F5 = 48. Tests: "zoom buttons sit on the globe" and "on a phone, zoom buttons stay inside the globe area".

**F30 and F31 confirmed by measurement**: the erupting-volcano pulse and the spin loop kept the main thread about 100% busy (5,001 and 5,003 ms of CPU per 5 s; `docs/bench/before-209d0a1.json`). Fixed in cycle 2 with an overlay canvas and an off-screen pause: 278–457 and 208–344 ms across 9 runs (`docs/bench/after-cycle2.json`).
