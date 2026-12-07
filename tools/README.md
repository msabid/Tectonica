# Data tools

| Script | What it does | Needs |
|---|---|---|
| `fetch_live.py` | Refreshes earthquakes (USGS), current eruptions and volcanoes (Smithsonian GVP). Run every 3 hours by `.github/workflows/refresh-data.yml`. | Python 3 only |
| `validate.py` | Checks every data file (structure, ranges, cross-file links, freshness, sudden drops, vendored library hashes). Run in CI and before every data pull request. | Python 3 only |
| `build_reference.py` | Rebuilds the slow-changing reference data (plates, borders, cities, elevation, seafloor age, the time machine) from the original sources. | `pip install -r tools/requirements.txt`, `npm install` |

```sh
python3 tools/fetch_live.py                 # refresh live data into data/
python3 tools/validate.py --fresh           # check it
python3 tools/build_reference.py --out tools/.cache/rebuild --compare   # rebuild reference data and compare with data/
```

Downloads are cached in `tools/.cache/` (git-ignored). How closely each file is reproduced, and why some differ, is in `docs/data-pipeline.md`.
