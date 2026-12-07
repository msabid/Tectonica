#!/usr/bin/env python3
"""Refresh the fast-changing data files from their original sources.

Writes (in ../data/):
  quakes_month.json  USGS M4.5+ past 30 days (fallback copy when the live feed can't be reached)
  quakes_m5.json     USGS ANSS ComCat M5+ earthquakes since 2016-01-01
  erupting.json      Smithsonian GVP continuing eruptions
  volcanoes.json     Smithsonian GVP Holocene volcanoes

Standard library only, so it runs anywhere (including GitHub Actions) with no installs.
Output is deterministic: the same source data gives byte-identical files, so a
refresh pull request only shows real changes.

Usage:  python3 tools/fetch_live.py [--only quakes_month,quakes_m5,erupting,volcanoes]
"""
import argparse, csv, datetime as dt, io, json, os, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
UA = 'Tectonica-data-refresh (+https://github.com/msabid/tectonica)'

USGS_MONTH = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_month.geojson'
USGS_FDSN = 'https://earthquake.usgs.gov/fdsnws/event/1/query'
GVP_WFS = 'https://webservices.volcano.si.edu/geoserver/GVP-VOTW/ows'
M5_START = 2016  # first year of the big-earthquake record


def get(url, params=None, tries=4, timeout=300):
    if params:
        url += '?' + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read().decode('utf-8')
        except Exception as e:  # network hiccup: back off and retry
            if i == tries - 1:
                raise RuntimeError(f'{url}: {e}') from e
            time.sleep(5 * 2 ** i)


def write(name, obj):
    path = os.path.join(DATA, name)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, separators=(',', ':'), ensure_ascii=False)
    print(f'wrote data/{name}')


def quakes_month():
    j = json.loads(get(USGS_MONTH))
    q = [[round(f['geometry']['coordinates'][0], 2), round(f['geometry']['coordinates'][1], 2),
          round(f['geometry']['coordinates'][2] or 0), f['properties']['mag'], f['properties']['time'],
          f['properties']['place']] for f in j['features'] if f['properties']['mag'] is not None]
    write('quakes_month.json', {'generated': j['metadata']['generated'], 'q': q})
    return len(q)


def quakes_m5():
    # The FDSN service returns at most 20,000 events per request, so ask one year at a time.
    rows, last_ms = [], 0
    this_year = dt.datetime.now(dt.timezone.utc).year
    for y in range(M5_START, this_year + 1):
        text = get(USGS_FDSN, {'format': 'csv', 'starttime': f'{y}-01-01', 'endtime': f'{y + 1}-01-01',
                               'minmagnitude': 5, 'orderby': 'time-asc'})
        for r in csv.DictReader(io.StringIO(text)):
            if r['type'] != 'earthquake':
                continue
            rows.append([round(float(r['longitude']), 2), round(float(r['latitude']), 2),
                         round(float(r['depth'] or 0)), float(r['mag'])])
            t = dt.datetime.strptime(r['time'], '%Y-%m-%dT%H:%M:%S.%fZ').replace(tzinfo=dt.timezone.utc)
            last_ms = int(t.timestamp() * 1000)
            last_day = r['time'][:10]
    write('quakes_m5.json', {'from': f'{M5_START}-01-01', 'to': last_day, 'to_ms': last_ms, 'q': rows})
    return len(rows)


def wfs(layer):
    return json.loads(get(GVP_WFS, {'service': 'WFS', 'version': '2.0.0', 'request': 'GetFeature',
                                    'typeName': f'GVP-VOTW:{layer}', 'outputFormat': 'application/json'}))


def erupting():
    e = wfs('E3WebApp_Eruptions1960')
    E = sorted({(p['VolcanoName'], round(p['LongitudeDecimal'], 2), round(p['LatitudeDecimal'], 2), p['StartDate'])
                for p in (f['properties'] for f in e['features']) if p['ContinuingEruption'] == 'True'})
    # 'asof' = when the Smithsonian list was checked. Only rewrite it when the list itself changed,
    # unless the stored date is over 7 days old, so the site never shows an old "checked" date.
    old = load('erupting.json')
    now = dt.datetime.now(dt.timezone.utc).replace(microsecond=0)
    asof = now.isoformat().replace('+00:00', 'Z')
    if old and old.get('e') == [list(x) for x in E]:
        prev = parse_date(old.get('asof'))
        if prev and (now - prev).days < 7:
            asof = old['asof']
    write('erupting.json', {'asof': asof, 'e': [list(x) for x in E]})
    return len(E)


def volcanoes():
    d = wfs('Smithsonian_VOTW_Holocene_Volcanoes')
    v = [[p['Volcano_Name'], p['Country'], p['Primary_Volcano_Type'], p['Last_Eruption_Year'], p['Elevation'],
          round(p['Longitude'], 2), round(p['Latitude'], 2)] for p in (f['properties'] for f in d['features'])]
    write('volcanoes.json', v)
    return len(v)


def load(name):
    try:
        with open(os.path.join(DATA, name), encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def parse_date(s):
    if not s:
        return None
    s = s.replace('Z', '+00:00')
    d = dt.datetime.fromisoformat(s if 'T' in s else s + 'T00:00:00+00:00')
    return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)


JOBS = {'quakes_month': quakes_month, 'quakes_m5': quakes_m5, 'erupting': erupting, 'volcanoes': volcanoes}

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--only', default=','.join(JOBS), help='comma-separated subset of: ' + ', '.join(JOBS))
    a = ap.parse_args()
    failed = []
    for name in a.only.split(','):
        try:
            print(f'{name}: {JOBS[name]()} records')
        except Exception as e:  # keep going so one broken source doesn't block the others
            print(f'{name}: FAILED: {e}', file=sys.stderr)
            failed.append(name)
    sys.exit(1 if failed else 0)
