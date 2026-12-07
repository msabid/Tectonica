# Tectonica: Product, Engineering and Business Audit (2026-12-07)

| # | Document | Covers deliverables |
|---|---|---|
| 1 | [01-repository-intelligence.md](01-repository-intelligence.md) | 1 repository report, maturity |
| 2 | [02-improvement-backlog.md](02-improvement-backlog.md) | 2 sixty findings, 3 prioritised backlog ([scoring script](score_backlog.py)) |
| 3 | [03-architecture-roadmap-quality.md](03-architecture-roadmap-quality.md) | 4 future architecture, 16 security roadmap, 17 roadmap, 18 testing, 19 documentation plan |
| 4 | [04-business-finance-market.md](04-business-finance-market.md) | 6 societal strategy, 7 premium catalogue, 8 pricing, 9 payments, 10 partnerships, 11 competitors, 12–14 finance and break-even, 15 risk register |
| 5 | [05-agent-organization.md](05-agent-organization.md) | 5 multi-agent organisation |
| 6 | [06-product-opportunities.md](06-product-opportunities.md) | Cycle 2: 100 product opportunities, screened and prioritised |
| 7 | [07-premium-experiments.md](07-premium-experiments.md) | Cycle 2: premium as an option, demand tests, experiments without tracking, no-loss checklist |
| — | [../STATUS.md](../STATUS.md) | Living project status, updated every cycle |
| — | This file | 20 executive recommendation |

**Scope note:** all of `index.html`, every build script and every document was read, and every data file's structure was checked. The app was run in headless Chromium. No production code was changed during the audit. Market facts come from web searches on 2026-12-07 and are cited. All prices and demand figures are labelled as estimates.

## Progress since the audit (2026-12-07)

| Finding | Status |
|---|---|
| F01, F09 CDN boot failure | **Done**: libraries vendored with SHA-256 checks; error message instead of endless loading; `<noscript>` |
| F06 units bug ("M" names) | **Done**, with a regression test |
| F07 invalid deep links | **Done**, with a regression test |
| F08 dead quick-start code | **Deleted** (owner's decision) |
| F16, F17, F37 stale data | **Done**: quakes re-checked every 5 min in the browser; new M5+ quakes counted; dated eruptions with a 21-day staleness rule; 3-hourly refresh pull request |
| F14, F20 scheduled jobs + validation | **Done**: `tools/fetch_live.py`, `tools/validate.py`, `.github/workflows/` |
| F18, F22 rebuildable data | **Done**, with a measured reproduction record in `docs/data-pipeline.md` |
| F19 unused image | **Deleted** |
| F39 citable | `CITATION.cff` and `.zenodo.json` added; DOI waits on the repository being public (see `docs/decisions.md` D4) |
| F42 analytics | **Decided**: keep the no-analytics promise; use Search Console (D2) |
| F49 tests | **Done** (cycle 2): 34 browser tests (incl. axe accessibility scans), 9 unit tests with fuzzing, 6 validator tests, run in CI |
| F52 domain | **Options listed** (D3); recommendation is free `tectonica.pages.dev` |
| F04, F40 uncertainty and methodology | **Done** (cycle 2): confidence label on every plate speed; `methodology.html` |
| F12, F41 exports and permalinks | **Done** (cycle 2): links for place, time, cut and layers; SVG and CSV exports (PNG of the globe still open) |
| F15, F22 open data | **Done** (cycle 2): `data/catalog.json`, checked by the validator |
| F26, F27 security policy and fonts | **Done** (cycle 2): CSP; fonts self-hosted; no outside requests except USGS |
| F29, F60 hazard note and agencies | **Done** (cycle 2) |
| F30, F31 CPU | **Done** (cycle 2): measured 11–24× less CPU |
| F35 fetch timeout | **Done** (cycle 2) for the live feed |
| F44, F45 accessibility | **Done** (cycle 2): combobox semantics; text description of the globe |
| F61, F62 (new) | **Found and fixed** in cycle 2, with regression tests |

---

## Executive decision report

**What is wrong today?**
The product is good and its foundations are fragile. Three bugs were reproduced in a browser: switching to miles skips any place whose name starts with "M", deep links with invalid coordinates are accepted, and the page hangs silently if cdnjs is blocked. "Erupting now" comes from a snapshot frozen on 2026-12-06. The data build can't be reproduced. There are no tests. Plate speeds are shown without uncertainty, although 14 of 52 plates have no fitted motion. The site can't legally be monetised as it stands, because of the Smithsonian non-commercial terms.

**The 10 highest-value improvements**
1. Self-host D3 and topojson; add a boot-failure message (F01, F09)
2. Fix the "erupting now" claim: show the date now, automate the refresh later (F16, F37)
3. Scheduled data jobs as the "back end", behind validation (F14, F20)
4. Automated tests in CI, starting with the three reproduced bugs (F49, F06, F07)
5. Inline hazard disclaimer and links to official agencies (F29, F60)
6. Show plate-speed uncertainty, plus a public methodology page (F04, F40)
7. Reproducible data build (F18)
8. Self-host fonts and add a CSP (F27, F26)
9. A free teacher pack with shareable cross-section links and exports (F58, F41, F12)
10. Own domain, with a ready plan to move hosts before a viral spike (F52, F53)

**What to build first:** the Phase 1 "do now" items. That is about 1–2 days of work at a cash cost of $0–12.

**What NOT to build:** a back end, accounts, subscriptions or billing, a runtime LLM chatbot, a 40-agent organisation, a WebGL rewrite, or a "centralised knowledge base" that duplicates USGS, GPlates or GVP. Each would add cost and risk with no demonstrated demand, and paid features would breach the current data licence.

**What could make it important to society?** Becoming the trusted, accessible, multilingual **explainer layer** over authoritative science: free for every classroom (including offline ones), honest about uncertainty, citable, with open data and links to official hazard agencies in the languages of high-risk regions.

**Competitive advantage:** no free tool found combines live hazards, plate motion, cross-sections and deep time with first-class accessibility, no tracking and transparent sources. Credibility (reproducibility, methodology, DOI) is the defensible advantage, not features.

**What can generate revenue (conditional on the licence):** classroom kits ($29/teacher/yr), school licences ($199–$499/yr), museum kiosk and white-label projects ($1,500–$5,000), and licensed animations for publishers. Grants and sponsorship are likely to be worth more than all of these. None of these prices has been validated.

**What stays free:** everything that exists today, plus translations, the methodology, open data and the basic lesson plans.

**Cost to operate:** about **$12 a year** now (domain only, once one is bought). If commercialised: about $20–50 a month plus 5% + $0.50 per transaction, plus $1,000–2,000 one-off for legal work.

**When could it break even?** On cash, it already does (cost about $0). A commercial launch would break even on cash about 6–9 months after launch in the base case, at about +$210 a month. It would not cover the maintainer's time in any modelled scenario. **[Estimate, unvalidated]**

**Worst-case exposure:** about $12 a year on the recommended path. With Phase 5, capped at about $2,400 in year one by hard limits and no contracts.

**How spending is controlled:** a written trigger for any infrastructure, a ban on runtime AI, hard caps with 50% and 80% alerts on every metered service, marketing ≤ 20% of last month's net revenue, owner approval for every commitment, and launch gates that include a licence check.

**The next 90 days**
- **Days 1–14:** Phase 1 "do now" fixes (F01, F06, F07, F09, F16 label, F19, F27, F29, F46); a test harness with regression tests; buy a domain (owner decision).
- **Days 15–45:** reproducible build and validation (F18, F20, F22); the weekly refresh workflow opening PRs (F37); monitoring (F36); CSP; CITATION.cff and a Zenodo DOI; hazard-agency links. **Owner:** write to Smithsonian GVP about the licence position, and decide on cookieless analytics (F42).
- **Days 46–90:** plate-speed uncertainty and the methodology page (F04, F40); permalinks and exports (F41, F12); the first two lesson plans tested with 3–5 real teachers; one grant application identified. Then a go/no-go review on Phase 5 using real usage data and the licence answer.

### Decisions needed from the owner
1. Approve the Phase 1 code changes (nothing has been changed yet).
2. Analytics: keep the "no analytics" promise, or adopt cookieless aggregate counts (F42)?
3. Stay non-commercial (recommended), or pursue Smithsonian permission or a replacement dataset?
4. Buy a custom domain?
5. Should the dead quick-start buttons be restored or deleted (F08)?
