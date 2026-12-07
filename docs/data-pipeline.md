# Data pipeline

Every file in `data/` can now be rebuilt from its original public source by a script in `tools/`.
This page records where each file comes from, how it is refreshed, and **how closely a rebuild reproduces the committed file**. Those comparisons were measured on 2026-12-07; they were not assumed.

## How current is each layer?

| What the visitor sees | Source | How it stays current |
|---|---|---|
| Earthquakes layer (M4.5+, 30 days) | USGS live GeoJSON feed | Read **directly by the browser**, re-checked every **5 minutes** while the page is open. If USGS can't be reached, the saved `quakes_month.json` is shown and labelled as a saved copy. |
| "Big earthquakes nearby" and cross-sections (M5+ since 2016) | USGS ComCat (`quakes_m5.json`) plus the live feed | The saved record is refreshed every 3 hours; the browser also adds any newer M5+ events from the live feed, so counts run up to the latest event. |
| Erupting volcanoes | Smithsonian GVP (`erupting.json`) | The Smithsonian server can't be read from a browser (it sends no CORS header), so a scheduled job checks it every 3 hours. The site shows the list's date and stops highlighting eruptions if the saved list is over 21 days old. |
| Volcanoes | Smithsonian GVP (`volcanoes.json`) | Checked every 3 hours with the eruption list. |
| Everything else (plates, borders, cities, elevation, seafloor age, time machine) | Published scientific models and reference maps | These change on a scale of years. Rebuild with `tools/build_reference.py` when a source publishes a new version. |

### The refresh job
`.github/workflows/refresh-data.yml` runs every 3 hours. It fetches, rebuilds the reading pages and sitemap, regenerates `data/catalog.json`, and runs `tools/validate.py --fresh --against HEAD` (structure, ranges, freshness, and a check that no file has suddenly lost records compared with `main`). Only if every check passes does it commit straight to `main` and ask GitHub Pages to rebuild. If anything fails, nothing is published, the run shows as failed in the Actions tab, and the site keeps the last good copy until the next run. (Until 7 Dec 2026 it opened a pull request for the owner to merge instead; the owner chose automatic publishing so the saved pages stay current.)

The browser tests are not re-run on these commits (pushes made with the built-in token don't start other workflows); the data checks above are the gate, and the page code itself doesn't change.

To pause automatic publishing: *Actions → Refresh data → ⋯ → Disable workflow*.

### Known gaps, stated plainly
- **The present-day coastline set** for the time machine (525 polygons) was picked from the 2,460 Müller et al. (2019) coastlines with a filter and simplification that weren't recorded. The rebuild therefore treats frame 0 of `data/paleo/coast.json` as a fixed input and rebuilds every past frame from it. Choosing a new coastline set would need a new, documented selection.
- **Simplification settings** for `plates.json`, `admin1.json` and `paleo/b*.json` were re-derived by search; the results match closely but not byte for byte.
- **Elevation** comes from a newer release of SRTM15+ than the original.

### Open questions (scientific review needed)
- Plate speeds for small plates depend heavily on which grid cells are used (audit finding F04). The committed `euler.json` is kept until a reviewer decides between the original fits and the rebuilt ones, and the site should show the fit uncertainty either way.

## Rebuilding cities

`cities.json` and `paleo/cities.json` are always rebuilt together, because past positions are stored in the same order as the cities. `tools/validate.py` fails if their counts don't match.
