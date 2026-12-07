# Changelog

## 1.2.0 (2026-12-07)

### New
- **Earth in the last 24 hours** (`today/`): a short written summary of the day's strongest earthquakes, whether the day was busier or quieter than usual, newly started eruptions and US volcano alerts. A saved copy is rebuilt with every data refresh and rewritten from the live feeds while open
- **Local time** on a tapped place, next to its weather
- Releases are now published automatically when the version changes

## 1.1.0 (2026-12-07)

### New
- **Pages for every tectonic plate** (52), generated from the data: size, speed, edges and neighbours, earthquakes, volcanoes and the largest cities on it, each opening the globe on that plate
- **Earthquakes today** and **Volcanoes erupting now** pages: a saved copy rebuilt with every data refresh, replaced by live USGS data while open
- **Learn** pages: what tectonic plates are, how fast they move, Pangaea (follow a city back in time), the Ring of Fire, subduction zones, seafloor age
- **Weather** on a tapped place: current conditions and the next 3 days (Open-Meteo)
- **Comes back where you left off**: view, position, zoom, layers and the selected place are restored on reload, kept only in your browser (no cookies); "Start fresh" in Layers clears it
- Search engines: sitemap with every page, structured data (breadcrumbs, articles, plate list), titles and descriptions per page

### Changed
- The data job also rebuilds the pages and sitemap; the validator fails if a page is out of date with the data
- Planning documents moved to a private repository

## 1.0.0 (2026-12-07)

First published version of Tectonica, live at https://msabid.github.io/Tectonica/

### What's in it
- Interactive 3D globe: Earth, Plates and Time machine (240 million years ago to today) views
- Live USGS earthquakes (re-checked every 5 minutes) and a "Happening now" panel: newest earthquakes, US volcano alert levels, recently started eruptions, links to official tsunami warning centres
- Volcanoes and current eruptions (Smithsonian), seafloor age, plate edges and motion, day and night
- Tap any place for its plate, speed, nearest plate edge, earthquakes and volcanoes nearby, with links to the national geological service
- Cross-sections through the Earth with earthquake depths; downloads as SVG and CSV
- Shareable links, search by place or coordinates, accessible mode, km or miles
- Layout that uses the space beside the globe on desktop and stacks on phones

### Trust and openness
- Methods page explaining every number; open data catalogue with sizes and hashes; data rebuildable from source
- No accounts, cookies, ads or analytics; all code and fonts served from the site
- 41 browser tests (including accessibility scans), 9 unit tests, 7 data-validator tests

Code: MIT. Data: each source's own licence (see DATA_LICENSES.md). The Smithsonian volcano data is for non-commercial use only.
