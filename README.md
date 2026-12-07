# Tectonica

**Interactive tectonic plates map, live earthquakes and a time machine back to Pangaea.**

Tectonica is a free, non-commercial educational website: a 3D globe you can spin, search and slice open.

- **Earth view**: countries, provinces and 15,000 cities, with day and night.
- **Plates view**: all 52 plates of the PB2002 model, boundary types, and how fast each spot moves.
- **Layers**: live earthquakes (USGS), volcanoes and current eruptions (Smithsonian), seafloor age.
- **What's under me?**: tap anywhere for its plate, speed, nearest plate edge, nearby quakes and volcanoes.
- **Cross-sections**: cut the Earth open along a line and see sinking plates traced by earthquakes.
- **Time machine**: watch the continents move from Pangaea (240 million years ago) to today, and follow your city.
- **Accessible mode**, km or miles, works on any phone.

## How current is the data?
- **Earthquakes** come live from the USGS, re-checked every 5 minutes while the page is open.
- **Eruptions, volcanoes and the big-earthquake record** are refreshed every 3 hours by a scheduled job that opens a "Data refresh" pull request for review. The site shows each list's date and stops calling eruptions current if its list is more than 21 days old.
- **Plates, maps and the time machine** come from published scientific models and can be rebuilt from source.

Details: [`docs/data-pipeline.md`](docs/data-pipeline.md).

## Run locally
Any static web server works, for example `python3 -m http.server`, then open `http://localhost:8000`. The site has no build step.

## Develop and test
```sh
npm install                       # test tools only (Playwright, mapshaper)
npx playwright install chromium   # once
npm test                          # browser tests + data validator tests
python3 tools/validate.py         # check every data file
python3 tools/fetch_live.py       # refresh earthquakes and eruptions
```

## Cite
See [`CITATION.cff`](CITATION.cff), or GitHub's "Cite this repository" button. Releases are archived with a DOI once Zenodo is connected (see [`docs/decisions.md`](docs/decisions.md)). Please also cite the data sources you rely on.

## Licences
- Code: MIT — see `LICENSE`.
- Data: third-party, each under its own licence — see `DATA_LICENSES.md`. The volcano data is for **non-commercial use only**, so this project stays non-commercial.
