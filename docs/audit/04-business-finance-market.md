# 4. Societal Value, Market, Monetisation, Payments, Partnerships, Finance and Risk

> **Read this first.** The project's own licence notes (`DATA_LICENSES.md`) say the Smithsonian volcano data restricts the site to **non-commercial use**. The Smithsonian GVP terms confirm that commercial use needs prior written permission. Every commercial idea in this document is therefore **conditional** on that being resolved (finding F55). Until then, the only revenue that fits is grants, sponsorship that is not advertising, and donations, and each of those needs a legal check.
>
> Labels: **[Fact]** has a cited source · **[Estimate]** is a modelled number with its assumptions shown · **[Opinion]** is a strategic judgement.

## 4.1 Societal research and development platform

| Audience | What to build | Purpose and measure | Privacy and governance |
|---|---|---|---|
| Students and the public | Free globe (exists), translations (F57), "why here?" explanations (F24), links to official hazard agencies (F60), offline mode (F59) | Hazard and science literacy · visits, languages, offline installs | No accounts; nothing personal leaves the browser |
| Teachers | Teacher pack (F58), permalinks (F41), figure export (F12) | Classroom adoption · lesson downloads, teacher survey | Open licence (CC BY) for lesson text |
| Researchers | Methodology page (F40), DOI releases (F39), static data API with uncertainty (F15, F04), reproducible build (F18) | Reuse and citation · citations, dataset downloads | Each file keeps its source licence; GVP-derived files are flagged non-commercial |
| Developers | `/data/v1` with JSON Schema, an embeddable `<iframe>` widget, MIT code | Reuse · forks, embeds | Embeds carry the attribution |
| Institutions (museums, universities) | Kiosk mode (full screen, idle reset), custom presets | Exhibition use · deployments | Offline-capable, no tracking |

**Not recommended:** a "centralised knowledge base", a live "evidence engine" or "public benchmark system". **[Opinion]** These would duplicate USGS, EarthScope, GPlates and GVP, which are authoritative and publicly funded. Tectonica's distinct value is to **explain and connect** those sources for non-specialists, and to stay a trustworthy layer over them rather than compete with them.

## 4.2 Competitor and market intelligence

| Product | Type | What it does well | Gap Tectonica fills | Pricing |
|---|---|---|---|---|
| Ancient Earth Globe (Ian Webster, dinosaurpictures.org) | Direct (time machine) | 750 Myr range, GPlates-based, wide press coverage **[Fact]**: [ScienceAlert](https://www.sciencealert.com/this-interactive-map-can-show-you-where-your-hometown-was-750-million-years-ago), [IFLScience](https://www.iflscience.com/environment/interactive-tool-lets-you-find-out-where-your-house-would-have-been-on-pangaea/) | Live quakes, plate motion, cross-sections, accessibility | Free (pricing and ads not verified) |
| EarthScope (IRIS) Earthquake Browser and Seismic Monitor | Direct (quakes for teaching) | Filtering, 3D view of up to 5,000 events, lesson plans **[Fact]**: [iris.edu](https://www.iris.edu/hq/inclass/downloads/optional/1549) | Plates, past positions and explanations in one place | Free (publicly funded) |
| USGS Latest Earthquakes | Indirect (authoritative feed) | Authoritative, real time | Teaching context; Tectonica uses USGS data | Free |
| GPlates / GPlates Web Service (EarthByte) | Upstream, research | The model itself | GPlates is expert desktop software | Free, open source |
| MIT plate-tectonics visualisation | Classroom tool | 3D animations **[Fact]**: [MIT News](https://news.mit.edu/school/other?page=32) | Current status not verified | Not known |
| Google Earth, NASA Eyes | Indirect | Imagery, polish | No plate science | Free |

**Market gap [Opinion]:** no free tool found combines *live hazards + plate motion + cross-sections + deep time + accessibility* in one page that works on a phone. That combination, the careful licensing and the absence of tracking are the differentiators.

**Not researched (should be before Phase 5):** teacher willingness to pay, school procurement cycles, and textbook-publisher interactive-licensing prices. None of the pricing below has been validated.

## 4.3 Premium feature catalogue (conditional; hypotheses to test)

| Feature | Problem solved | Customer | Why pay | Build cost | Running cost | Price hypothesis | Margin |
|---|---|---|---|---|---|---|---|
| Classroom kit (class links, assignment presets, printable worksheets, answer keys) | Lesson prep time | Teachers | Saves 2–4 h per unit | 3–4 weeks | ~$0 (static), or a free-tier DB for class lists | $29/teacher/yr | ~90% after fees |
| School or district licence (kit + offline kiosk + invoicing) | Procurement needs invoices and a DPA | Schools | Paperwork compliance | +1 week | ~$0 | $199–$499/school/yr | ~90% |
| Museum kiosk and white-label embed | Exhibits need offline, branded, unattended | Museums, science centres | Cheaper than custom builds | 2 weeks plus custom work | ~$0 | $1,500–$5,000 one-off plus support | 70–80% (labour) |
| Licensed high-resolution exports and animations (video of continental drift) | Publishers need print-quality figures | Textbook and media publishers | Licensing is cheaper than commissioning | 1–2 weeks | ~$0 | $100–$500 per asset | High, but **source licences must permit it** |
| Research data bundle with uncertainty, support and versioning | Reproducible teaching datasets | University instructors | Convenience only; the data must stay free | | | **Do not charge**: keep free (§4.4) | n/a |

**Rule:** never degrade the free globe to push upgrades. Paid items are *time-saving bundles and services*, not the science.

## 4.4 What stays free, permanently
The whole globe and every layer; search; inspect; cross-sections; the time machine; accessibility mode; translations; the methodology; open data; lesson plans in their basic form.

## 4.5 Payment infrastructure design (Phase 5 only)

- **Provider [Fact, third-party sources]:** Stripe is about 2.9% + $0.30 per US card and is *not* a merchant of record, so you handle sales tax and VAT yourself. Paddle is about 5% + $0.50 and *is* a merchant of record. Stripe bought Lemon Squeezy in 2024 and offers its own merchant-of-record product, Stripe Managed Payments, reported as an extra 3.5% surcharge ([DEV comparison](https://dev.to/jettfu/stripe-vs-paddle-vs-lemon-squeezy-fee-comparison-2026-2c77), [alexcloudstar.com](https://alexcloudstar.com/md/blog/merchant-of-record-indie-saas-2026/)). *Check the vendors' own pricing pages before signing up.*
- **Recommendation [Opinion]:** a **merchant of record** (Paddle, or Stripe Managed Payments). For a solo maintainer selling to schools worldwide, the extra ~2% is cheaper than registering for and filing VAT and US sales tax yourself. Schools paying by invoice or purchase order go through the provider's invoicing, or manual invoices for amounts over $1,000.
- **Architecture:** checkout hosted by the provider → signed webhook → Cloudflare Worker verifies the signature → writes `{customer, plan, status, period_end}` to KV/D1 → issues a short-lived signed entitlement token. Paid assets are served only by the Worker after the token is checked. **No entitlement is checked in the browser alone, and no card data touches Tectonica.**
- **Flows to implement and test:** monthly and annual plans, a 30-day trial for schools, coupons (education discounts), upgrade and downgrade with proration (handled by the provider), failed-payment dunning (provider), refunds (14-day no-questions policy), chargebacks (provider as merchant of record), invoices and tax (provider), and a monthly revenue report export.

## 4.6 Financial model: capital preservation first

### Cost inventory (monthly unless noted)

| Item | Now | Phase 5 (commercial) |
|---|---|---|
| Hosting | $0 (GitHub Pages) | $0–$20 (Cloudflare Pages free plan or Workers paid at $5) |
| Domain | ~$1 ($12/yr) | ~$1 |
| Database | $0 | $0 (free tier) to $25 |
| AI APIs | **$0 (by policy)** | $0 |
| Monitoring and CI | $0 (Actions, public repo) | $0 |
| Payments | n/a | about 5% + $0.50 per transaction (merchant of record) |
| Legal (licence permission, terms, DPA template) | $0 | $500–$2,000 one-off **[Estimate]** |
| Support | maintainer time | ~2 h/week |
| Marketing | $0 (teacher communities, SEO) | capped at 20% of the previous month's revenue |
| Contingency | | 3 months of running costs held in reserve |

**Development** is currently the maintainer's own unpaid time. Valued at a notional $50/h × 10 h/week ≈ **$2,170/month opportunity cost [Estimate]**. That is not cash, but any decision to *hire* has to be weighed against it.

### Revenue formulas
- Paying teachers `T = MAU × teacher_share × conversion`
- Monthly revenue `Rev = T × 29/12 + Schools × 299/12 + Museum_projects × 3000/12`
- Net revenue `Net = Rev × (1 − 0.05) − 0.50 × transactions`
- Gross margin `GM = (Net − variable_costs) / Rev`
- Break-even when `Net ≥ fixed_cash_costs` (cash basis), or `Net ≥ fixed_cash + time_value` (true economic break-even)
- `LTV = ARPU_month × GM / monthly_churn`; `CAC` ≈ $0 for organic channels and only rises if paid marketing is approved

### Three scenarios (month 12 after a commercial launch; **all assumptions unvalidated**)

| Assumption | Conservative | Base | Optimistic |
|---|---|---|---|
| Monthly active users | 3,000 | 20,000 | 100,000 |
| Teacher share of users | 5% | 8% | 10% |
| Teacher conversion to paid | 1% | 2% | 3% |
| Paying teachers | 1.5 | 32 | 300 |
| Paying schools | 0 | 3 | 15 |
| Museum projects per year | 0 | 1 | 3 |
| Gross revenue / month | $4 | $77 + $75 + $250 = **$402** | $725 + $374 + $750 = **$1,849** |
| Payment fees (5% + $0.50 × transactions) | $0.24 | $21.60 | $105.69 |
| Cash costs / month | $21 (domain + Workers, 0 DB) | $46 (+ DB) | $46 |
| Legal set-up (amortised over 12 months) | $83 | $125 | $167 |
| **Net cash / month** | **−$101** | **+$210** | **+$1,530** |
| Months to recover legal set-up at month-12 run rate | Never | 4.5 | 1.2 |
| Cash break-even allowing for a slow ramp [Estimate] | Not reached | About month 6–9 after launch | About month 2–4 |
| Covers the maintainer's time value ($2,170)? | No | No | No |
| Monthly churn (assumed) | 5% | 3% | 2% |
| LTV per teacher ($2.42 × 0.9 / churn) | $44 | $73 | $109 |

Formulas checked by script: every customer pays annually, so transactions per month = (teachers + schools + museums) / 12. Legal set-up is $1,000, $1,500 and $2,000 respectively, spread over 12 months.

**Conclusion [Opinion]:** even in the optimistic case, Tectonica is a *sustainable public-interest project*, not a business that pays a salary. Commercialisation makes sense only as cost recovery and project funding. **Grants are likely worth more than subscriptions**: a single education-outreach grant of $5,000–$25,000 [Estimate] exceeds years of base-case subscription revenue. That is why the recommended path is to stay non-commercial and seek grants first.

### Worst-case financial exposure
- **If the recommended plan is followed (stay static, no paid infrastructure):** about **$12/year** plus time. A traffic spike on GitHub Pages costs $0; the worst outcome is a polite email from GitHub (§F53).
- **If Phase 5 launches:** the maximum is legal fees (≤ $2,000) plus Cloudflare Workers ($5/month, with a hard usage cap) plus the database ($25/month). **That is capped at about $2,400 in year one**, with spending alerts and no long-term contracts.
- **The uncontrolled risk to avoid:** pay-per-use AI or map tile APIs on a page that can go viral. Policy: no metered third-party API without a hard cap.

### Mandatory safeguards (adopted as policy)
1. No paid infrastructure without a written trigger (§3.2).
2. AI APIs are banned at runtime until an ADR says otherwise.
3. Every metered service has a hard monthly cap **and** an alert at 50% and 80% of it.
4. Marketing spend ≤ 20% of the previous month's net revenue; $0 until revenue exists.
5. No hiring, contracts or commitments without the owner's written approval.
6. Before any feature launches: an operating-cost note, an expected-value note, the maximum exposure, and a rollback switch.
7. Feature-level cost tracking (Workers analytics) reviewed every quarter.

### Launch gates (every paid feature)
Operating cost known ✔ · revenue or strategic reason documented ✔ · price tested with ≥ 10 real prospects or a paid pilot ✔ · downside bounded ✔ · monitoring and a kill switch exist ✔ · **licence checked for every dataset involved ✔**

## 4.7 Partnership strategy (all potential; **no agreements exist**)

| Category | Example organisations | They contribute | They get | Notes |
|---|---|---|---|---|
| Data providers | Smithsonian GVP | Permission or a commercial licence for volcano data | Wider reach, attribution | **Highest-value first conversation:** unblocks F55 |
| Research models | EarthByte / GPlates (Univ. Sydney) | Methodology review, paleo data | A public-facing showcase, citations | Data is CC BY; the relationship is about review and co-credit |
| Education networks | EarthScope education, NSTA, ESEU / EGU education, national geological surveys | Distribution to teachers, lesson review | A free accessible tool | No money; this is distribution |
| Universities | Geoscience departments | Translations, student projects, review | Outreach metrics for grants | Possible co-applicants on grants |
| Museums and science centres | Natural history museums | Paid kiosk pilots | Exhibit software | First paid pilot candidates, once licence-clean |
| Infrastructure | Cloudflare (Project Galileo is for at-risk organisations, so likely not applicable), GitHub | Free hosting tiers | n/a | Use the standard free tiers |
| Publishers | Textbook publishers | Asset licensing revenue | Interactive figures | Needs a commercial licence for every source |

**Roadmap:** Q1 (data provider and research model conversations; one or two teacher communities) → Q2 (two universities: translations and a grant co-application) → Q3 (one museum pilot, if licence-clean).

## 4.8 Risk register

| # | Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|---|
| R1 | Stale hazard data shown as current (F16) | High | High | Label the date now; automate refresh; hide stale pulses | Maintainer |
| R2 | Licence breach if monetised with GVP data (F55) | Medium (if rushed) | High | Decision gate; permission or replacement first | Owner |
| R3 | Boot failure on CDN-blocked networks (F01) | Medium | High | Vendor the libraries | Maintainer |
| R4 | Single maintainer leaves; data rots | Medium | High | Reproducible build (F18), docs, automated refresh | Owner |
| R5 | Viral traffic exceeds the GitHub Pages limit (F53) | Low–Medium | Medium | Domain plus a ready Cloudflare move | Maintainer |
| R6 | Scientific error damages credibility (F04) | Medium | High | Show uncertainty, methodology page, expert review | Maintainer and reviewer |
| R7 | GDPR complaint (Google Fonts) (F27) | Low | Medium | Self-host fonts | Maintainer |
| R8 | Supply-chain compromise (F01, F26) | Low | High | Vendored libraries with hashes, CSP | Maintainer |
| R9 | Scope creep into a SaaS the project can't support | High (this brief invites it) | High | Triggers (§3.2), launch gates, ADRs | Owner |
| R10 | Uncontrolled spend on metered APIs | Low (under this policy) | High | Ban plus hard caps | Owner |
| R11 | Children's data obligations, if accounts are added | Low | High | No student accounts; teacher-only email | Owner |
