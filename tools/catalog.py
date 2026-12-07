#!/usr/bin/env python3
"""Write data/catalog.json: a machine-readable index of every open data file the site serves.

For each file: what it is, where it comes from, its licence and citation, its size and SHA-256 hash,
and (for files that change) when its contents were last updated. Researchers and other sites can
use the catalogue as a static, versioned "API": fetch the catalogue, then the files it lists.

    python3 tools/catalog.py          # rewrite data/catalog.json
    python3 tools/catalog.py --check  # exit 1 if data/catalog.json is out of date (used by validate.py)
"""
import datetime as dt, glob, hashlib, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
SITE = 'https://msabid.github.io/Tectonica/'

SRC = {
    'usgs': {'source': 'U.S. Geological Survey, ANSS Comprehensive Earthquake Catalog (ComCat) and real-time feeds', 'url': 'https://earthquake.usgs.gov/', 'licence': 'Public domain (U.S. Government work)'},
    'gvp': {'source': 'Smithsonian Institution, Global Volcanism Program, Volcanoes of the World', 'url': 'https://volcano.si.edu/', 'licence': 'Smithsonian Terms of Use: non-commercial educational use', 'doi': '10.5479/si.GVP.VOTW5-2026.5.4'},
    'bird': {'source': 'Bird (2003) PB2002 plate model, GIS conversion by Hugo Ahlenius', 'url': 'https://github.com/fraxen/tectonicplates', 'licence': 'ODC-By 1.0', 'doi': '10.1029/2001GC000252'},
    'muller': {'source': 'Müller et al. (2019) plate model, EarthByte Group, via the GPlates Web Service', 'url': 'https://www.earthbyte.org', 'licence': 'CC BY 3.0', 'doi': '10.1029/2018TC005462'},
    'srtm': {'source': 'SRTM15+ (Tozer et al., 2019), via the GPlates data repository', 'url': 'https://doi.org/10.1029/2019EA000658', 'licence': 'CC BY 4.0', 'doi': '10.1029/2019EA000658'},
    'geonames': {'source': 'GeoNames cities15000', 'url': 'https://www.geonames.org', 'licence': 'CC BY 4.0'},
    'ne': {'source': 'Natural Earth (country shapes packaged by world-atlas, ISC)', 'url': 'https://www.naturalearthdata.com', 'licence': 'Public domain'},
}

# path -> (title, description and format, source keys)
FILES = {
    'quakes_month.json': ('Recent earthquakes', 'Magnitude 4.5+ in the past 30 days. {generated: ms since epoch, q: [[lon, lat, depth_km, mag, time_ms, place]]}', ['usgs']),
    'quakes_m5.json': ('Earthquake record since 2016', 'Magnitude 5+ since 2016-01-01. {from, to, to_ms, q: [[lon, lat, depth_km, mag]]}', ['usgs']),
    'erupting.json': ('Continuing eruptions', 'Volcanoes on the Smithsonian list of continuing eruptions. {asof: date, e: [[name, lon, lat, start yyyymmdd]]}', ['gvp']),
    'volcanoes.json': ('Holocene volcanoes', 'Volcanoes active in the last ~12,000 years. [[name, country, type, last eruption year (negative = BCE), elevation_m, lon, lat]]', ['gvp']),
    'plates.json': ('Plate shapes', 'GeoJSON FeatureCollection of PB2002 plates (properties Code, PlateName), simplified.', ['bird']),
    'boundaries.json': ('Plate boundaries', '[[class, plate pair, relative speed mm/yr, [[lon, lat], ...], inside orogen 0/1]]; classes as in PB2002 (SUB, OSR, OTF, CCB, CRB, CTF, OCB).', ['bird']),
    'plategrid.json': ('Plate lookup grid', 'Plate code at each grid point: {lon0, lat0, step, nx, ny, codes, g (one character per cell)}.', ['bird']),
    'velocity.json': ('Plate velocity grid', 'Velocity relative to the mantle on a 2 degree grid: {lon0, lat0, step, nx, ny, v: [[east, north] mm/yr or null]}.', ['muller']),
    'euler.json': ('Plate rotation fits', 'Per PB2002 plate: [wx, wy, wz, samples, rms_mm_per_yr] least-squares fit to velocity.json; null where fewer than 4 samples.', ['muller', 'bird']),
    'cities.json': ('Cities', 'Places of about 40,000+ people and national capitals: [[name, country, lon, lat, population, rank, capital 0/1, admin1, ascii name]].', ['geonames']),
    'admin1.json': ('Province and state borders', 'TopoJSON, object adm1l (lines).', ['ne']),
    'admin1_points.json': ('Province and state names', '[[name, country, lon, lat]] for search.', ['ne']),
    'countries-110m.json': ('Countries (coarse)', 'TopoJSON world-atlas 110m.', ['ne']),
    'countries-50m.json': ('Countries', 'TopoJSON world-atlas 50m.', ['ne']),
    'marine.json': ('Sea and ocean names', 'GeoJSON polygons of marine areas.', ['ne']),
    'elev.json': ('Elevation and sea depth', 'Grid at 0.3 degrees: {w, h, x0, y0, step, b64: little-endian int16 metres}.', ['srtm']),
    'age.json': ('Seafloor age', 'Grid: {w, h, x0, y0, step, b64: uint8 million years, 255 = no data}.', ['muller']),
    'paleo/coast.json': ('Past coastlines', "Today's coastlines moved to past positions every 10 Myr, 0-240 Ma. Base rings plus per-frame int16 0.01 degree coordinates (base64).", ['muller']),
    'paleo/cities.json': ('Past city positions', 'Same order as cities.json. {n, frames: {Ma: base64 int16 pairs of 0.01 degrees, 32767 = did not exist}}.', ['muller', 'geonames']),
    'paleo/labels.json': ('Past continent labels', '{names, frames: {Ma: [[lon, lat] or null]}}.', ['muller']),
}
for t in range(0, 241, 10):
    FILES[f'paleo/b{t}.json'] = (f'Plate edges {t} million years ago', 'GeoJSON FeatureCollection of plate boundaries (property type: SubductionZone, MidOceanRidge, Transform, ...).', ['muller'])


def updated(name, obj):
    """When the contents were last updated, for files that change; None for reference files."""
    if name == 'quakes_month.json':
        return dt.datetime.fromtimestamp(obj['generated'] / 1000, dt.timezone.utc).isoformat().replace('+00:00', 'Z')
    if name == 'quakes_m5.json':
        return dt.datetime.fromtimestamp(obj['to_ms'] / 1000, dt.timezone.utc).isoformat().replace('+00:00', 'Z') if obj.get('to_ms') else obj['to']
    if name == 'erupting.json':
        return obj['asof']
    return None


def build():
    files = []
    for name in sorted(FILES):
        p = os.path.join(DATA, name)
        raw = open(p, 'rb').read()
        title, desc, srcs = FILES[name]
        entry = {'path': 'data/' + name, 'url': SITE + 'data/' + name, 'title': title, 'description': desc,
                 'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest(),
                 'sources': [SRC[s] for s in srcs]}
        u = updated(name, json.loads(raw))
        if u:
            entry['updated'] = u
        files.append(entry)
    return {'name': 'Tectonica open data', 'description': 'Data files behind the Tectonica globe. Each file keeps the licence of its source; cite the sources listed. Formats are described per file; see also docs/open-data.md.',
            'site': SITE, 'how_to_cite': 'Cite the original sources listed for each file, and Tectonica (see CITATION.cff) if you used its processing.',
            'files': files}


def main():
    cat = build()
    listed = {f['path'][5:] for f in cat['files']}
    present = {os.path.relpath(p, DATA).replace(os.sep, '/') for p in glob.glob(os.path.join(DATA, '**', '*.json'), recursive=True)} - {'catalog.json'}
    missing = sorted(present - listed)
    if missing:
        print('Not described in tools/catalog.py:', ', '.join(missing)); sys.exit(1)
    text = json.dumps(cat, indent=1, ensure_ascii=False) + '\n'
    out = os.path.join(DATA, 'catalog.json')
    if '--check' in sys.argv:
        if not os.path.exists(out) or open(out, encoding='utf-8').read() != text:
            print('data/catalog.json is out of date: run python3 tools/catalog.py'); sys.exit(1)
        return
    open(out, 'w', encoding='utf-8').write(text)
    print(f'wrote data/catalog.json ({len(cat["files"])} files)')


if __name__ == '__main__':
    main()
