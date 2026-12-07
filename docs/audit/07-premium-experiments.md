# 7. Premium as an option, experiments, and the no-loss rules

Written 2026-12-07, cycle 2. This builds on `04-business-finance-market.md` (premium catalogue §4.3, payment providers §4.5, financial model §4.6, safeguards and launch gates) and does not repeat it.

**Current position (owner decision D1): non-commercial. Nothing in this document is built or switched on.** It describes how to test demand and add paid features later *without* rebuilding the product, and the rules that stop money being lost.

## 7.1 Why no entitlement system was built now

The site is static: there is no server, no accounts and no database. Any "premium" check written in the browser can be switched off by anyone with developer tools. So a client-side entitlement system would be security theatre. It would also add code that does nothing while the site stays free.

A paid feature therefore needs a small server-side component. The design below is ready to build once demand is proven and decision D1 changes. Until then, the cost of being "monetisation-ready" is **zero lines of code in the live site**.

## 7.2 Architecture for paid features, if ever needed

```
Browser (static site, unchanged)            Edge function (only when needed)         Payment provider
 - free features: as today                   - /entitlement?token=…  → {plan, features}  - hosted checkout
 - paid feature: asks the edge function ───► - verifies a signed token                  - webhooks ──► edge
   for a short-lived signed token            - meters usage, enforces caps              - no card data ever
                                               (KV store, hard monthly limit)              touches our code
```

- **Where paid features live:** only features with a genuine server-side value can be paid. Examples: generating a large classroom pack, private embed keys for a museum kiosk, bulk exports. Everything that exists today stays free (§4.4).
- **Entitlements as configuration, not code:** a single file `config/plans.json` maps plans to features and limits, for example `{"free": {"export_rows": 5000}, "classroom": {"export_rows": 100000, "kiosk": true}}`. Switching monetisation off means pointing every plan at `free`. Prices live only in the payment provider, so a price change needs no deploy.
- **Feature flags (design, not built):** non-paid interface experiments (§7.4) would use a plain `flags` object in `js/lib.js`, read from the URL (`?flag=tourV2`). They are for testing with consenting participants and are never used to hide paid features.
- **Payments:** hosted checkout from the provider chosen in §4.5 (Stripe, Paddle or Lemon Squeezy; a merchant of record such as Paddle or Lemon Squeezy handles sales tax and VAT for you). Card data never reaches our code. Webhooks update the edge store.
- **Kill switch:** one environment variable `PAID_FEATURES=off` makes the edge function answer `free` for everyone and stops metering, within seconds.
- **Cost cap:** the edge provider's hard spending limit (or its free tier with no card attached) plus a per-token rate limit. If usage is ten times higher than expected, requests are refused, not billed.

## 7.3 Validating demand before charging (no tracking needed)

The site promises no analytics (decision D2), so demand must be measured in ways that need consent or no personal data:

| Method | What it measures | Cost | Strength of evidence |
|---|---|---|---|
| Google Search Console queries (D2) | Whether people search for "tectonic plates lesson plan", "plate map for classroom" and similar | $0 | Weak: interest only |
| Optional "Tell us what you'd use" link to a short form | Which ideas in `06-product-opportunities.md` people want | $0 | Weak: stated interest |
| Interviews with 5–10 teachers using the free teacher pack (P07) | Real classroom problems; willingness to pay for each idea | $0 + time | Medium |
| Waitlist for a named classroom kit, with an email address given by choice | Commitment beyond clicking | $0 | Medium |
| Paid pilot: 3–5 schools or one museum on a written, time-limited agreement | Actual payment | Fees only | **Strong** |
| Renewal after the pilot | Retention | — | **Strongest** |

Rules: stated interest is never treated as revenue; nothing is priced until at least one paid pilot exists; no fake "buy" buttons that collect money for a product that doesn't exist (a pre-order is allowed only if delivery is certain and refunds are automatic).

**Go / no-go for any paid feature:** (1) the licence allows it (D1, Smithsonian); (2) at least 3 paying pilots, or 30 waitlist sign-ups with 10 interviews that name a price; (3) a costed contribution margin above zero after fees, refunds (assume 5%) and support time; (4) the kill switch and cost cap tested; (5) the owner approves in writing.

## 7.4 Experiments and A/B testing without tracking

A live A/B test needs to record what each visitor does. That breaks the no-analytics promise unless visitors opt in, so it is **not built**. Instead, comparisons use methods that need no tracking, and their results are labelled as simulated or expert-based, not as user research.

1. **Task benchmarks (automated, built):** `tools/bench.js` measures load, outside requests and CPU. Playwright tests can also time scripted tasks, for example "find Lima and open a cross-section through it" (steps and clicks needed). Two designs can be compared on these numbers in CI.
2. **Expert reviews:** two independent reviewers (people, or separate review agents) score each design against a written checklist (accessibility, clarity, error recovery). Disagreements are recorded.
3. **Moderated tests with consenting users:** 5 participants per design (teachers or students), think-aloud, success rate and time per task. This is enough to find most large usability problems, but not enough for statistics.
4. **Opt-in live experiment (only if the owner revisits D2):** visitors who tick "help improve Tectonica" get a random variant through a URL flag; a cookie-free endpoint counts only `variant, task completed yes/no`. Write the hypothesis, primary metric and stopping rule before starting. Sample size for a two-sided test at α = 0.05 and 80% power: *n per variant ≈ 16·p(1−p)/δ²* (Lehr's rule of thumb). For example, detecting a lift from 40% to 45% task completion needs about 1,500 participants per variant. At the expected traffic, that rules out live A/B tests for anything but large effects.

**First comparison to run (proposed for cycle 3):** first-visit tips (P09), design A (three tooltips) vs B (one dismissible card). Primary metric: share of scripted novice tasks completed without help, in moderated tests. Hypothesis: B is no worse than A and dismisses faster.

## 7.5 No-loss checklist, applied to the cycle-2 work

| Question | Cycle 2 answer |
|---|---|
| Is there a free alternative? | Everything used is free: self-hosted fonts (OFL), axe-core (MPL-2.0, development only), Node's built-in test runner |
| Can it run on existing infrastructure? | Yes: static files plus the existing GitHub Actions jobs |
| Can the cost be capped? | No new costs were introduced |
| Can it be switched off immediately? | Yes: each feature is static code, reverted with a single commit |
| What if nobody uses it? | No running cost; the code is covered by tests, so maintenance stays low |
| What if usage is 10 times higher than expected? | More static traffic only; the hosting limits are in `03-architecture-roadmap-quality.md` §3.2 |
| New recurring expenses? | **None.** Total running cost is still $0 a month (about $12 a year if a domain is bought) |

## 7.6 Cost by level (current)

| Level | Cost |
|---|---|
| Per visitor | $0 (static hosting within free limits). USGS and fonts cost nothing; fonts are now served by the site |
| Per feature | $0 running cost for every cycle-2 feature |
| Per data refresh | $0 (GitHub Actions minutes are free for public repositories; a private repository uses the 2,000 free minutes a month, each run takes about 1–2 minutes, about 240 runs a month) |
| Per agent | Development time only; no agents run in production |
| Monthly total | **$0** |

Note on the last point: at 8 runs a day the refresh job uses roughly 240–480 of the 2,000 free minutes a month while the repository is private. If the CI test job also runs on every pull request, keep an eye on the total; with the default $0 spending limit GitHub stops jobs at the limit instead of billing. Check this setting before raising it.
