#!/usr/bin/env python3
"""Rebuild the reference data (everything that does not change week to week) from its original sources.

The fast-changing files (earthquakes, eruptions, volcanoes) are built by tools/fetch_live.py instead.

Usage
  python3 tools/build_reference.py                       # rebuild everything into data/
  python3 tools/build_reference.py --out tools/.cache/rebuild --compare
                                                         # rebuild into a scratch folder and compare with data/
  python3 tools/build_reference.py --only plates,plategrid,euler

Needs: Python 3.10+, `pip install -r tools/requirements.txt`, and `npm install` (for mapshaper).
Downloads are cached in tools/.cache/ (git-ignored). The GPlates Web Service is called politely
(4 parallel requests, 400 points each); a full time-machine rebuild makes about 2,500 requests.

How closely each step reproduces the committed files is recorded in docs/data-pipeline.md.
"""
import argparse, base64, collections, concurrent.futures as cf, csv, io, json, os, shutil, subprocess, sys, tarfile, time
import urllib.parse, urllib.request, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'tools', '.cache')
UA = 'Tectonica-data-build (+https://github.com/msabid/tectonica)'
GWS = 'https://gws.gplates.org'
MODEL = 'MULLER2019'
FRAMES = list(range(0, 241, 10))
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
FX = 'https://raw.githubusercontent.com/fraxen/tectonicplates/master/GeoJSON/'
SOURCES = {  # file in tools/.cache -> URL
    'world-atlas-2.0.2.tgz': 'https://registry.npmjs.org/world-atlas/-/world-atlas-2.0.2.tgz',
    'PB2002_plates.json': FX + 'PB2002_plates.json',
    'PB2002_steps.json': FX + 'PB2002_steps.json',
    'cities15000.zip': 'https://download.geonames.org/export/dump/cities15000.zip',
    'countryInfo.txt': 'https://download.geonames.org/export/dump/countryInfo.txt',
    'admin1CodesASCII.txt': 'https://download.geonames.org/export/dump/admin1CodesASCII.txt',
    'ne_10m_admin_1_label_points.geojson': NE + 'ne_10m_admin_1_label_points.geojson',
    'ne_10m_admin_1_states_provinces_lines.geojson': NE + 'ne_10m_admin_1_states_provinces_lines.geojson',
    'ne_50m_geography_marine_polys.geojson': NE + 'ne_50m_geography_marine_polys.geojson',
    'earth_relief_06m.grd': 'https://earthbyte.org/webdav/gmt_mirror/gmtdata/earth_relief_06m.grd',
    'agegrid0.nc': 'https://www.earthbyte.org/webdav/ftp/Data_Collections/Muller_etal_2019_Tectonics/'
                   'Muller_etal_2019_Agegrids/Muller_etal_2019_Tectonics_v2.0_netCDF/Muller_etal_2019_Tectonics_v2.0_AgeGrid-0.nc',
}
OUT = os.path.join(ROOT, 'data')  # replaced by --out


# ---------- helpers ----------
def http(url, data=None, tries=4, timeout=300):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:
            if i == tries - 1:
                raise RuntimeError(f'{url[:120]}: {e}') from e
            time.sleep(5 * 2 ** i)


def src(name):
    """Path of a cached source file, downloading it first if needed."""
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, name)
    if not os.path.exists(p):
        print(f'  downloading {name}')
        tmp = p + '.part'
        with open(tmp, 'wb') as f:
            f.write(http(SOURCES[name], timeout=900))
        os.replace(tmp, p)
    return p


def out(*parts):
    p = os.path.join(OUT, *parts)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    return p


def dump(obj, *parts, **kw):
    with open(out(*parts), 'w', encoding='utf-8') as f:
        json.dump(obj, f, separators=(',', ':'), ensure_ascii=False, **kw)


def b64(a):
    import numpy as np
    return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()


def mapshaper(*args):
    exe = os.path.join(ROOT, 'node_modules', '.bin', 'mapshaper')
    if not os.path.exists(exe):
        sys.exit('mapshaper not found: run `npm install` in the repository folder first')
    r = subprocess.run([exe, *args], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError('mapshaper failed: ' + r.stderr)


def gws_points(points, t, pids=None):
    """Reconstruct [lon, lat] points to time t (Ma) with the Müller et al. (2019) model.
    Returns [lon, lat] or None where the land did not exist yet. Optional pids force a plate ID per point."""
    def one(s):
        chunk = points[s:s + 400]
        q = {'lons': ','.join(f'{p[0]:g}' for p in chunk), 'lats': ','.join(f'{p[1]:g}' for p in chunk),
             'time': t, 'model': MODEL}
        if pids:
            q['pids'] = ','.join(str(x) for x in pids[s:s + 400])
        r = json.loads(http(f'{GWS}/reconstruct/reconstruct_points/', data=urllib.parse.urlencode(q).encode()))
        return s, r['coordinates']
    res = [None] * len(points)
    with cf.ThreadPoolExecutor(4) as ex:
        for s, coords in ex.map(one, range(0, len(points), 400)):
            res[s:s + len(coords)] = [None if c[0] == 999.99 else c for c in coords]
    return res


def gws_plate_ids(points):
    def one(s):
        chunk = points[s:s + 400]
        q = {'lons': ','.join(f'{p[0]:g}' for p in chunk), 'lats': ','.join(f'{p[1]:g}' for p in chunk), 'model': MODEL}
        r = json.loads(http(f'{GWS}/reconstruct/assign_points_plate_ids', data=urllib.parse.urlencode(q).encode()))
        return s, r if isinstance(r, list) else r['pids']
    res = [None] * len(points)
    with cf.ThreadPoolExecutor(4) as ex:
        for s, ids in ex.map(one, range(0, len(points), 400)):
            res[s:s + len(ids)] = ids
    return res


def i16(v):  # 0.01-degree fixed point; 32767 = "did not exist"
    return 32767 if v is None else int(round(v * 100))


# ---------- steps ----------
def countries():
    with tarfile.open(src('world-atlas-2.0.2.tgz')) as t:
        for s in ('110', '50'):
            with open(out(f'countries-{s}m.json'), 'wb') as f:
                f.write(t.extractfile(f'package/countries-{s}m.json').read())


def plates():
    mapshaper('-i', src('PB2002_plates.json'), '-simplify', '58.2%', 'keep-shapes', '-filter-fields', 'Code,PlateName',
              '-o', 'format=geojson', 'precision=0.01', out('plates.json'))


def boundaries():
    import numpy as np  # np.mean rounds the last decimal exactly as the original build did
    s = json.load(open(src('PB2002_steps.json')))['features']
    lines, cur = [], None
    for f in s:  # merge consecutive steps of the same class, boundary and orogen flag
        p = f['properties']; c = f['geometry']['coordinates']; key = (p['STEPCLASS'], p['PLATEBOUND'], p['OROGEN'])
        if cur and cur['k'] == key and abs(cur['pts'][-1][0] - c[0][0]) < 1e-3 and abs(cur['pts'][-1][1] - c[0][1]) < 1e-3:
            cur['pts'].append(c[-1]); cur['v'].append(p['VELOCITYLE'])
        else:
            cur = {'k': key, 'pts': [c[0], c[-1]], 'v': [p['VELOCITYLE']]}; lines.append(cur)
    dump([[l['k'][0], l['k'][1], round(float(np.mean(l['v'])), 1), [[round(x, 2), round(y, 2)] for x, y in l['pts']],
           1 if l['k'][2] == 'TRUE' else 0] for l in lines], 'boundaries.json')


def plategrid():
    from shapely.geometry import shape, Point
    from shapely.prepared import prep
    P = sorted(((f['properties']['Code'], shape(f['geometry'])) for f in json.load(open(out('plates.json')))['features']),
               key=lambda x: x[1].area)  # smallest first, as plateAt() in index.html
    PP = [(c, prep(g)) for c, g in P]
    lon0, lat0, st, nx, ny = -179.25, -88.5, 1.5, 240, 119
    cells = []
    for i in range(ny):
        for j in range(nx):
            pt = Point(lon0 + j * st, lat0 + i * st)
            c = next((c for c, pg in PP if pg.contains(pt)), None) or min(P, key=lambda x: x[1].distance(pt))[0]
            cells.append(c)
    codes = sorted(set(cells))
    dump({'lon0': lon0, 'lat0': lat0, 'step': st, 'nx': nx, 'ny': ny, 'codes': codes,
          'g': ''.join(chr(48 + codes.index(c)) for c in cells)}, 'plategrid.json')


def velocity():
    """Present-day plate velocities (mm/yr, east and north) from the GPlates Web Service, sampled on a 2-degree grid."""
    d = json.loads(http(f'{GWS}/velocity/plate_polygons?time=0&model={MODEL}&velocity_type=east_north'))['coordinates']
    m = {(round(x[0]), round(x[1])): (x[2], x[3], x[4]) for x in d}
    lon0, lat0, st, nx, ny = -179, -88, 2, 180, 89
    v = []
    for i in range(ny):
        for j in range(nx):
            r = m.get((lon0 + j * st, lat0 + i * st))
            v.append([round(r[0], 1), round(r[1], 1)] if r and r[2] else None)
    dump({'lon0': lon0, 'lat0': lat0, 'step': st, 'nx': nx, 'ny': ny, 'v': v}, 'velocity.json')


def euler():
    """Least-squares rotation (Euler) vector per PB2002 plate, fitted to the velocity grid inside it.
    Stored as [wx, wy, wz, samples, rms_mm_per_yr]; null when fewer than 4 grid points fall inside the plate."""
    import numpy as np
    from shapely.geometry import shape, Point
    from shapely.prepared import prep
    V = json.load(open(out('velocity.json')))
    pts, vel = [], []
    for i in range(V['ny']):
        for j in range(V['nx']):
            x = V['v'][i * V['nx'] + j]
            if x:
                pts.append((V['lon0'] + j * V['step'], V['lat0'] + i * V['step'])); vel.append(x)
    pts, vel = np.array(pts), np.array(vel)
    l, f = np.radians(pts[:, 0]), np.radians(pts[:, 1])
    r = np.stack([np.cos(f) * np.cos(l), np.cos(f) * np.sin(l), np.sin(f)], -1)
    east = np.stack([-np.sin(l), np.cos(l), np.zeros_like(l)], -1)
    north = np.stack([-np.sin(f) * np.cos(l), -np.sin(f) * np.sin(l), np.cos(f)], -1)
    vc = vel[:, 0:1] * east + vel[:, 1:2] * north
    E = {}
    for ft in json.load(open(out('plates.json')))['features']:
        code = ft['properties']['Code']; pg = prep(shape(ft['geometry']))
        idx = [k for k, (x, y) in enumerate(pts) if pg.contains(Point(x, y))]
        if len(idx) < 4:
            E[code] = None; continue
        M = np.vstack([np.array([[0, r[k][2], -r[k][1]], [-r[k][2], 0, r[k][0]], [r[k][1], -r[k][0], 0]]) for k in idx])
        b = np.concatenate([vc[k] for k in idx])
        w = np.linalg.lstsq(M, b, rcond=None)[0]
        E[code] = [round(float(x), 4) for x in w] + [len(idx), round(float(np.sqrt(np.mean((M @ w - b) ** 2))), 1)]
    dump(E, 'euler.json')


def cities_list():
    cn, a1 = {}, {}
    for line in open(src('countryInfo.txt'), encoding='utf8'):
        if not line.startswith('#'):
            p = line.rstrip('\n').split('\t'); cn[p[0]] = p[4]
    for line in open(src('admin1CodesASCII.txt'), encoding='utf8'):
        p = line.rstrip('\n').split('\t'); a1[p[0]] = p[1]
    rows = []
    with zipfile.ZipFile(src('cities15000.zip')) as z:
        for line in io.TextIOWrapper(z.open('cities15000.txt'), encoding='utf8'):
            p = line.rstrip('\n').split('\t'); pop = int(p[14] or 0); cap = 1 if p[7] == 'PPLC' else 0
            if pop < 40000 and not cap:
                continue  # about 40,000+ people, plus every national capital
            rank = 0 if pop >= 1e7 else 1 if pop >= 3e6 else 2 if pop >= 1e6 else 3 if pop >= 5e5 else 4 if pop >= 2.5e5 else 5 if pop >= 1e5 else 6
            if cap:
                rank = max(0, rank - 2)
            rows.append([p[1], cn.get(p[8], p[8]), round(float(p[5]), 3), round(float(p[4]), 3), pop, rank, cap,
                         a1.get(p[8] + '.' + p[10], ''), p[2]])
    rows.sort(key=lambda c: (c[5], -c[4]))
    return rows


def cities():
    """cities.json and paleo/cities.json are built together: the past positions are stored in the same order."""
    rows = cities_list()
    dump(rows, 'cities.json')
    import numpy as np
    pts = [[c[2], c[3]] for c in rows]
    frames = {}
    for t in FRAMES:
        r = pts if t == 0 else gws_points(pts, t)
        frames[str(t)] = b64(np.array([i16(v) for p in r for v in (p if p else (None, None))], dtype='<i2'))
        print(f'    cities at {t} Ma')
    dump({'n': len(rows), 'frames': frames}, 'paleo', 'cities.json')


def admin1_points():
    d = json.load(open(src('ne_10m_admin_1_label_points.geojson')))
    dump([[f['properties']['name'], f['properties']['admin'], round(f['geometry']['coordinates'][0], 2),
           round(f['geometry']['coordinates'][1], 2)] for f in d['features'] if f['properties'].get('name')], 'admin1_points.json')


def admin1():
    mapshaper('-i', src('ne_10m_admin_1_states_provinces_lines.geojson'), 'name=adm1l', '-simplify', '5.25%', 'keep-shapes',
              '-filter-fields', '-o', 'format=topojson', 'quantization=40000', out('admin1.json'))


def marine():
    mapshaper('-i', src('ne_50m_geography_marine_polys.geojson'), '-simplify', 'interval=25km', 'keep-shapes',
              '-filter-fields', 'name,featurecla', '-o', 'format=geojson', 'precision=0.01', out('marine.json'))


def grid(name, path, typ):
    import h5py, numpy as np
    with h5py.File(path, 'r') as h:
        z = h['z']; a = z[:].astype(float)
        if 'scale_factor' in z.attrs:  # packed integers (GMT grids)
            a = a * float(np.ravel(z.attrs['scale_factor'])[0]) + float(np.ravel(z.attrs.get('add_offset', [0]))[0])
        fill = z.attrs.get('_FillValue')
        if fill is not None and typ == 'elev':
            a[z[:] == np.ravel(fill)[0]] = np.nan
    s = a[::3, ::3]  # 0.1 degree source grid -> 0.3 degree
    arr = np.nan_to_num(s).astype('<i2') if typ == 'elev' else np.where(np.isnan(s), 255, np.clip(np.round(s), 0, 254)).astype(np.uint8)
    dump({'w': arr.shape[1], 'h': arr.shape[0], 'x0': -180, 'y0': -90, 'step': 0.3, 'b64': b64(arr)}, name)


def elev():
    grid('elev.json', src('earth_relief_06m.grd'), 'elev')


def age():
    grid('age.json', src('agegrid0.nc'), 'age')


def paleo_boundaries():
    for t in FRAMES:
        raw = os.path.join(CACHE, f'gws_boundaries_{t}.json')
        if not os.path.exists(raw):
            with open(raw, 'wb') as f:
                f.write(http(f'{GWS}/topology/plate_boundaries/?time={t}&model={MODEL}'))
        mapshaper('-i', raw, '-simplify', 'interval=27km', '-filter-fields', 'type', '-o', 'format=geojson',
                  'precision=0.01', out('paleo', f'b{t}.json'))
    print('    plate edges for 25 times')


def paleo_coast():
    """Present-day coastline polygons moved back in time.

    The 525 simplified present-day polygons are read from the committed data/paleo/coast.json (frame 0).
    They were originally derived from the Müller et al. (2019) coastlines (GPlates Web Service, 0 Ma), but the
    filter and simplification used to pick them were not recorded, so frame 0 is kept as the fixed input.
    Each polygon moves rigidly with the plate most of its vertices sit on, and it is left out of a frame when
    most of its vertices did not exist yet at that time."""
    import numpy as np
    base_file = os.path.join(ROOT, 'data', 'paleo', 'coast.json')
    c = json.load(open(base_file))
    lens = {i: r for i, r in c['base']}
    a = np.frombuffer(base64.b64decode(c['frames']['0']['xy']), dtype='<i2')
    polys, o = {}, 0
    for i in c['frames']['0']['ids']:
        n = sum(lens[i]); polys[i] = [[int(a[o + 2 * k]) / 100, int(a[o + 2 * k + 1]) / 100] for k in range(n)]; o += 2 * n
    ids = list(polys)
    flat = [p for i in ids for p in polys[i]]
    owner = [i for i in ids for _ in polys[i]]
    pid_of = {}
    for i, pid in zip(owner, gws_plate_ids(flat)):
        pid_of.setdefault(i, collections.Counter())[pid] += 1
    pid_of = {i: cnt.most_common(1)[0][0] for i, cnt in pid_of.items()}
    frames = {}
    for t in FRAMES:
        if t == 0:
            keep, pos = ids, flat
        else:
            free = gws_points(flat, t)  # without forced plate IDs: None where the crust did not exist yet
            missing = collections.Counter(i for i, p in zip(owner, free) if p is None)
            keep = [i for i in ids if missing[i] <= len(polys[i]) / 2]
            sel = [p for i in keep for p in polys[i]]
            pos = gws_points(sel, t, pids=[pid_of[i] for i in keep for _ in polys[i]])
        frames[str(t)] = {'ids': keep, 'xy': b64(np.array([i16(v) for p in pos for v in (p if p else (None, None))], dtype='<i2'))}
        print(f'    coastlines at {t} Ma: {len(keep)} of {len(ids)}')
    dump({'base': c['base'], 'frames': frames}, 'paleo', 'coast.json')


def paleo_labels():
    """Continent labels: fixed present-day anchor points (frame 0 of data/paleo/labels.json) moved back in time."""
    lb = json.load(open(os.path.join(ROOT, 'data', 'paleo', 'labels.json')))
    anchors = lb['frames']['0']
    frames = {}
    for t in FRAMES:
        r = anchors if t == 0 else gws_points(anchors, t)
        frames[str(t)] = [[round(p[0], 2), round(p[1], 2)] if p else None for p in r]
    dump({'names': lb['names'], 'frames': frames}, 'paleo', 'labels.json')


STEPS = {'countries': countries, 'plates': plates, 'boundaries': boundaries, 'plategrid': plategrid,
         'velocity': velocity, 'euler': euler, 'cities': cities, 'admin1_points': admin1_points, 'admin1': admin1,
         'marine': marine, 'elev': elev, 'age': age, 'paleo_boundaries': paleo_boundaries,
         'paleo_coast': paleo_coast, 'paleo_labels': paleo_labels}


# ---------- comparison with the committed files ----------
def compare(since):
    import numpy as np
    files = sorted({os.path.relpath(os.path.join(dp, f), OUT) for dp, _, fs in os.walk(OUT) for f in fs
                    if f.endswith('.json') and os.path.getmtime(os.path.join(dp, f)) >= since})
    print('\nComparison with data/:')
    for rel in files:
        new_p, old_p = os.path.join(OUT, rel), os.path.join(ROOT, 'data', rel)
        if not os.path.exists(old_p):
            print(f'  {rel}: new file'); continue
        if open(new_p, 'rb').read() == open(old_p, 'rb').read():
            print(f'  {rel}: identical'); continue
        a, b = json.load(open(new_p)), json.load(open(old_p))
        if a == b:
            print(f'  {rel}: same content (formatting differs)'); continue
        note = 'differs'
        if isinstance(a, dict) and 'b64' in a:
            dt = '<i2' if rel.startswith('elev') else np.uint8
            x, y = (np.frombuffer(base64.b64decode(d['b64']), dtype=dt).astype(int) for d in (a, b))
            note = f'differs: median {np.median(np.abs(x - y)):.0f}, {100 * np.mean(x != y):.3f}% of cells differ'
        elif isinstance(a, list):
            note = f'differs: {len(a)} rows vs {len(b)}; {sum(1 for x, y in zip(a, b) if x == y)} identical in place'
        elif isinstance(a, dict) and 'features' in a:
            note = f'differs: {len(a["features"])} features vs {len(b["features"])}; {sum(1 for x, y in zip(a["features"], b["features"]) if x == y)} identical'
        print(f'  {rel}: {note}')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--only', default=','.join(STEPS), help='comma-separated steps: ' + ', '.join(STEPS))
    ap.add_argument('--out', default=None, help='write here instead of data/ (for checking a rebuild)')
    ap.add_argument('--compare', action='store_true', help='compare the output with the committed data/ files')
    a = ap.parse_args()
    if a.out:
        OUT = os.path.abspath(a.out)
        os.makedirs(OUT, exist_ok=True)
        for dep in ('plates.json', 'velocity.json'):  # later steps read these; seed from data/ when not rebuilt
            if not os.path.exists(os.path.join(OUT, dep)):
                shutil.copy(os.path.join(ROOT, 'data', dep), os.path.join(OUT, dep))
    names = a.only.split(',')
    start = time.time() - 1
    for n in names:
        t0 = time.time(); print(f'{n} ...'); STEPS[n](); print(f'  done in {time.time() - t0:.0f}s')
    if a.compare:
        compare(start)
