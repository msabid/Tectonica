# Tectonica

**Interactive tectonic plates map, live earthquakes and a time machine back to Pangaea.**

Tectonica is a free, non-commercial educational website: a 3D globe you can spin, search and slice open.

- **Earth view**: countries, provinces and 15,000 cities, with day and night.
- **Plates view**: all 52 plates of the PB2002 model, boundary types, and how fast each spot moves.
- **Layers**: live earthquakes (USGS), volcanoes and current eruptions (Smithsonian), seafloor age.
- **What's under me?**: tap anywhere for its plate, speed, nearest plate edge, nearby quakes and volcanoes.
- **Cross-sections**: cut the Earth open along a line and see sinking plates traced by earthquakes.
- **Time machine**: watch the continents move from Pangaea (240 million years ago) to today, and follow your city.
- **Share and export**: links that reopen a place, a moment in the time machine or a cross-section; download cross-sections as SVG or CSV and earthquakes as CSV, with sources recorded in the file.
- **Honest numbers**: plate speeds carry a confidence label, every card links to the official agency for that country, and the [methodology page](methodology.html) explains how each number is made.
- **Accessible mode**, a text description of the globe for screen readers, km or miles, works on any phone.
- **Private**: no cookies, analytics or ads; everything except the live USGS feed is served by the site itself.

## How current is the data?
- **Earthquakes** come live from the USGS, re-checked every 5 minutes while the page is open.
- **Eruptions, volcanoes and the big-earthquake record** are refreshed every 3 hours by a scheduled job that validates them and publishes only if every check passes. The site shows each list's date and stops calling eruptions current if its list is more than 21 days old.
- **Plates, maps and the time machine** come from published scientific models and can be rebuilt from source.

Details: [`docs/data-pipeline.md`](docs/data-pipeline.md). All data files are listed, with licences and hashes, in [`data/catalog.json`](data/catalog.json); see [`docs/open-data.md`](docs/open-data.md).

## Run locally
Any static web server works, for example `python3 -m http.server`, then open `http://localhost:8000`. The site has no build step.

## Develop and test
```sh
npm install                       # test tools only (Playwright, axe-core, mapshaper)
npx playwright install chromium   # once
npm test                          # browser tests, unit tests, data validator tests
npm run bench                     # load time, outside requests and CPU, in headless Chromium
python3 tools/validate.py         # check every data file
python3 tools/stamp.py            # after editing js/ or vendor/: refresh the ?v= fingerprints so browsers load the new files
node tools/build_pages.js         # rebuild the plate, earthquake, volcano and learn pages and sitemap.xml from data/
python3 tools/fetch_live.py       # refresh earthquakes and eruptions
python3 tools/catalog.py          # update data/catalog.json after changing data
```

Code layout: `index.html` (page and styles), `js/lib.js` (pure helpers, unit-tested), `js/app.js` (globe and interface), `js/boot.js` (start-up error message), `vendor/` (D3, TopoJSON and fonts, pinned by SHA-256).

## Cite
See [`CITATION.cff`](CITATION.cff), or GitHub's "Cite this repository" button. Releases are archived with a DOI once Zenodo is connected. Changes per version: [`CHANGELOG.md`](CHANGELOG.md). Please also cite the data sources you rely on.

## Licences
- Code: MIT — see `LICENSE`.
- Data: third-party, each under its own licence — see `DATA_LICENSES.md`. The volcano data is for **non-commercial use only**, so this project stays non-commercial.
