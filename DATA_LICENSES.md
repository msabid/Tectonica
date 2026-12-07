# Third-party data and licences

Everything in `data/` comes from the sources below. It is **not** covered by the MIT licence in `LICENSE`. Reuse each part only under its own terms.

| Files | Source | Licence | Changes made |
|---|---|---|---|
| `plates.json`, `boundaries.json`, `plategrid.json` | Bird, P. (2003), *An updated digital model of plate boundaries*, G-cubed 4(3), 1027, doi:10.1029/2001GC000252. GIS conversion by Hugo Ahlenius, https://github.com/fraxen/tectonicplates | ODC-By 1.0 — https://opendatacommons.org/licenses/by/1-0/ | Simplified; segments merged by type; rasterised plate grid |
| `velocity.json`, `euler.json`, `paleo/*`, `age.json` | Müller, R. D., et al. (2019), *Tectonics* 38, doi:10.1029/2018TC005462. EarthByte Group, via the GPlates Web Service (https://gwsdoc.gplates.org) and EarthByte repository | CC BY 3.0 — https://creativecommons.org/licenses/by/3.0/ | Reconstructed at 10 Myr steps; simplified; resampled; per-plate rotation fits |
| `elev.json` | SRTM15+ — Tozer, B., et al. (2019), *Earth and Space Science* 6, doi:10.1029/2019EA000658 (via GPlates data repository) | CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/ | Resampled to 0.3° |
| `quakes_month.json`, `quakes_m5.json` | U.S. Geological Survey, ANSS Comprehensive Earthquake Catalog and real-time feeds | Public domain (credit requested) | Fields reduced |
| `volcanoes.json`, `erupting.json` | Global Volcanism Program, Smithsonian Institution, *Volcanoes of the World* (v. 5.4.0), doi:10.5479/si.GVP.VOTW5-2026.5.4 | Smithsonian Terms of Use — personal, educational and other **non-commercial** use only | Fields reduced |
| `cities.json`, `paleo/cities.json` | GeoNames, https://www.geonames.org | CC BY 4.0 | Filtered to ~40,000+ people and capitals; past positions computed with the Müller et al. (2019) model |
| `countries-*.json`, `admin1*.json`, `marine.json` | Natural Earth, https://www.naturalearthdata.com (countries packaged by world-atlas, ISC) | Public domain | Simplified |

## Libraries and fonts
- D3.js and TopoJSON — ISC License. Copies are served from `vendor/` (see `vendor/README.md`).
- Archivo and Inter fonts — SIL Open Font License 1.1, served from this site (`vendor/fonts/`, from @fontsource/archivo and @fontsource/inter 5.3.1; licence texts included).

## Important
- Because the Smithsonian volcano data is licensed for **non-commercial use only**, this project must stay non-commercial (no ads, no paid features, no selling) unless that data is removed or permission is obtained.
- Borders are for illustration only and imply no position on disputed territories.
- All data is provided "as is", without warranty.
