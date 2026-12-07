# 1. Repository Intelligence Report

Audit date: 2026-12-07 · Commit audited: `3a11880` ("Tectonica v2") · Auditor: Claude Code (automated audit, human review pending)

## 1.1 What was actually inspected

| Inspected | How |
|---|---|
| `index.html` (680 lines, 89 KB): every line of HTML, CSS and JavaScript | Read in full |
| `tools/build_v1_data.py`, `build_v2_data.py`, `build_v2_extras.py` | Read in full |
| `README.md`, `DATA_LICENSES.md`, `tools/README.md`, `LICENSE`, `robots.txt`, `sitemap.xml` | Read in full |
| All 47 files in `data/` | Structure, sizes, gzip sizes, and key fields checked with a Python script. Not every coordinate was checked. |
| Running app | Loaded in headless Chromium. Measured load time and bytes, captured console errors, and tested search, unit switching, deep links and a CDN outage. |
| `og-image.png` | Referenced only. Not opened. |

There is no backend, database, authentication, AI/ML, agent, CI, test, package manifest or infrastructure-as-code anywhere in the repository. Where the brief asks about those areas, the honest answer is that they do not exist. This report does not invent them.

## 1.2 What the product is

Tectonica is a **free, non-commercial educational single-page website**: an interactive 3D globe (D3 orthographic projection on a 2D canvas) showing plate tectonics. It is hosted on GitHub Pages at `msabid.github.io/tectonica` (from `index.html:11`, `robots.txt`). It has two commits; v2 is about one day old.

Features (verified in code):
- **Earth view**: countries (two levels of detail), provinces at zoom ≥ 2.5, about 15,200 cities, day/night terminator from a solar-position formula (`index.html:347`).
- **Plates view**: 52 PB2002 plates (54 polygons), 7 boundary classes, motion arrows from per-plate Euler poles with a grid fallback (`:324-328`).
- **Layers**: live USGS M4.5+ 30-day feed with a bundled fallback (`:609-613`); 1,209 Holocene volcanoes plus 37 "erupting" volcanoes; a seafloor-age raster drawn in time-budgeted chunks (`:351-363`).
- **Inspect a point**: plate, speed, direction, nearest boundary, elevation, ocean name, M5+ quakes within 250 km since 2016, nearest volcano, seafloor age (`:482-499`).
- **Cross-sections**: great-circle slice with an elevation profile, M5+ hypocentres within 150 km, boundary markers and an automatic interpretation of subduction slabs (`:516-556`).
- **Time machine**: 240 Ma to today, coastlines and plate edges interpolated between 10 Myr frames, and the user's city followed back in time (`:559-600`).
- **Search**: countries, provinces, cities, coordinates; tolerates one-character typos (`:642-659`).
- **Accessibility mode**, km/miles units, keyboard globe control, `prefers-reduced-motion`, colour-blind-safe palette (Okabe-Ito).
- **SEO**: OpenGraph, JSON-LD `WebApplication` and `FAQPage`, sitemap, canonical URL.

## 1.3 Technology stack

| Layer | Technology |
|---|---|
| Front end | Hand-written vanilla JS in one inline `<script>` block, D3 v7.8.5 and topojson-client 3.0.2 from cdnjs (no SRI), Google Fonts |
| Rendering | Canvas 2D through `d3.geoPath`; cross-section drawn as inline SVG |
| Data | Static JSON/TopoJSON. Grids are base64-packed `Int16`/`Uint8` arrays. 14 MB raw. |
| Live data | USGS GeoJSON summary feed, fetched directly by the browser |
| Build | One-off Python scripts (numpy, scipy, shapely, h5py, mapshaper) with hard-coded local paths |
| Hosting | GitHub Pages (static) |
| Back end, database, auth, AI | None |

## 1.4 Architecture (as built)

```
Browser ──► GitHub Pages: index.html + data/*.json (static, lazy-loaded via need())
   │
   ├──► cdnjs (d3, topojson) ── single point of failure for boot
   ├──► Google Fonts
   └──► earthquake.usgs.gov (live quakes; falls back to data/quakes_month.json)
```

The core pattern is `need(name,url,after,label)` (`:298`). It is a memoised lazy loader that redraws when data arrives and shows a retry toast on failure. All state lives in one object `S`, and all data in `D`. `draw(fast)` redraws the whole globe each frame, with a cheaper "fast" path while the user is interacting.

## 1.5 Strengths (keep these)

1. **Good engineering for its size.** Lazy loading, level-of-detail switching, a time-budgeted raster job, label collision avoidance and graceful fallback from the live feed all work.
2. **Real scientific grounding.** It uses peer-reviewed models (Bird 2003, Müller et al. 2019, SRTM15+) with DOIs, and states its limitations honestly in the UI (`:176`, `:244`).
3. **Unusually careful licensing and privacy text.** Each dataset's licence is listed, and the page uses no cookies, analytics or ads.
4. **Accessibility is designed in**: keyboard operation, a11y mode, reduced motion, colour-blind palette, 44–48 px touch targets.
5. **Near-zero operating cost**: a static site with no server.

## 1.6 Measured runtime facts

| Measure | Result |
|---|---|
| Core globe ready (local server, desktop) | 1.26 s |
| Bytes on first load (uncompressed) | 2.73 MB in 14 requests |
| Estimated gzip size of first-load data | about 0.8 MB (cities.json alone is 411 KB gzip) |
| Time-machine payload | +1.19 MB `coast.json` and +1.46 MB `paleo/cities.json` (gzip) |
| Console errors during normal use | 0 |
| cdnjs blocked | Page stays on "Loading the globe…" forever with no error message (**bug**) |
| `?lat=999&lon=999` | Shows "Remote area, 999.00°N, 999.00°E" (**bug**) |
| Search "Madrid", then switch to miles | Info card stays in km (**bug**; Lisbon updates correctly) |

## 1.7 Missing capabilities

- No automated data refresh. `erupting.json` and `quakes_m5.json` are frozen at 2026-12-06, yet the UI says "Erupting now".
- No tests, CI, linting or type checks.
- Builds can't be reproduced. Scripts for `velocity.json`, `plates.json`, `plategrid.json`, `admin1.json`, `countries-*.json`, `paleo/*` and `seafloor_age.webp` are missing, and the scripts that do exist use `/home/claude/probe/` paths.
- No offline or PWA support, which matters for classrooms with poor connectivity.
- No translations (English only).
- No usage measurement of any kind, so demand cannot be validated.
- No data export or API for researchers.
- No error reporting.

## 1.8 Architectural weaknesses

- A single 89 KB file mixes markup, seven `<style>` blocks and about 420 lines of dense minified-style JS. It can't be unit-tested, and the code is hard to review.
- The app boots from a third-party CDN with no fallback and no integrity check.
- Two incompatible plate models are joined together: Bird 2003 geometry with Müller 2019 velocities. Fourteen of the 52 plates have **no** Euler fit, and some fits have an RMS error of 20–28 mm/yr from 5–9 samples (`data/euler.json`). The UI shows a single precise number with no uncertainty.
- Data files are not versioned or content-hashed, so a deploy can mix old and new files from caches.

## 1.9 Critical dependencies

| Dependency | Risk |
|---|---|
| cdnjs | Boot fails completely if it is unreachable (verified) |
| USGS feed | Low risk; the fallback exists |
| GitHub Pages | Soft limit of 100 GB/month bandwidth; GitHub's docs say Pages should not host a commercial business |
| Smithsonian GVP data | **Non-commercial only.** This blocks any monetisation while the data is shipped. |
| GPlates Web Service | Used at build time only. Its terms were not reviewed in this audit. |

## 1.10 Technical debt (summary)

Dead code (the quick-start handler at `:662-667` targets `[data-q]` elements that don't exist; `gridCode()` at `:329` is never called). An unused 330 KB `data/seafloor_age.webp`. Build scripts that are missing or incomplete (`build_v2_data.py` ends by printing keys). The storage prefix `pe_` is a leftover name. Unvalidated URL parameters.

## 1.11 Security and privacy risks

The attack surface is small: no accounts, no stored user data, and the HTML that interpolates text uses `esc()`. The risks that remain:
- **Supply chain**: cdnjs scripts without SRI and no Content-Security-Policy.
- **Privacy**: Google Fonts sends visitors' IP addresses to Google. The privacy note discloses this, but EU case law (LG München, 2022) treats it as a GDPR risk. Self-hosting the fonts removes it.
- **Misinformation and safety**: stale "erupting now" status. The disclaimer is good but appears only in the footer.

## 1.12 Operational risks

The project depends on one maintainer, has no monitoring, and builds can't be reproduced. If the maintainer stops, the data goes stale silently.

## 1.13 Commercial readiness

**Not ready, and legally blocked as shipped.** `DATA_LICENSES.md` says correctly that the Smithsonian data forces the whole site to be non-commercial. Any revenue model needs one of three things: removing that data, replacing it (NOAA NCEI publishes a volcano locations database it describes as public use, but that data is derived from GVP, so get legal advice), or written permission from the Smithsonian.

## 1.14 Overall maturity

| Dimension | Level (1–5) |
|---|---|
| Product and UX | 4: polished, coherent, accessible |
| Scientific content | 3.5: sound sources; uncertainty not shown |
| Code quality and maintainability | 2: works, but is a monolith with no tests |
| Data pipeline and reproducibility | 1.5 |
| Operations | 1.5 |
| Security | 3: small surface, missing hardening |
| Commercial readiness | 0.5: licence-blocked, no measurement |

**Verdict:** a high-quality **prototype or early product**. It is a strong educational tool, but it is not yet a maintainable, reproducible or measurable platform.
