// Unit and property tests for js/lib.js. Run: node --test tests/unit
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../../js/lib.js');

// Small deterministic random generator, so a failing case can be reproduced from its seed.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const SEED = Number(process.env.SEED || 20261207);

test('parseLink: empty and plain links', () => {
  const p = L.parseLink('');
  assert.deepEqual([p.view, p.place, p.z, p.t, p.cut, p.layers, p.bad], [null, null, null, null, null, null, []]);
  const q = L.parseLink('?v=past&t=200&lat=40.4&lon=-3.7&z=3');
  assert.equal(q.view, 'past'); assert.equal(q.t, 200); assert.deepEqual(q.place, [-3.7, 40.4]); assert.equal(q.z, 3); assert.deepEqual(q.bad, []);
});

test('parseLink: refuses impossible positions and clamps zoom', () => {
  assert.deepEqual(L.parseLink('?lat=999&lon=999').bad, ['place']);
  assert.deepEqual(L.parseLink('?lat=91&lon=0').bad, ['place']);
  assert.deepEqual(L.parseLink('?lat=&lon=10').bad, ['place']);
  assert.deepEqual(L.parseLink('?lat=1e400&lon=1').bad, ['place']);
  assert.equal(L.parseLink('?z=-5').z, 0.8);
  assert.equal(L.parseLink('?z=1e9').z, L.MAXK);
  assert.deepEqual(L.parseLink('?z=abc').bad, ['z']);
});

test('parseLink: time, cut and layers', () => {
  assert.equal(L.parseLink('?t=123.6').t, 124);
  assert.deepEqual(L.parseLink('?t=241').bad, ['t']);
  assert.deepEqual(L.parseLink('?t=-1').bad, ['t']);
  assert.deepEqual(L.parseLink('?a=-90,-22&b=-58,-20').cut, [[-90, -22], [-58, -20]]);
  assert.deepEqual(L.parseLink('?a=-90,-22').bad, ['cut']);
  assert.deepEqual(L.parseLink('?a=1,1&b=1,1').bad, ['cut']);
  assert.deepEqual(L.parseLink('?a=1,1,1&b=2,2').bad, ['cut']);
  assert.deepEqual(L.parseLink('?a=0,0&b=180,0').bad, ['cut'], 'opposite ends have no single great circle');
  assert.deepEqual(L.parseLink('?v=past&t=100&a=1,1&b=5,5').bad, ['cut'], 'no cuts in the time machine');
  const l = L.parseLink('?l=quakes,bogus,volcanoes');
  assert.deepEqual(l.layers, ['quakes', 'volcanoes']); assert.deepEqual(l.bad, ['l']);
  assert.deepEqual(L.parseLink('?v=<script>').bad, ['v']);
});

test('parseLink never throws and only returns in-range values (fuzz, 5000 random links)', () => {
  const r = rng(SEED);
  const pieces = ['v', 'lat', 'lon', 'z', 't', 'a', 'b', 'l', 'x', '', '%', '&', '=', ',', '-', '.', 'e', '1', '90', '180', '999', 'NaN', 'Infinity', 'earth', 'past', 'quakes', '%00', '%E2%80%AE', ' ', '+', '"'];
  const pick = () => pieces[Math.floor(r() * pieces.length)];
  for (let i = 0; i < 5000; i++) {
    let s = '?'; const n = Math.floor(r() * 12);
    for (let k = 0; k < n; k++) s += pick() + (r() < 0.5 ? '=' : '') + pick() + (r() < 0.3 ? ',' + pick() : '') + '&';
    let p;
    assert.doesNotThrow(() => { p = L.parseLink(s); }, `seed ${SEED} case ${i}: ${s}`);
    if (p.view) assert.ok(L.VIEWS.includes(p.view), s);
    if (p.place) assert.ok(Math.abs(p.place[0]) <= 180 && Math.abs(p.place[1]) <= 90 && p.place.every(Number.isFinite), s);
    if (p.z != null) assert.ok(p.z >= 0.8 && p.z <= L.MAXK, s);
    if (p.t != null) assert.ok(Number.isInteger(p.t) && p.t >= 0 && p.t <= 240, s);
    if (p.cut) for (const q of p.cut) assert.ok(Math.abs(q[0]) <= 180 && Math.abs(q[1]) <= 90, s);
    if (p.layers) for (const k of p.layers) assert.ok(L.LAYERS.includes(k), s);
  }
});

test('buildLink then parseLink gives back the same state (property, 2000 random states)', () => {
  const r = rng(SEED + 1), base = 'https://example.org/tectonica/index.html?old=1#plates';
  const rnd = (a, b) => a + r() * (b - a);
  for (let i = 0; i < 2000; i++) {
    const st = { view: L.VIEWS[Math.floor(r() * 3)], z: Math.round(rnd(0.8, 25) * 10) / 10 };
    if (r() < 0.7) st.place = [rnd(-180, 180), rnd(-90, 90)];
    if (st.view === 'past') st.t = Math.floor(rnd(0, 241));
    if (r() < 0.4 && st.view !== 'past') { const c = [[rnd(-180, 180), rnd(-90, 90)], [rnd(-180, 180), rnd(-90, 90)]]; if (L.arcDeg(c[0], c[1]) <= 170) st.cut = c; }
    if (r() < 0.6) st.layers = L.LAYERS.filter(() => r() < 0.4);
    const url = L.buildLink(base, st);
    assert.ok(!url.includes('old=1') && !url.includes('#'), url);
    const p = L.parseLink(new URL(url).search);
    assert.deepEqual(p.bad, [], url);
    assert.equal(p.view || 'earth', st.view);
    assert.equal(p.z, st.z);
    if (st.place) { assert.ok(Math.abs(p.place[0] - st.place[0]) <= 0.0005 && Math.abs(p.place[1] - st.place[1]) <= 0.0005, url); } else assert.equal(p.place, null);
    if (st.view === 'past') assert.equal(p.t, st.t);
    if (st.cut) assert.ok(p.cut.flat().every((v, k) => Math.abs(v - st.cut.flat()[k]) <= 0.0005), url);
    if (st.layers && st.layers.length) assert.deepEqual(p.layers, st.layers);
  }
});

// Minimal RFC 4180 reader, to check the writer independently.
function readCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\r') {} else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c;
  }
  return rows;
}

test('toCSV: quoting, comment lines and formula protection', () => {
  const csv = L.toCSV(['a', 'b'], [['x,y', 'say "hi"'], ['=1+1', -5], ['line\nbreak', null]], ['note one', 'two\nlines']);
  const rows = readCSV(csv);
  assert.deepEqual(rows[0], ['# note one']); assert.deepEqual(rows[1], ['# two lines']);
  assert.deepEqual(rows[2], ['a', 'b']);
  assert.deepEqual(rows[3], ['x,y', 'say "hi"']);
  assert.deepEqual(rows[4], ["'=1+1", '-5']);
  assert.deepEqual(rows[5], ['line\nbreak', '']);
  assert.equal(L.csvCell(NaN), ''); assert.equal(L.csvCell('@SUM(A1)'), "'@SUM(A1)"); assert.equal(L.csvCell('-3 km'), "'-3 km");
});

test('toCSV round-trips random text (property, 1000 rows)', () => {
  const r = rng(SEED + 2), chars = 'ab ,"\n\r\t=+-@é漢‮1.';
  const rows = [];
  for (let i = 0; i < 1000; i++) rows.push([Array.from({ length: Math.floor(r() * 8) }, () => chars[Math.floor(r() * chars.length)]).join(''), Math.round(r() * 1e6) / 100]);
  const back = readCSV(L.toCSV(['t', 'n'], rows)).slice(1);
  rows.forEach((row, i) => {
    const want = L.csvCell(row[0]); // what was written, unquoted
    const got = back[i][0];
    const unq = want.startsWith('"') ? want.slice(1, -1).replace(/""/g, '"') : want;
    assert.equal(got, unq, `row ${i}`);
    assert.equal(Number(back[i][1]), row[1]);
  });
});

test('agenciesFor: national service first, global services always present, no duplicates', () => {
  const jp = L.agenciesFor('Japan');
  assert.equal(jp[0].name, 'Japan Meteorological Agency'); assert.equal(jp.length, 3);
  const us = L.agenciesFor('United States of America');
  assert.equal(us.filter(a => a.url === 'https://earthquake.usgs.gov/').length, 1);
  assert.equal(L.agenciesFor('Türkiye')[0].name, 'AFAD');
  for (const c of ['St. Kitts and Nevis', 'St. Vin. and Gren.', 'St Vincent and the Grenadines', 'Saint Lucia']) assert.equal(L.agenciesFor(c)[0].name, 'UWI Seismic Research Centre', c);
  assert.equal(L.national('Nowhere'), null);
  assert.deepEqual(L.agenciesFor(null).map(a => a.name), ['USGS earthquakes', 'EMSC']);
  for (const [c, [, url]] of Object.entries(L.AGENCY)) assert.match(url, /^https?:\/\/[a-z0-9.-]+\//, c);
});

test('speedConfidence follows the published rule', () => {
  assert.equal(L.speedConfidence(null, 50).level, 'rough');
  assert.equal(L.speedConfidence([0, 0, 0, 1265, 0.7], 20).level, 'good');
  assert.equal(L.speedConfidence([0, 0, 0, 29, 0.1], 50).level, 'fair');
  assert.equal(L.speedConfidence([0, 0, 0, 100, 10], 22).level, 'fair');
  assert.equal(L.speedConfidence([0, 0, 0, 4, 0.0], 30).level, 'rough');
  assert.equal(L.speedConfidence([0, 0, 0, 500, 20], 10).level, 'rough');
  assert.match(L.speedConfidence([0, 0, 0, 100, 10], 22, mm => (mm / 25.4).toFixed(2) + ' in per year').text, /±0\.39 in per year/);
  // a near-perfect fit to the model must never read as a precise speed (review finding: "±0 mm per year")
  const t = L.speedConfidence([0, 0, 0, 301, 0.1], 60).text;
  assert.doesNotMatch(t, /±0(\.0+)? /); assert.match(t, /less than 0\.5 mm per year/); assert.match(t, /GPS/);
});
