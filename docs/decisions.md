# Decision record

Short records of decisions and why they were made, so later contributors don't have to guess.

## D1 · Stay non-commercial (owner, 2026-12-07)
**Decision:** Tectonica stays free and non-commercial: no ads, paid features or sales.
**Why:** The Smithsonian volcano data may only be used non-commercially without written permission, and there is no evidence of demand yet.
**Revisit when:** commercial use becomes a real plan. First step then: ask the Smithsonian Global Volcanism Program for permission, or replace the volcano data (see audit finding F55).

## D2 · Keep the "no analytics" promise; measure demand without tracking visitors (decided for the owner, 2026-12-07)
**Decision:** Add no analytics script, not even a cookie-free one. Measure interest with tools that never touch a visitor's browser:
1. **Google Search Console** (free): search impressions, clicks and the queries people use to find the site. It needs only a one-time ownership check (a meta tag or an uploaded file), which sends nothing about visitors.
2. **Zenodo** view and download counts once releases have a DOI, plus GitHub stars, forks and issues.
3. Teacher feedback through GitHub issues.

**Why:**
- The site is non-commercial (D1), so the main reason for detailed counts, testing whether people would pay, doesn't apply yet.
- "No cookies, ads or tracking" is a real differentiator with schools and parents. It is written into the page and the FAQ, and the trust is worth more than the extra precision.
- Search Console answers the questions that matter now (is it found, for what, is it growing) at no cost and with no change to the privacy promise.

**Revisit when:** commercialisation (D1) becomes active. Then consider GoatCounter or Cloudflare Web Analytics (cookie-free, aggregate only), and update the privacy text **before** turning anything on.

## D3 · Domain: free options first (owner asked for options; 2026-12-07)
Don't pay for a domain while the site earns nothing. Options, cheapest first:

| Option | Cost | Address | Notes |
|---|---|---|---|
| Keep GitHub Pages address | $0 | `msabid.github.io/Tectonica` | Works today, once the site is published (see D4). |
| Cloudflare Pages subdomain | $0 | `tectonica.pages.dev` | Free plan: unlimited bandwidth, 500 builds/month, no 100 GB soft limit. Removes the GitHub Pages bandwidth risk (finding F53). |
| JS.ORG subdomain | $0 | `tectonica.js.org` | Free for JavaScript project sites through a pull request to js-org/js.org. Rules: substantive JavaScript-ecosystem content, no personal pages. Tectonica is a JavaScript web app, but approval is the maintainers' call. One mirror reported new requests paused until mid-September 2026; check the official repository first. |
| GitHub Student Developer Pack | $0 for a year | e.g. `tectonica.me` | Only if the owner is an eligible student. |
| Own domain at cost (Cloudflare Registrar) | about $10–11 a year | `tectonica.org` or similar, if available | Cloudflare sells at registry cost with no markup. Third-party trackers in 2026 list .com at about $10.11–10.46 and .org at about $10–11 a year; check the official page before buying. |

**Recommendation:** use `tectonica.pages.dev` (free, and it also fixes D4 and the bandwidth limit) and add a CNAME later if the site grows. Buy a domain only if a grant, sponsor or real traffic justifies about $11 a year. That is the only cost on this list, and it is a small, fixed and cancellable one.

## D4 · The repository is private, so the site isn't published and can't get a DOI yet (found 2026-12-07)
Facts checked:
- The repository `msabid/Tectonica` is **private**, and GitHub Pages is **not enabled**, so `msabid.github.io/Tectonica` (in the page's metadata and the sitemap) does not serve the site yet.
- On GitHub's free plan, Pages is included for **public** repositories. Private-repository Pages needs a paid plan.
- Zenodo's GitHub integration (automatic DOIs) works only with **public** repositories.

Options for the owner:
1. **Make the repository public** (recommended for an open educational project). Then Pages is free, Actions minutes are unlimited, and Zenodo can mint a DOI for each release. Code is MIT, and the data licences already allow public redistribution with attribution.
2. **Keep it private and use Cloudflare Pages** (free, can deploy from a private repository) for the website. For a DOI, upload a release ZIP to Zenodo by hand.

### Getting the DOI (after option 1)
1. Sign in to zenodo.org with GitHub, open *Account → GitHub*, and switch on `msabid/Tectonica`.
2. On GitHub, create a release (for example tag `v2.1.0`). Zenodo archives it and mints a DOI within minutes, using `.zenodo.json` for the title, authors, licence notes and related papers.
3. Add the DOI badge and the DOI to `CITATION.cff` (`doi:` field) and the site footer.

`CITATION.cff` (checked against the official CFF 1.2.0 schema) already makes GitHub show "Cite this repository".
