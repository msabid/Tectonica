#!/usr/bin/env python3
"""Check every data file before it can ship. Exit code 1 on any failure.

  python3 tools/validate.py            structure, ranges, cross-file links, vendor hashes
  python3 tools/validate.py --fresh    also fail if live data is older than its limit
                                       (used by the scheduled refresh job)
  --against REF                        also compare record counts with a git revision
                                       (default HEAD; 'none' to skip) to catch a broken source
"""
import argparse, base64, datetime as dt, glob, hashlib, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = lambda *p: os.path.join(ROOT, 'data', *p)
errors, notes = [], []
VENDOR = {'vendor/d3-7.8.5.min.js': 'd6b03aefc9f6c44c7bc78713679c78c295028fa914319119e5cc4b4954855b1c',
          'vendor/topojson-3.0.2.min.js': 'b47a003c6a0d761211dbc60797d0d62f37917ddc228241fb38205732b1d78683'}
FRAMES = list(range(0, 241, 10))


def fail(msg): errors.append(msg)
def check(cond, msg):
    if not cond: fail(msg)
    return cond
def load(*p):
    with open(D(*p), encoding='utf-8') as f: return json.load(f)
def lonlat_ok(lon, lat): return -180.0001 <= lon <= 180.0001 and -90.0001 <= lat <= 90.0001
def now(): return dt.datetime.now(dt.timezone.utc)
def parse(s):
    s = s.replace('Z', '+00:00'); d = dt.datetime.fromisoformat(s if 'T' in s else s + 'T00:00:00+00:00')
    return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)


def previous(name, ref):
    if ref == 'none': return None
    try:
        out = subprocess.run(['git', 'show', f'{ref}:data/{name}'], cwd=ROOT, capture_output=True, check=True)
        return json.loads(out.stdout)
    except Exception:
        return None


def all_json():
    for p in sorted(glob.glob(D('**', '*.json'), recursive=True)):
        try:
            with open(p, encoding='utf-8') as f: json.load(f)
        except Exception as e:
            fail(f'{os.path.relpath(p, ROOT)} does not parse: {e}')


def live(fresh, ref):
    qm = load('quakes_month.json')
    check(isinstance(qm.get('generated'), int), 'quakes_month: generated must be a time in ms')
    check(len(qm['q']) >= 50, f'quakes_month: only {len(qm["q"])} quakes (expected 50+ M4.5 in 30 days)')
    for r in qm['q']:
        if not (len(r) == 6 and lonlat_ok(r[0], r[1]) and 4.0 <= r[3] <= 10 and -10 <= r[2] <= 800):
            fail(f'quakes_month: bad row {r}'); break
    m5 = load('quakes_m5.json')
    check(m5.get('from') == '2016-01-01', 'quakes_m5: from must be 2016-01-01')
    check(isinstance(m5.get('to_ms'), int), 'quakes_m5: to_ms missing')
    for r in m5['q']:
        if not (len(r) == 4 and lonlat_ok(r[0], r[1]) and 5 <= r[3] <= 10 and -10 <= r[2] <= 800):
            fail(f'quakes_m5: bad row {r}'); break
    er = load('erupting.json')
    check('asof' in er and len(er['e']) >= 5, 'erupting: needs asof and at least 5 eruptions')
    for r in er['e']:
        if not (len(r) == 4 and isinstance(r[0], str) and lonlat_ok(r[1], r[2])):
            fail(f'erupting: bad row {r}'); break
    vo = load('volcanoes.json')
    check(1000 <= len(vo) <= 2000, f'volcanoes: {len(vo)} rows, expected 1000-2000')
    for r in vo:
        if not (len(r) == 7 and isinstance(r[0], str) and lonlat_ok(r[5], r[6])):
            fail(f'volcanoes: bad row {r}'); break
    # Compare with the last committed copy: a source that suddenly returns far less is broken, not news.
    for name, n, key, minfrac in [('quakes_m5.json', len(m5['q']), 'q', 0.99), ('volcanoes.json', len(vo), None, 0.95),
                                  ('erupting.json', len(er['e']), 'e', 0.5), ('quakes_month.json', len(qm['q']), 'q', 0.5)]:
        old = previous(name, ref)
        if old is not None:
            o = len(old[key]) if key else len(old)
            check(n >= o * minfrac, f'{name}: {n} records vs {o} in {ref} (dropped more than {round((1 - minfrac) * 100)}%)')
    if fresh:
        age = lambda d: (now() - d).total_seconds() / 86400
        a = age(dt.datetime.fromtimestamp(qm['generated'] / 1000, dt.timezone.utc))
        check(a <= 2, f'quakes_month is {a:.1f} days old (limit 2)')
        a = age(dt.datetime.fromtimestamp(m5['to_ms'] / 1000, dt.timezone.utc))
        check(a <= 7, f'quakes_m5 ends {a:.1f} days ago (limit 7)')
        a = age(parse(er['asof']))
        check(a <= 8, f'erupting list checked {a:.1f} days ago (limit 8)')
    notes.append(f'live: {len(qm["q"])} recent quakes, {len(m5["q"])} M5+, {len(er["e"])} erupting, {len(vo)} volcanoes')


def reference():
    cities = load('cities.json')
    check(len(cities) > 10000 and all(len(c) == 9 and lonlat_ok(c[2], c[3]) for c in cities), 'cities: bad structure')
    pc = load('paleo', 'cities.json')
    check(pc['n'] == len(cities), f'paleo/cities.json has {pc["n"]} cities but cities.json has {len(cities)}: they must be rebuilt together')
    for t in FRAMES:
        check(str(t) in pc['frames'], f'paleo/cities.json: frame {t} missing')
        if str(t) in pc['frames']:
            check(len(base64.b64decode(pc['frames'][str(t)])) == 4 * pc['n'], f'paleo/cities.json: frame {t} wrong length')
        check(os.path.exists(D('paleo', f'b{t}.json')), f'paleo/b{t}.json missing')
    co = load('paleo', 'coast.json')
    lens = {i: sum(r) for i, r in co['base']}
    for t in FRAMES:
        fr = co['frames'].get(str(t))
        if check(fr is not None, f'paleo/coast.json: frame {t} missing'):
            check(len(base64.b64decode(fr['xy'])) == 4 * sum(lens[i] for i in fr['ids']), f'paleo/coast.json: frame {t} length mismatch')
    check(len(co['frames']['0']['ids']) == len(co['base']), 'paleo/coast.json: every base polygon must exist today')
    lb = load('paleo', 'labels.json')
    check(all(str(t) in lb['frames'] and len(lb['frames'][str(t)]) == len(lb['names']) for t in FRAMES), 'paleo/labels.json: frames incomplete')
    plates = load('plates.json'); eu = load('euler.json'); pg = load('plategrid.json')
    codes = {f['properties']['Code'] for f in plates['features']}
    check(set(eu) == codes, 'euler.json plate codes differ from plates.json')
    check(set(pg['codes']) <= codes, 'plategrid.json uses plate codes not in plates.json')
    check(len(pg['g']) == pg['nx'] * pg['ny'], 'plategrid.json: grid size mismatch')
    v = load('velocity.json'); check(len(v['v']) == v['nx'] * v['ny'], 'velocity.json: grid size mismatch')
    for name, typ in [('elev.json', 2), ('age.json', 1)]:
        g = load(name); check(len(base64.b64decode(g['b64'])) == g['w'] * g['h'] * typ, f'{name}: grid size mismatch')
    for b in load('boundaries.json'):
        if not (len(b) == 5 and b[0] in {'SUB', 'OCB', 'CCB', 'OSR', 'CRB', 'OTF', 'CTF'}):
            fail(f'boundaries.json: bad row {b[:3]}'); break


def site():
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    for path in sorted(set(re.findall(r"""['"`]((?:data|vendor)/[\w./-]+\.(?:json|js|webp|png))""", html))):
        check(os.path.exists(os.path.join(ROOT, path)), f'index.html refers to missing file {path}')
    for path, sha in VENDOR.items():
        p = os.path.join(ROOT, path)
        if check(os.path.exists(p), f'{path} missing'):
            check(hashlib.sha256(open(p, 'rb').read()).hexdigest() == sha, f'{path} does not match its recorded SHA-256')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--fresh', action='store_true'); ap.add_argument('--against', default='HEAD')
    a = ap.parse_args()
    for step in (all_json, lambda: live(a.fresh, a.against), reference, site):
        try:
            step()
        except Exception as e:
            fail(f'{getattr(step, "__name__", "check")}: crashed: {e!r}')
    for n in notes: print(n)
    for e in errors: print('FAIL', e)
    print('OK' if not errors else f'{len(errors)} problem(s)')
    sys.exit(1 if errors else 0)
