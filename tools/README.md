# Data build scripts

One-off Python scripts used to download and prepare the files in `../data/` from the original sources (USGS, Smithsonian GVP, GPlates Web Service, EarthByte, GeoNames, Natural Earth, PB2002).
They were run once in a scratch workspace, so input paths point to a local download folder; adjust them before re-running.
Requires: numpy, scipy, h5py, tifffile, imagecodecs, shapely, requests, and the `mapshaper` CLI.
