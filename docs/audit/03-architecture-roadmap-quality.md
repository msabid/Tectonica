# 3. Future Architecture, Implementation Roadmap, Testing, Security and Documentation

## 3.1 Architecture principle: stay static for as long as possible

The most valuable architectural property Tectonica has is that it **costs nothing to run and has almost nothing to attack**. Every proposal below keeps that property until a validated need forces a change. A server, database, accounts, billing or AI would each add cost, risk and maintenance that a single maintainer can't absorb, and no user need for any of them has been shown.

### Target architecture (12 months)

```
                 ┌─────────────── GitHub repository (source of truth) ───────────────┐
                 │  src: index.html, js/*.js (ES modules), css/, vendor/ (d3, fonts)  │
                 │  tools/build.py ─► data/*.json + data/manifest.json (sha, source)  │
                 │  tests/ (Playwright + unit)  docs/  i18n/                          │
                 └──────────────┬──────────────────────────────┬─────────────────────┘
       GitHub Actions (free):   │ on PR: lint, unit, e2e,      │ cron weekly: fetch USGS/GVP,
                                │ validate data, a11y (axe)    │ build, validate, open PR
                                ▼                              ▼
                     Static host (GitHub Pages now; Cloudflare Pages when traffic > 50 GB/mo
                     or any commercial activity) + own domain + CSP/caching headers
                                │
             Browser ◄──────────┘  same-origin only, plus earthquake.usgs.gov (live feed)
             Service worker: offline app shell + data (PWA)
             /data/v1/*.json + JSON Schema = public static "API" for researchers
```

**What is deliberately absent:** application servers, a database, user accounts, payments and LLM calls. Each has an explicit trigger (§3.2) that must be met before it is built.

### 3.2 Triggers for adding infrastructure

| Component | Build only when | Cheapest compliant option |
|---|---|---|
| CDN host with headers | Over 50 GB/month, or you need CSP or cache headers | Cloudflare Pages free plan (verify current terms) |
| Accounts (teacher class lists, saved views) | Over 200 teachers *ask* for it (survey or issue count) **and** the licence question (F55) is resolved | Supabase or Cloudflare D1 free tier; magic-link sign-in; store no student personal data |
| Billing | Pilots show willingness to pay (§5) **and** commercial use is licence-clean | Merchant of record (Paddle or Stripe Managed Payments), so tax is handled for you |
| Dynamic API | Researchers need queries static files can't answer | Cloudflare Worker over static files, with rate limits |
| AI features | Never at runtime for now (F23) | Offline drafting with expert review |

## 3.3 Implementation roadmap

Costs are cash costs. Time is the maintainer's own effort unless stated otherwise. The durations assume about 10 hours a week.

### Phase 1: Stabilisation (weeks 1–4)
- **Tasks:** F01, F06, F07, F09, F16 (interim label), F19, F27, F29, F46, F35. Then F49 (test harness), F47, F20, F22, F18 (start), F37, F36, F26, F39, F48, F52, F60.
- **Dependencies:** tests (F49) come before the refactor (F02). Validation (F20) comes before the automated refresh (F37).
- **Cash cost:** about $12 (domain). Everything else is free.
- **Outcomes:** no silent boot failures, no stale "erupting now" claims, data refreshed by reviewed PRs, the site citable by DOI.
- **Success metrics:** 0 open Critical findings; tests run on every PR; data age under 8 days; Lighthouse accessibility ≥ 95.
- **Done when:** all Phase 1 items are merged, each with a passing test or a recorded manual check.

### Phase 2: Core product (months 2–3)
- **Tasks:** F02 (ES modules), F03, F04 (uncertainty), F08 and F10 (onboarding), F12 (export), F21, F24, F30, F31, F34, F40 (methodology), F41 (permalinks), F44, F45, F50, F58 (teacher pack).
- **Cost:** $0. **Outcomes:** something teachers can use in class with links and exports, and honest uncertainty.
- **Metrics:** first-load transfer under 500 KB gzip; 3 lesson plans published; methodology page live.

### Phase 3: Research and knowledge infrastructure (months 4–6)
- **Tasks:** F15 (static data API v1 plus schemas), F43 (quake statistics), F11, F57 (Spanish and Bahasa Indonesia), F59 (offline PWA), F42 (analytics, if the owner approves).
- **Cost:** $0–$20/month (only if a move to Cloudflare is triggered; the free plan is expected to be enough).
- **Metrics:** dataset downloads per month, citations, number of languages, offline installs.

### Phase 4: Agent-assisted operations (months 4–6, in parallel)
- Development-time agents only (see `05-agent-organization.md`): a data-refresh bot, an independent reviewer and a licence/link checker. All of them work through PRs with human merge.

### Phase 5: Commercialisation (month 6 or later, **gated**)
- Only if F55 is resolved **and** pilots show demand (§4.6 gates). Paid classroom features, a merchant-of-record billing provider, and entitlements checked on a server (a Cloudflare Worker with signed tokens). Never check entitlements in the browser only.

### Phase 6: Ecosystem (month 9 or later)
- Partnerships (§4.8), an embeddable widget for museums and textbooks, contributions of translations and lessons from the community.

### Phase 7: Scale
- Expand only features with measured use. Review cost per 1,000 visits every quarter.

## 3.4 Testing and quality strategy

| Layer | Tooling | Scope | Gate |
|---|---|---|---|
| Unit | Node's built-in test runner on the ES modules | `segDist`, `eulerVel`, `sunPos`, coordinate parser, `lev1`, unit formatters, `coastAt` interpolation | Every PR |
| Data | `tools/validate.py` | schema, ranges, counts within ±20% of the last build, freshness | Every PR and every refresh |
| End-to-end | Playwright (Chromium; WebKit for iOS Safari) | boot, views, layers, search, inspect, cross-section, time machine, deep links, offline CDN | Every PR |
| Regression | Playwright | F06 Madrid units, F07 invalid link, F09 blocked CDN | Every PR |
| Accessibility | `@axe-core/playwright` plus a keyboard-only script | no serious axe violations; the whole flow works by keyboard | Every PR |
| Performance | Lighthouse CI | performance ≥ 85 on mobile; transfer budget | Weekly |
| Visual | Playwright screenshots | 3 views at a fixed rotation | Every PR (manual approval of diffs) |
| Security | `npm audit` (dev dependencies), CSP report check, SRI of vendored files | | Every PR |
| Billing (Phase 5 only) | Provider test mode with webhook replay | upgrade, downgrade, failed payment, refund, chargeback | Before launch |
| Failure recovery | Playwright with network routes aborted | USGS down, data 404, slow 3G | Every PR |

**Definition of done:** the acceptance criteria are written in the issue, automated evidence exists (a test name or a CI run link), and an independent reviewer has signed off. Code being written does not make a feature done, and no test result is ever reported without a CI link.

## 3.5 Security and privacy roadmap

1. **Now:** vendor the scripts with recorded hashes (F01), self-host fonts (F27), validate URL parameters (F07).
2. **Phase 1:** CSP (F26), lint rule for `innerHTML` (F28), Dependabot for dev dependencies, branch protection on `main` (requires a passing CI run and a review).
3. **If analytics are approved:** cookieless, aggregate-only, privacy text updated *before* turning them on, no IP storage.
4. **If accounts are ever added:** the minimum data (email only), no student personal data (COPPA and FERPA in the US, GDPR-K in the EU), a DPA template for schools, a written data-retention policy.
5. **If billing is ever added:** a merchant-of-record provider, so no card data touches the site; webhook signature checks; a server-side entitlement store; audit logs.

## 3.6 Documentation plan

| Document | Status | Owner |
|---|---|---|
| `docs/audit/*` (this audit) | Done | Maintainer reviews |
| `docs/architecture.md`: modules, state (`S`, `D`), `need()` loader, render pipeline | Phase 1 | Maintainer |
| `docs/data-pipeline.md`: every source, command, licence and checksum | Phase 1 (with F18) | Maintainer |
| `docs/adr/0001-stay-static.md`, `0002-non-commercial.md`, `0003-no-runtime-ai.md` | Phase 1 | Maintainer |
| `methodology.html` (public) | Phase 2 | Maintainer, plus a geoscientist reviewer |
| `CONTRIBUTING.md`, issue templates, `CITATION.cff` | Phase 1 | Maintainer |
| Teacher guide and lesson plans | Phase 2 | Maintainer and partner teachers |
| `docs/known-limitations.md`: plate-model mix, 10 Myr interpolation, present-day coastlines in the past, fallback velocities | Phase 1 | Maintainer |
