# Data pipeline

Every file in `data/` can now be rebuilt from its original public source by a script in `tools/`.
This page records where each file comes from, how it is refreshed, and **how closely a rebuild reproduces the committed file**. Those comparisons were measured on 2026-12-07; they were not assumed.

## How current is each layer?

| What the visitor sees | Source | How it stays current |
|---|---|---|
| Earthquakes layer (M4.5+, 30 days) | USGS live GeoJSON feed | Read **directly by the browser**, re-checked every **5 minutes** while the page is open. If USGS can't be reached, the saved `quakes_month.json` is shown and labelled as a saved copy. |
| "Big earthquakes nearby" and cross-sections (M5+ since 2016) | USGS ComCat (`quakes_m5.json`) plus the live feed | The saved record is refreshed every 3 hours by pull request; the browser also adds any newer M5+ events from the live feed, so counts run up to the latest event. |
| Erupting volcanoes | Smithsonian GVP (`erupting.json`) | The Smithsonian server can't be read from a browser (it sends no CORS header), so a scheduled job checks it every 3 hours. The site shows the list's date and stops highlighting eruptions if the saved list is over 21 days old. |
| Volcanoes | Smithsonian GVP (`volcanoes.json`) | Checked every 3 hours with the eruption list. |
| Everything else (plates, borders, cities, elevation, seafloor age, time machine) | Published scientific models and reference maps | These change on a scale of years. Rebuild with `tools/build_reference.py` when a source publishes a new version. |

### The refresh pull request
`.github/workflows/refresh-data.yml` runs every 3 hours. It fetches, regenerates `data/catalog.json`, runs `tools/validate.py --fresh` (structure, ranges, freshness, and a check that no file has suddenly lost records compared with `main`), then opens **one** pull request called "Data refresh", or updates the existing one. Nothing reaches the live site until the owner merges it.

**CI does not run on this pull request.** GitHub doesn't start workflows for pull requests opened with the built-in `GITHUB_TOKEN`, to prevent loops. The refresh job validates the data itself before opening the pull request, so that is the check to rely on. To also run the browser tests on a data pull request, start the CI workflow by hand (*Actions → CI → Run workflow*, branch `data-refresh`), or open the pull request with a personal access token stored as a repository secret. That token is a credential to manage, so it is not set up by default.

One-time setup by the owner: *Settings → Actions → General → Workflow permissions →* tick **"Allow GitHub Actions to create and approve pull requests"**. Scheduled workflows run only from the default branch, so this starts once this work is merged into `main`.

Cost: GitHub Actions is free and unlimited for public repositories. For a private repository on the free plan, 8 runs a day at about 1 minute each is roughly 240 of the 2,000 free minutes a month.

## Reproduction record

`python3 tools/build_reference.py --out tools/.cache/rebuild --compare`, run against the sources as published on 2026-12-07:

| File | Source | Result |
|---|---|---|
| `quakes_month.json`, `quakes_m5.json`, `erupting.json`, `volcanoes.json` | USGS, Smithsonian GVP (`fetch_live.py`) | **Identical** (the M5+ record: all 19,420 rows identical, plus quakes added since) |
| `countries-110m.json`, `countries-50m.json` | world-atlas 2.0.2 (Natural Earth) | **Identical** |
| `boundaries.json` | PB2002 steps (Bird 2003, via fraxen/tectonicplates) | **Identical** |
| `admin1_points.json` | Natural Earth 10m admin-1 label points | **Identical** |
| `marine.json` | Natural Earth **50m** marine polygons, mapshaper 25 km | **Identical** |
| `paleo/labels.json` | Present-day anchor points reconstructed by the GPlates Web Service | **Identical** |
| `age.json` | Müller et al. (2019) age grid v2.0, 0 Ma | Near-identical: 0.001% of cells differ |
| `plates.json` | PB2002 plates, mapshaper 58.2% | 52 of 54 plates identical; the original simplification setting wasn't recorded |
| `plategrid.json` | Built from `plates.json` | 28,555 of 28,560 cells identical |
| `admin1.json` | Natural Earth 10m admin-1 lines, mapshaper 5.25% | 44,055 of 44,086 arcs identical |
| `cities.json` | GeoNames cities15000 | All existing rows identical; GeoNames has added cities since, so the rebuild has a few more |
| `paleo/cities.json` | Cities reconstructed by the GPlates Web Service | Identical: all 15,218 existing cities, all 25 frames (0–240 Ma), to the stored 0.01° precision; the rebuild adds 2 new GeoNames cities |
| `paleo/coast.json` | 525 present-day coastline polygons (fixed input, see below) moved with GPlates | 98.4% agreement on which coastlines exist at each time; 94.6% of shapes within 0.02°, 97.6% within 1° |
| `paleo/b*.json` (25 files) | GPlates Web Service plate boundaries, mapshaper 27 km | Same features in the same order for all 25 times; the line simplification differs (the original setting wasn't recorded; vertices agree to within 0.02°) |
| `elev.json` | SRTM15+ v2.7 at 6 arc-minutes (GMT earth_relief, EarthByte mirror) | Close, not identical: median difference 25 m. The original used a different release of the same dataset. |
| `velocity.json` | GPlates Web Service, Müller et al. (2019), present day | Values agree to a median of 0.1 mm/yr. **The original left 692 cells empty for a reason that wasn't recorded; the rebuild fills them.** |
| `euler.json` | Fitted to `velocity.json` inside each plate | Follows from `velocity.json`. With the empty cells filled, 11 plates (not 14) lack a fit, and fits for some small plates change a lot. See "Open questions". |

### Known gaps, stated plainly
- **The present-day coastline set** for the time machine (525 polygons) was picked from the 2,460 Müller et al. (2019) coastlines with a filter and simplification that weren't recorded. The rebuild therefore treats frame 0 of `data/paleo/coast.json` as a fixed input and rebuilds every past frame from it. Choosing a new coastline set would need a new, documented selection.
- **Simplification settings** for `plates.json`, `admin1.json` and `paleo/b*.json` were re-derived by search; the results match closely but not byte for byte.
- **Elevation** comes from a newer release of SRTM15+ than the original.

### Open questions (scientific review needed)
- Plate speeds for small plates depend heavily on which grid cells are used (audit finding F04). The committed `euler.json` is kept until a reviewer decides between the original fits and the rebuilt ones, and the site should show the fit uncertainty either way.

## Rebuilding cities

`cities.json` and `paleo/cities.json` are always rebuilt together, because past positions are stored in the same order as the cities. `tools/validate.py` fails if their counts don't match.
