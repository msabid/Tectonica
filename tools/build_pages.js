#!/usr/bin/env node
/* Builds the reading pages from the site's own data: one page per plate, "Earthquakes today", "Volcanoes erupting now",
   short explainers, and sitemap.xml. Every number comes from the files in data/; nothing is typed in by hand.
   The data job runs this every 3 hours after fetching new data, so the pages stay current.

     node tools/build_pages.js           write the pages
     node tools/build_pages.js --check   exit 1 if any page differs from what the data gives (run by tools/validate.py)

   Output is deterministic (no clock reads): times come from the data files, and dates are formatted in UTC. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');
const d3 = require(path.join(ROOT, 'vendor', 'd3-7.8.5.min.js'));
const R_KM = 6371, RAD = Math.PI / 180;
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const SITE = (fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
if (!SITE) throw new Error('index.html has no canonical link');

/* ---------- data ---------- */
const platesRaw = rd('data/plates.json'), bounds = rd('data/boundaries.json'), euler = rd('data/euler.json'), pgrid = rd('data/plategrid.json');
const m5 = rd('data/quakes_m5.json'), month = rd('data/quakes_month.json'), volcs = rd('data/volcanoes.json'), erupt = rd('data/erupting.json'), cities = rd('data/cities.json');
const CLS = { SUB: 'subduction zone', OCB: 'converging edge', CCB: 'collision zone', OSR: 'spreading ridge', CRB: 'rift', OTF: 'transform fault', CTF: 'transform fault on land' };
const CLS_PLURAL = { SUB: 'Subduction zones', OCB: 'Other converging edges', CCB: 'Collision zones', OSR: 'Spreading ridges', CRB: 'Rifts', OTF: 'Transform faults (ocean)', CTF: 'Transform faults (land)' };

function rewind(g) { if (d3.geoArea(g) > 2 * Math.PI) { const rv = r => r.slice().reverse(); g.coordinates = g.type === 'Polygon' ? g.coordinates.map(rv) : g.coordinates.map(p => p.map(rv)); } return g; }
const byCode = new Map();
for (const f of platesRaw.features) {
  const code = f.properties.Code, g = rewind(JSON.parse(JSON.stringify(f.geometry)));
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  if (!byCode.has(code)) byCode.set(code, { code, name: f.properties.PlateName || code, polys: [] });
  byCode.get(code).polys.push(...polys);
}
const plates = [...byCode.values()].map(p => {
  const geom = { type: 'MultiPolygon', coordinates: p.polys }, f = { type: 'Feature', geometry: geom };
  let best = null, ba = -1; for (const poly of p.polys) { const a = d3.geoArea({ type: 'Polygon', coordinates: poly }); if (a < 2 * Math.PI && a > ba) { ba = a; best = poly; } }
  return { ...p, f, area: d3.geoArea(f) * R_KM * R_KM, centroid: d3.geoCentroid(best ? { type: 'Polygon', coordinates: best } : f), bounds: d3.geoBounds(f) };
});
const slug = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
plates.forEach(p => { p.slug = slug(p.name); p.title = p.name + ' Plate'; });
const bySize = plates.slice().sort((a, b) => b.area - a.area);
bySize.forEach((p, i) => { p.rank = i + 1; });
const byCodeP = new Map(plates.map(p => [p.code, p]));
const smallFirst = plates.slice().sort((a, b) => a.area - b.area);
function inBox(b, lon, lat) { const [[x0, y0], [x1, y1]] = b; if (lat < y0 - 0.01 || lat > y1 + 0.01) return false; return x0 <= x1 ? lon >= x0 - 0.01 && lon <= x1 + 0.01 : lon >= x0 - 0.01 || lon <= x1 + 0.01; }
function plateOf(lon, lat) { for (const p of smallFirst) if (inBox(p.bounds, lon, lat) && d3.geoContains(p.f, [lon, lat])) return p; return null; }

/* motion: same rotation model as the globe (js/app.js eulerVel), in mm per year */
function eulerVel(code, lon, lat) {
  const w = euler[code]; if (!w) return null; const l = lon * RAD, f = lat * RAD, r = [Math.cos(f) * Math.cos(l), Math.cos(f) * Math.sin(l), Math.sin(f)];
  const v = [w[1] * r[2] - w[2] * r[1], w[2] * r[0] - w[0] * r[2], w[0] * r[1] - w[1] * r[0]];
  return [-Math.sin(l) * v[0] + Math.cos(l) * v[1], -Math.sin(f) * Math.cos(l) * v[0] - Math.sin(f) * Math.sin(l) * v[1] + Math.cos(f) * v[2]];
}
/* plates without a fitted rotation (null in euler.json): the globe reads the nearest point of the model's motion grid
   instead (js/app.js gridVel), so the pages do the same and say the result is rough */
const vel = rd('data/velocity.json');
function gridVel(lon, lat) {
  const j0 = Math.round((lon - vel.lon0) / vel.step), i0 = Math.round((lat - vel.lat0) / vel.step);
  for (let r = 0; r < 4; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) { const i = Math.min(vel.ny - 1, Math.max(0, i0 + di)), j = ((j0 + dj) % vel.nx + vel.nx) % vel.nx, x = vel.v[i * vel.nx + j]; if (x) return x; }
  return null;
}
const velAt = (code, lon, lat) => eulerVel(code, lon, lat) || gridVel(lon, lat);
const compass = a => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(((a % 360) + 360) % 360 / 45) % 8];
for (const p of plates) {
  const sp = []; let ve = 0, vn = 0, wsum = 0;
  for (let i = 0; i < pgrid.ny; i++) for (let j = 0; j < pgrid.nx; j++) {
    if (pgrid.codes[pgrid.g.charCodeAt(i * pgrid.nx + j) - 48] !== p.code) continue;
    const lat = pgrid.lat0 + i * pgrid.step, lon = pgrid.lon0 + j * pgrid.step, v = velAt(p.code, lon, lat); if (!v) continue;
    const w = Math.cos(lat * RAD); sp.push(Math.hypot(v[0], v[1])); ve += v[0] * w; vn += v[1] * w; wsum += w;
  }
  if (!sp.length) { const v = velAt(p.code, p.centroid[0], p.centroid[1]); if (v) { sp.push(Math.hypot(v[0], v[1])); ve = v[0]; vn = v[1]; wsum = 1; } }
  sp.sort((a, b) => a - b);
  const q = x => sp[Math.min(sp.length - 1, Math.floor(x * (sp.length - 1)))];
  p.speed = sp.length ? { min: q(0.05), med: q(0.5), max: q(0.95) } : null;
  const mean = wsum ? Math.hypot(ve, vn) / wsum : 0;
  p.heading = p.speed && mean >= 0.5 * p.speed.med ? compass(Math.atan2(ve, vn) / RAD) : null;
  const fit = euler[p.code]; p.fit = fit ? { n: fit[3], rms: fit[4] } : null; p.rough = !fit;
}

/* boundaries: lengths by type, neighbours with relative speeds */
for (const p of plates) { p.edges = {}; p.nb = new Map(); }
for (const [cls, pb, v, pts] of bounds) {
  const [a, b] = pb.split(/[-/\\]/); const len = d3.geoLength({ type: 'LineString', coordinates: pts }) * R_KM;
  for (const [x, y] of [[a, b], [b, a]]) {
    const p = byCodeP.get(x); if (!p) continue;
    p.edges[cls] = (p.edges[cls] || 0) + len;
    if (y && byCodeP.has(y)) { const n = p.nb.get(y) || { len: 0, cls: {}, vmax: 0 }; n.len += len; n.cls[cls] = (n.cls[cls] || 0) + len; n.vmax = Math.max(n.vmax, v || 0); p.nb.set(y, n); }
  }
}

/* points on plates */
for (const p of plates) { p.q = { n: 0, big: null, deep: 0 }; p.volc = []; p.cities = []; p.qMonth = []; }
for (const q of m5.q) { const p = plateOf(q[0], q[1]); if (!p) continue; p.q.n++; if (q[2] >= 300) p.q.deep++; if (!p.q.big || q[3] > p.q.big[3]) p.q.big = q; }
for (const o of volcs) { const p = plateOf(o[5], o[6]); if (p) p.volc.push(o); }
const eruptByName = new Map(erupt.e.map(e => [e[0], e]));
const topCities = cities.slice().sort((a, b) => b[4] - a[4]).slice(0, 4000);
for (const c of topCities) { const p = plateOf(c[2], c[3]); if (p && p.cities.length < 10) p.cities.push(c); }
const MONTH_T = month.generated;
const monthQ = month.q.map(q => ({ lon: q[0], lat: q[1], depth: q[2], mag: q[3], time: q[4], place: q[5] })).sort((a, b) => b.time - a.time);
for (const q of monthQ) { const p = plateOf(q.lon, q.lat); q.plate = p; if (p) p.qMonth.push(q); }

/* ---------- formatting ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (x, d = 0) => Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dUTC = t => { const d = new Date(t); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const tUTC = t => { const d = new Date(t); return `${dUTC(t)}, ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`; };
const iso = t => new Date(t).toISOString().slice(0, 10);
const ymd = s => { s = String(s || ''); if (s.length >= 8) return `${+s.slice(6, 8)} ${MON[+s.slice(4, 6) - 1]} ${s.slice(0, 4)}`; if (s.length >= 4) return s.slice(0, 4); return 'date not listed'; };
const area = a => a >= 1e6 ? `${num(a / 1e6, 1)} million km²` : `${num(Math.round(a / 1000) * 1000)} km²`;
const mm = x => `${num(Math.round(x))} mm per year`;
const cm = x => (x / 10).toFixed(x < 10 ? 1 : 0);
const magClass = m => m >= 7 ? 'mag m7' : m >= 6 ? 'mag m6' : m >= 5 ? 'mag m5' : 'mag';
const ll = (lon, lat) => `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;
const globe = (o) => './?' + Object.entries(o).map(([k, v]) => `${k}=${v}`).join('&');
const kindOf = p => p.rank <= 7 ? 'one of the seven largest plates' : p.area >= 1e6 ? 'a smaller plate' : 'a microplate';
const WHERE = new Date(m5.to_ms || Date.parse(m5.to));
const m5Range = `from ${m5.from.slice(0, 4)} to ${MON[WHERE.getUTCMonth()]} ${WHERE.getUTCFullYear()}`;

/* ---------- page template ---------- */
/* same ?v= fingerprints as tools/stamp.py, so browsers never mix old and new files */
const fp = f => f + '?v=' + crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 10);
const CSS_V = fp('css/pages.css'), FONTS = fp('vendor/fonts/fonts.css'), NOW_JS = fp('js/now.js');
const NAV = [['today/', 'Today'], ['plates/', 'Plates'], ['earthquakes-today/', 'Earthquakes today'], ['volcanoes-erupting-now/', 'Volcanoes now'], ['learn/', 'Learn']];
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://earthquake.usgs.gov https://volcanoes.usgs.gov; object-src 'none'; base-uri 'self'; form-action 'none'";
function page({ url, title, desc, h1, lead, body, crumbs, ld, live, section }) {
  const depth = url.split('/').filter(Boolean).length, base = depth ? '../'.repeat(depth) : './';
  const canon = SITE + url;
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Tectonica', item: SITE }, ...crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 2, name: c[1], item: SITE + c[0] }))] };
  const lds = [bc].concat(ld || []);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<base href="${base}">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#070d18">
<link rel="canonical" href="${canon}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Tectonica">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${SITE}og-image.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='30' fill='%2310406a'/%3E%3Cpath d='M6 30 C20 24 26 40 40 30 S58 26 58 26' stroke='%23ff7a3d' stroke-width='5' fill='none'/%3E%3Cpath d='M14 46 C24 40 34 50 50 42' stroke='%2356b4e9' stroke-width='4' fill='none'/%3E%3C/svg%3E">
<link rel="stylesheet" href="${FONTS}">
<link rel="stylesheet" href="${CSS_V}">
<script type="application/ld+json">${JSON.stringify(lds.length === 1 ? lds[0] : lds).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="top">
  <a class="brand" href="./">Tecton<span>ica</span></a>
  <nav aria-label="Sections">${NAV.map(([u, n]) => `<a href="${u}"${section === u ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
  <a class="go" href="./">Open the globe</a>
</header>
<main>
<p class="crumbs"><a href="./">Tectonica</a>${crumbs.map((c, i) => ` › ${i === crumbs.length - 1 ? esc(c[1]) : `<a href="${c[0]}">${esc(c[1])}</a>`}`).join('')}</p>
<h1>${esc(h1)}</h1>
${lead ? `<p class="lead">${lead}</p>` : ''}
${body}
</main>
<footer>
  <p>Tectonica is a free, non-commercial educational site. Not a warning service: for official alerts follow your national geological or emergency service. Data: USGS (earthquakes, volcano alerts), Smithsonian Global Volcanism Program (volcanoes), Bird 2003 PB2002 (plates, ODC-By), Müller et al. 2019 / EarthByte (plate motion, CC BY 3.0), GeoNames (cities, CC BY 4.0). <a href="./#credits">Full credits and licences</a> · <a href="methodology.html">How the numbers are worked out</a> · <a href="data/catalog.json">Open data</a></p>
</footer>
${live ? `<script src="${NOW_JS}"></script>\n` : ''}</body>
</html>
`;
}
const art = (headline, desc, url) => ({ '@context': 'https://schema.org', '@type': ['Article', 'LearningResource'], headline, description: desc, url: SITE + url, inLanguage: 'en', isAccessibleForFree: true, educationalLevel: ['Middle school', 'High school', 'General public'], author: { '@type': 'Person', name: 'Mushfiqus Salehin Abid' }, publisher: { '@type': 'Organization', name: 'Tectonica', url: SITE }, image: SITE + 'og-image.png' });

/* ---------- plate pages ---------- */
const out = new Map(); // relative path -> html
const sm = []; // [url, lastmod]
const dataDate = iso(Math.max(m5.to_ms || 0, MONTH_T));

function speedText(p) {
  if (!p.speed) return 'No motion estimate is available for this plate.';
  const s = p.speed, range = Math.round(s.min) === Math.round(s.max) ? mm(s.med) : `${num(Math.round(s.min))}–${mm(s.max)}`;
  return `Measured against the deep mantle, most of the ${esc(p.title)} moves ${range} (typically ${mm(s.med)}, about ${cm(s.med)} cm)${p.heading ? `, heading roughly ${p.heading}` : ', in directions that vary across the plate because it rotates'}.`;
}
for (const p of plates) {
  const url = `plates/${p.slug}/`, pct = p.area / 510.07e6 * 100;
  const nbs = [...p.nb.entries()].map(([c, n]) => ({ p: byCodeP.get(c), ...n, main: Object.entries(n.cls).sort((a, b) => b[1] - a[1])[0][0] })).sort((a, b) => b.len - a.len);
  const edges = Object.entries(p.edges).sort((a, b) => b[1] - a[1]);
  const erupting = p.volc.filter(o => eruptByName.has(o[0]));
  const desc = `The ${p.title} covers ${area(p.area)} (${pct.toFixed(pct < 1 ? 2 : 1)}% of Earth's surface)${p.speed ? ` and moves about ${mm(p.speed.med)}` : ''}. ${num(p.q.n)} magnitude 5+ earthquakes since ${m5.from.slice(0, 4)}, ${p.volc.length} active volcanoes, ${nbs.length} neighbouring plates. Explore it on an interactive globe.`;
  const g = globe({ v: 'plates', lat: p.centroid[1].toFixed(2), lon: p.centroid[0].toFixed(2), z: p.area > 3e7 ? '1.4' : p.area > 3e6 ? '2.5' : '5', l: 'arrows,quakes,volcanoes' });
  let body = `<p><a class="cta" href="${g}">See the ${esc(p.title)} on the globe</a><a class="cta alt" href="plates/">All ${plates.length} plates</a></p>
<div class="stats">
<div class="stat"><b>${area(p.area)}</b><span>${pct.toFixed(pct < 1 ? 2 : 1)}% of Earth's surface; ${kindOf(p)} (number ${p.rank} of ${plates.length} by size)</span></div>
<div class="stat"><b>${p.speed ? mm(p.speed.med).replace(' per year', '/yr') : 'n/a'}</b><span>typical speed against the deep mantle${p.heading ? `, heading ${p.heading}` : ''}</span></div>
<div class="stat"><b>${num(p.q.n)}</b><span>magnitude 5+ earthquakes inside its outline ${m5Range}</span></div>
<div class="stat"><b>${p.volc.length}</b><span>volcanoes active in the last 12,000 years${erupting.length ? `, ${erupting.length} on the current eruption list` : ''}</span></div>
</div>
<h2>How fast does the ${esc(p.title)} move?</h2>
<p>${speedText(p)} ${p.speed ? 'For comparison, fingernails grow about 40 mm a year.' : ''}${p.rough && p.speed ? ' This plate has no fitted rotation in the model, so these speeds are read from the nearest points of the model\'s motion grid: treat them as rough.' : ''}${p.fit ? ` These speeds come from a rotation fitted to ${num(p.fit.n)} points of the Müller et al. (2019) plate model${p.fit.n < 10 ? ', so treat them as rough' : ''}; GPS measurements can differ by a few mm per year.` : ''}</p>
<h2>Plate boundaries</h2>
${edges.length ? `<p>Its edges total about ${num(Math.round(edges.reduce((s, e) => s + e[1], 0) / 100) * 100)} km:</p>
<div class="tw"><table><thead><tr><th>Type of edge</th><th class="n">Length</th></tr></thead><tbody>${edges.map(([c, l]) => `<tr><td>${CLS_PLURAL[c] || c}</td><td class="n">${num(Math.round(l / 10) * 10)} km</td></tr>`).join('')}</tbody></table></div>` : '<p>No boundary segments are listed for this plate.</p>'}
${nbs.length ? `<h3>Neighbouring plates</h3>
<div class="tw"><table><thead><tr><th>Plate</th><th>Main type of shared edge</th><th class="n">Shared edge</th><th class="n">Fastest relative speed</th></tr></thead><tbody>${nbs.map(n => `<tr><td><a href="plates/${n.p.slug}/">${esc(n.p.title)}</a></td><td>${CLS[n.main] || n.main}</td><td class="n">${num(Math.round(n.len / 10) * 10)} km</td><td class="n">${n.vmax ? mm(n.vmax) : 'n/a'}</td></tr>`).join('')}</tbody></table></div>` : ''}
<h2>Earthquakes on the ${esc(p.title)}</h2>
<p>${p.q.n ? `${num(p.q.n)} earthquakes of magnitude 5 or more were recorded inside the plate's outline ${m5Range}${p.q.deep ? `, ${num(p.q.deep)} of them deeper than 300 km (inside a sinking plate)` : ''}. The strongest was magnitude ${p.q.big[3].toFixed(1)}, at ${ll(p.q.big[0], p.q.big[1])}, ${Math.round(p.q.big[2])} km deep.` : `No earthquakes of magnitude 5 or more were recorded inside the plate's outline ${m5Range}.`} Earthquakes on a plate's edge are counted on whichever side of the line they fall.</p>
${p.qMonth.length ? `<h3>In the 30 days to ${dUTC(MONTH_T)} (magnitude 4.5+)</h3><div class="tw"><table><thead><tr><th>Magnitude</th><th>Where</th><th class="n">When (UTC)</th></tr></thead><tbody>${p.qMonth.slice().sort((a, b) => b.mag - a.mag).slice(0, 8).map(q => `<tr><td><span class="${magClass(q.mag)}">M${q.mag.toFixed(1)}</span></td><td>${esc(q.place || ll(q.lon, q.lat))}</td><td class="n">${tUTC(q.time)}</td></tr>`).join('')}</tbody></table></div><p class="note">The newest earthquakes everywhere: <a href="earthquakes-today/">earthquakes today</a>.</p>` : ''}
<h2>Volcanoes</h2>
<p>${p.volc.length ? `${p.volc.length} volcanoes that have been active in the last 12,000 years sit on the ${esc(p.title)}.${erupting.length ? ` On the Smithsonian list of continuing eruptions (updated ${ymd(erupt.asof.replace(/-/g, ''))}): ${erupting.map(o => esc(o[0])).join(', ')}.` : ''}` : `No volcanoes active in the last 12,000 years are listed on the ${esc(p.title)}.`}</p>
${p.cities.length ? `<h2>Cities on the ${esc(p.title)}</h2><p>The largest cities that sit on this plate, so they move with it: ${p.cities.map(c => `<a href="${globe({ lat: c[3].toFixed(3), lon: c[2].toFixed(3), z: 5 })}">${esc(c[0])}</a> (${esc(c[1])})`).join(', ')}.</p>` : ''}
<p class="note">Plate outline and edges: PB2002 (Bird, 2003), which counts ${plates.length} plates including small microplates. Counts use the plate outline, so events right on an edge may be counted on the neighbouring plate. <a href="methodology.html">Methods</a>.</p>`;
  out.set(url + 'index.html', page({ url, section: 'plates/', title: `${p.title}: size, speed, boundaries, earthquakes and volcanoes | Tectonica`, desc, h1: `The ${p.title}`, lead: `${esc(p.title)} facts from open scientific data: how big it is, how fast it moves, what kind of edges it has, and its earthquakes and volcanoes.`, body, crumbs: [['plates/', 'Plates'], [url, p.title]], ld: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: `The ${p.title}`, description: desc, url: SITE + url, about: { '@type': 'Thing', name: p.title, description: `Tectonic plate (${p.code} in the PB2002 model)` }, isPartOf: { '@type': 'WebSite', name: 'Tectonica', url: SITE } }] }));
  sm.push([url, dataDate]);
}

/* plates index */
{
  const url = 'plates/';
  const rows = bySize.map(p => `<tr><td class="n">${p.rank}</td><td><a href="plates/${p.slug}/">${esc(p.title)}</a></td><td class="n">${area(p.area)}</td><td class="n">${p.speed ? mm(p.speed.med) : 'n/a'}</td><td class="n">${num(p.q.n)}</td><td class="n">${p.volc.length}</td></tr>`).join('');
  const fast = plates.filter(p => p.speed && p.area > 1e6).sort((a, b) => b.speed.med - a.speed.med);
  const desc = `All ${plates.length} tectonic plates of the PB2002 model, from the Pacific Plate to tiny microplates: size, typical speed, earthquakes and volcanoes, with an interactive globe.`;
  const body = `<p><a class="cta" href="./#plates">Open the Plates view on the globe</a></p>
<p>Earth's outer shell is broken into large and small plates that move a few centimetres a year. The seven largest (${bySize.slice(0, 7).map(p => `<a href="plates/${p.slug}/">${esc(p.name)}</a>`).join(', ')}) cover ${Math.round(bySize.slice(0, 7).reduce((s, p) => s + p.area, 0) / 510.07e6 * 100)}% of the surface. Among plates larger than 1 million km², the fastest is the <a href="plates/${fast[0].slug}/">${esc(fast[0].title)}</a> (typically ${mm(fast[0].speed.med)}) and the slowest is the <a href="plates/${fast[fast.length - 1].slug}/">${esc(fast[fast.length - 1].title)}</a> (${mm(fast[fast.length - 1].speed.med)}).</p>
<div class="tw"><table><thead><tr><th class="n">#</th><th>Plate</th><th class="n">Area</th><th class="n">Typical speed</th><th class="n">M5+ quakes since ${m5.from.slice(0, 4)}</th><th class="n">Volcanoes</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="note">Speeds are against the deep mantle, from the Müller et al. (2019) model. Plates and edges: PB2002 (Bird, 2003). <a href="learn/how-fast-do-tectonic-plates-move/">How fast do plates move?</a></p>`;
  out.set(url + 'index.html', page({ url, section: url, title: `List of tectonic plates: all ${plates.length} plates with size and speed | Tectonica`, desc, h1: 'Tectonic plates of the world', lead: `All ${plates.length} plates, largest first. Pick one for its speed, edges, earthquakes, volcanoes and cities.`, body, crumbs: [[url, 'Plates']], ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Tectonic plates', numberOfItems: plates.length, itemListElement: bySize.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.title, url: SITE + `plates/${p.slug}/` })) }] }));
  sm.push([url, dataDate]);
}

/* ---------- earthquakes today ---------- */
{
  const url = 'earthquakes-today/';
  const day = monthQ.filter(q => MONTH_T - q.time < 864e5), week = monthQ.filter(q => MONTH_T - q.time < 7 * 864e5);
  const big = week.reduce((m, q) => !m || q.mag > m.mag ? q : m, null);
  const active = new Map(); for (const q of monthQ) if (q.plate) active.set(q.plate, (active.get(q.plate) || 0) + 1);
  const act = [...active.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const row = q => `<tr><td><span class="${magClass(q.mag)}">M${q.mag.toFixed(1)}</span></td><td>${esc(q.place || ll(q.lon, q.lat))}</td><td class="n">${tUTC(q.time)}</td><td class="n">${Math.round(q.depth)} km</td><td><a href="${globe({ lat: q.lat.toFixed(3), lon: q.lon.toFixed(3), z: 5, l: 'quakes,cities,night' })}">Globe</a></td></tr>`;
  const desc = `Latest earthquakes around the world, live from the USGS: magnitude 4.5+ in the past 24 hours, this week and this month, with depth, location and an interactive globe.`;
  const body = `<p class="live" id="qStamp">Saved copy from ${tUTC(MONTH_T)}. Updating from USGS…</p>
<div class="stats">
<div class="stat"><b id="sDay">${day.length}</b><span>magnitude 4.5+ in the past 24 hours</span></div>
<div class="stat"><b id="sWeek">${week.length}</b><span>in the past 7 days</span></div>
<div class="stat"><b id="sMonth">${monthQ.length}</b><span>in the past 30 days</span></div>
<div class="stat"><b id="sBig">${big ? 'M' + big.mag.toFixed(1) : 'n/a'}</b><span>strongest this week<br><span id="sBigWhere">${big ? esc(big.place || '') : ''}</span></span></div>
</div>
<p><a class="cta" href="./?l=quakes,cities,night">See them on the live globe</a><a class="cta alt" href="today/">Summary of the last 24 hours</a><a class="cta alt" href="volcanoes-erupting-now/">Volcanoes erupting now</a></p>
<h2>Newest earthquakes</h2>
<div class="tw"><table><thead><tr><th>Magnitude</th><th>Where</th><th class="n">When</th><th class="n">Depth</th><th>Map</th></tr></thead><tbody id="qBody">${monthQ.slice(0, 25).map(row).join('')}</tbody></table></div>
<div class="warn"><b>Not a warning service.</b> For alerts and tsunami warnings, follow your national service: <a href="https://earthquake.usgs.gov/earthquakes/map/" rel="noopener">USGS</a>, <a href="https://www.emsc-csem.org/" rel="noopener">EMSC</a>, <a href="https://www.tsunami.gov/" rel="noopener">tsunami.gov</a>, <a href="https://www.jma.go.jp/jma/indexe.html" rel="noopener">Japan Meteorological Agency</a>. On a coast, strong shaking is itself the warning: move to high ground.</div>
<h2>Most active plates this month</h2>
<p>Earthquakes of magnitude 4.5+ in the 30 days to ${dUTC(MONTH_T)}, by the plate they fall on: ${act.map(([p, n]) => `<a href="plates/${p.slug}/">${esc(p.title)}</a> (${n})`).join(', ')}.</p>
<h2>Reading the list</h2>
<ul class="plain">
<li><b>Magnitude</b> measures the energy released. Each step up is about 32 times more energy: an M6 releases about 32 times more than an M5 and about 1,000 times more than an M4.</li>
<li><b>Depth</b>: most earthquakes are shallow (under 70 km). Deeper ones happen inside plates that are sinking into the mantle at <a href="learn/subduction-zones/">subduction zones</a>, down to about 700 km.</li>
<li>The list shows magnitude 4.5 and above worldwide, the level the USGS reports consistently everywhere. Smaller earthquakes happen thousands of times a day.</li>
<li>Locations and magnitudes are often revised in the first hours.</li>
</ul>
<p class="note">Source: USGS real-time feed (public domain). This page updates itself every 5 minutes while open.</p>`;
  out.set(url + 'index.html', page({ url, section: url, live: true, title: 'Earthquakes today: latest earthquakes around the world, live | Tectonica', desc, h1: 'Earthquakes today', lead: 'The latest magnitude 4.5+ earthquakes worldwide, live from the US Geological Survey, with the plate each one happened on.', body, crumbs: [[url, 'Earthquakes today']], ld: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Earthquakes today', description: desc, url: SITE + url, dateModified: new Date(MONTH_T).toISOString(), isPartOf: { '@type': 'WebSite', name: 'Tectonica', url: SITE } }] }));
  sm.push([url, iso(MONTH_T)]);
}

/* ---------- the last 24 hours on Earth ---------- */
/* The written summary below is mirrored in js/now.js (digest), which rewrites it from the live USGS feed while the
   page is open. Keep the wording of the two in step. */
{
  const url = 'today/';
  const day = monthQ.filter(q => MONTH_T - q.time < 864e5);
  const avg = monthQ.length / 30;
  const cmp = day.length > avg * 1.3 ? 'more than' : day.length < avg * 0.7 ? 'fewer than' : 'close to';
  const top = day.slice().sort((a, b) => b.mag - a.mag || b.time - a.time).slice(0, 5), big = top[0];
  const big6 = day.filter(q => q.mag >= 6);
  const sum = day.length
    ? `In the 24 hours to ${tUTC(MONTH_T)}, ${day.length} earthquake${day.length === 1 ? '' : 's'} of magnitude 4.5 or more ${day.length === 1 ? 'was' : 'were'} recorded worldwide, ${cmp} the average of ${avg.toFixed(1)} a day over the past 30 days. The strongest was magnitude ${big.mag.toFixed(1)}, ${esc(big.place || ll(big.lon, big.lat))}${big.plate ? `, on the <a href="plates/${big.plate.slug}/">${esc(big.plate.title)}</a>` : ''}, ${Math.round(big.depth)} km deep.${big6.length ? ` ${big6.length === 1 ? 'One was' : big6.length + ' were'} magnitude 6 or stronger, strong enough to cause damage near the epicentre.` : ' None reached magnitude 6.'}`
    : `No earthquakes of magnitude 4.5 or more were recorded worldwide in the 24 hours to ${tUTC(MONTH_T)}. The average over the past 30 days is ${avg.toFixed(1)} a day.`;
  const li = q => `<li><span class="${magClass(q.mag)}">M${q.mag.toFixed(1)}</span> <b>${esc(q.place || ll(q.lon, q.lat))}</b>, ${tUTC(q.time)}, ${Math.round(q.depth)} km deep${q.plate ? ` (<a href="plates/${q.plate.slug}/">${esc(q.plate.title)}</a>)` : ''} · <a href="${globe({ lat: q.lat.toFixed(3), lon: q.lon.toFixed(3), z: 5, l: 'quakes,cities,night' })}">Globe</a></li>`;
  const asofT = Date.parse(erupt.asof + 'T00:00:00Z');
  const newE = erupt.e.filter(e => /^\d{8}/.test(e[3] || '') && asofT - Date.parse(`${e[3].slice(0, 4)}-${e[3].slice(4, 6)}-${e[3].slice(6, 8)}T00:00:00Z`) <= 90 * 864e5).sort((a, b) => b[3].localeCompare(a[3]));
  const asof = ymd(erupt.asof.replace(/-/g, ''));
  const desc = 'What happened on Earth in the last 24 hours: the strongest earthquakes, how busy the day was, volcanoes erupting and US volcano alerts, from the USGS and the Smithsonian. Updates itself.';
  const body = `<p class="live" id="qStamp">Saved copy from ${tUTC(MONTH_T)}. Updating from USGS…</p>
<h2>Earthquakes</h2>
<p id="dSum">${sum}</p>
<ul class="plain" id="dTop">${top.map(li).join('')}</ul>
<p id="dTsu" class="note">Tsunami: if a strong undersea earthquake happens, check <a href="https://www.tsunami.gov/" rel="noopener">tsunami.gov</a> or your national warning centre.</p>
<p><a class="cta" href="earthquakes-today/">All earthquakes this week</a><a class="cta alt" href="./?l=quakes,cities,night">See them on the globe</a></p>
<h2>Volcanoes</h2>
<p>${erupt.e.length} volcanoes are on the Smithsonian list of continuing eruptions (updated ${asof}). ${newE.length ? `Started in the 90 days before that: ${newE.map(e => `<b>${esc(e[0])}</b> (${ymd(e[3])})`).join(', ')}.` : 'None of them started in the 90 days before that.'} <a href="volcanoes-erupting-now/">The full list</a>.</p>
<h3>US volcanoes on raised alert</h3>
<p class="live" id="aStamp">Checking the USGS volcano observatories…</p>
<ul class="plain" id="usAlerts"><li>Live alert levels load here from the USGS.</li></ul>
<div class="warn"><b>Not a warning service.</b> This page summarises official data for learning. For alerts and tsunami warnings, follow your national service: <a href="https://earthquake.usgs.gov/earthquakes/map/" rel="noopener">USGS</a>, <a href="https://www.emsc-csem.org/" rel="noopener">EMSC</a>, <a href="https://www.tsunami.gov/" rel="noopener">tsunami.gov</a>.</div>
<h2>Is this a busy day?</h2>
<p>Earthquakes of magnitude 4.5 and above happen somewhere on Earth roughly every hour or two. Magnitude 6 and above, strong enough to damage buildings near the epicentre, happen on average about once a week; magnitude 7 and above, about once a month. Most strike along <a href="learn/tectonic-plates/">plate edges</a>, especially around the <a href="learn/ring-of-fire/">Ring of Fire</a>.</p>
<p class="note">Sources: USGS real-time earthquake feed and Volcano Hazards Program (public domain); Smithsonian Global Volcanism Program. This page rewrites itself from the live feeds every 5 minutes while open; times then show in your time zone.</p>`;
  out.set(url + 'index.html', page({ url, section: url, live: true, title: 'Earth today: earthquakes, eruptions and volcano alerts in the last 24 hours | Tectonica', desc, h1: 'Earth in the last 24 hours', lead: 'A quick summary of what our restless planet did today: the strongest earthquakes, eruptions and volcano alerts, from official sources.', body, crumbs: [[url, 'Today']], ld: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Earth in the last 24 hours', description: desc, url: SITE + url, dateModified: new Date(MONTH_T).toISOString(), isPartOf: { '@type': 'WebSite', name: 'Tectonica', url: SITE } }] }));
  sm.push([url, iso(MONTH_T)]);
}

/* ---------- volcanoes erupting now ---------- */
{
  const url = 'volcanoes-erupting-now/';
  const vByName = new Map(volcs.map(o => [o[0], o]));
  const rows = erupt.e.slice().sort((a, b) => String(b[3] || '0').localeCompare(String(a[3] || '0'))).map(e => {
    const o = vByName.get(e[0]) || volcs.find(o => Math.abs(o[5] - e[1]) < .05 && Math.abs(o[6] - e[2]) < .05), p = plateOf(e[1], e[2]);
    return `<tr><td><b>${esc(e[0])}</b></td><td>${esc(o ? o[1] : '')}</td><td>${esc(o ? o[2] : '')}</td><td class="n">${ymd(e[3])}</td><td>${p ? `<a href="plates/${p.slug}/">${esc(p.name)}</a>` : ''}</td><td><a href="${globe({ lat: e[2].toFixed(3), lon: e[1].toFixed(3), z: 5, l: 'volcanoes,cities,night' })}">Globe</a></td></tr>`;
  }).join('');
  const asof = ymd(erupt.asof.replace(/-/g, ''));
  const desc = `Which volcanoes are erupting right now: the ${erupt.e.length} volcanoes on the Smithsonian list of continuing eruptions (updated ${asof}), plus live US volcano alert levels from the USGS.`;
  const body = `<div class="stats"><div class="stat"><b>${erupt.e.length}</b><span>volcanoes with continuing eruptions (Smithsonian list, updated ${asof})</span></div><div class="stat"><b>${num(volcs.length)}</b><span>volcanoes active in the last 12,000 years, all shown on the globe</span></div></div>
<p><a class="cta" href="./?l=volcanoes,cities,night">See them on the globe</a><a class="cta alt" href="earthquakes-today/">Earthquakes today</a></p>
<h2>US volcanoes on raised alert</h2>
<p class="live" id="aStamp">Checking the USGS volcano observatories…</p>
<ul class="plain" id="usAlerts"><li>Live alert levels load here from the USGS.</li></ul>
<p class="note">Alert levels: <b>advisory</b> (elevated unrest), <b>watch</b> (heightened unrest or a minor eruption), <b>warning</b> (a dangerous eruption is under way or expected). Only US volcanoes are covered; other countries' observatories publish their own levels.</p>
<h2>Erupting volcanoes worldwide</h2>
<p>Volcanoes on the Smithsonian Global Volcanism Program's list of continuing eruptions, most recently started first. The list is published weekly; "started" is when the current eruption began.</p>
<div class="tw"><table><thead><tr><th>Volcano</th><th>Country</th><th>Type</th><th class="n">Eruption started</th><th>Plate</th><th>Map</th></tr></thead><tbody>${rows}</tbody></table></div>
<div class="warn"><b>Not a warning service.</b> Eruptions can change within hours. Follow your national volcano observatory and the <a href="https://volcano.si.edu/" rel="noopener">Smithsonian Global Volcanism Program</a>.</div>
<p class="note">Sources: Smithsonian Global Volcanism Program, Volcanoes of the World (non-commercial educational use); USGS Volcano Hazards Program (public domain).</p>`;
  out.set(url + 'index.html', page({ url, section: url, live: true, title: 'Volcanoes erupting now: list and map of current eruptions | Tectonica', desc, h1: 'Volcanoes erupting now', lead: 'Every volcano on the current eruption list, with when it started and the plate it sits on, plus live US volcano alert levels.', body, crumbs: [[url, 'Volcanoes erupting now']], ld: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Volcanoes erupting now', description: desc, url: SITE + url, dateModified: erupt.asof, isPartOf: { '@type': 'WebSite', name: 'Tectonica', url: SITE } }] }));
  sm.push([url, erupt.asof]);
}

/* ---------- learn ---------- */
const LEARN_DATE = '2026-12-07';
const P = c => byCodeP.get(c);
const pl = c => `<a href="plates/${P(c).slug}/">${esc(P(c).title)}</a>`;
const learn = [];
function lesson(slugName, title, h1, desc, lead, body) {
  const url = `learn/${slugName}/`;
  out.set(url + 'index.html', page({ url, section: 'learn/', title: `${title} | Tectonica`, desc, h1, lead, body, crumbs: [['learn/', 'Learn'], [url, h1]], ld: [art(h1, desc, url)] }));
  learn.push([url, h1, desc]); sm.push([url, LEARN_DATE]);
}
{
  const big7 = bySize.slice(0, 7);
  lesson('tectonic-plates', 'What are tectonic plates? Explained with an interactive map', 'What are tectonic plates?',
    "Earth's outer shell is broken into tectonic plates that move a few centimetres a year. See all the plates, how big they are and how they move.",
    "Earth's rigid outer shell, the lithosphere, is broken into pieces called tectonic plates. They ride on hotter, slowly flowing rock in the mantle and move a few centimetres a year.",
    `<p><a class="cta" href="./#plates">See the plates on the globe</a><a class="cta alt" href="plates/">List of all plates</a></p>
<h2>How many plates are there?</h2>
<p>It depends on how small a piece you count. The PB2002 model used here has ${plates.length}: seven large plates cover most of the planet, and the rest are smaller plates and microplates squeezed between them. The seven largest:</p>
<div class="tw"><table><thead><tr><th>Plate</th><th class="n">Area</th><th class="n">Share of Earth</th></tr></thead><tbody>${big7.map(p => `<tr><td><a href="plates/${p.slug}/">${esc(p.title)}</a></td><td class="n">${area(p.area)}</td><td class="n">${(p.area / 510.07e6 * 100).toFixed(1)}%</td></tr>`).join('')}</tbody></table></div>
<h2>What happens at the edges?</h2>
<ul class="plain">
<li><b>Spreading ridges</b>: plates pull apart under the ocean and new seafloor forms in the gap. See <a href="learn/seafloor-age/">seafloor age</a>.</li>
<li><b>Subduction zones</b>: one plate sinks under another, making deep trenches, volcanoes and the strongest earthquakes. See <a href="learn/subduction-zones/">subduction zones</a>.</li>
<li><b>Collision zones</b>: two continents meet and neither sinks, so the crust piles up into mountains such as the Himalayas.</li>
<li><b>Transform faults</b>: plates slide past each other sideways, like the San Andreas Fault in California.</li>
</ul>
<p>That is why most earthquakes and volcanoes line up along plate edges. Turn on the Earthquakes and Plate edges layers on the <a href="./?l=quakes,bounds,cities">globe</a> to see it.</p>
<h2>Why do plates move?</h2>
<p>Mostly because old ocean plates are cold and heavy: where they sink into the mantle they pull the rest of the plate behind them ("slab pull"). Ridges pushing apart and slow flow in the mantle help too. Over hundreds of millions of years this moved the continents from <a href="learn/pangaea/">Pangaea</a> to today's map.</p>`);
}
{
  const ranked = plates.filter(p => p.speed && p.area > 1e6).sort((a, b) => b.speed.med - a.speed.med);
  lesson('how-fast-do-tectonic-plates-move', 'How fast do tectonic plates move? Speeds of every plate', 'How fast do tectonic plates move?',
    `Most tectonic plates move 10 to 100 mm a year. The fastest large plate here is the ${ranked[0].title} at about ${mm(ranked[0].speed.med)}. See every plate's speed.`,
    'Most plates move between about 1 and 10 centimetres a year, roughly as fast as fingernails grow. Over a human lifetime that adds up to a few metres.',
    `<p><a class="cta" href="./?v=plates&amp;l=arrows">See the motion arrows on the globe</a></p>
<h2>Speed of each plate (larger than 1 million km²)</h2>
<div class="tw"><table><thead><tr><th>Plate</th><th class="n">Typical speed</th><th class="n">Range across the plate</th><th>Heading</th></tr></thead><tbody>${ranked.map(p => `<tr><td><a href="plates/${p.slug}/">${esc(p.title)}</a></td><td class="n">${mm(p.speed.med)}</td><td class="n">${num(Math.round(p.speed.min))}–${num(Math.round(p.speed.max))} mm</td><td>${p.heading || 'varies (rotating)'}</td></tr>`).join('')}</tbody></table></div>
<h2>Why a range, and "against what"?</h2>
<p>A plate turns around a pole like a lid on a sphere, so points far from the pole move faster than points near it. That's why each plate has a range. These speeds are measured against the deep mantle (the Müller et al. 2019 model); speeds measured against a neighbouring plate, as GPS stations do, can be quite different. Tap any place on the <a href="./">globe</a> to see its own speed and direction.</p>`);
}
{
  const ex = [['London', 51.507, -0.128], ['New York', 40.713, -74.006], ['Toronto', 43.651, -79.383], ['Mumbai', 19.076, 72.878], ['Sydney', -33.869, 151.209], ['São Paulo', -23.551, -46.633], ['Tokyo', 35.68, 139.69], ['Cape Town', -33.925, 18.424]];
  lesson('pangaea', 'Pangaea map: where was my city 200 million years ago?', 'Pangaea: where was your city?',
    'See Pangaea, the supercontinent of 200 to 300 million years ago, on an interactive globe, and follow your own city back through time.',
    'About 300 to 200 million years ago almost all land was joined in one supercontinent, Pangaea, surrounded by one ocean, Panthalassa. Then it slowly split into the continents we know.',
    `<p><a class="cta" href="./?v=past&amp;t=240">Open the time machine at 240 million years ago</a></p>
<h2>Follow a city back in time</h2>
<p>Each link opens the time machine 200 million years ago with the city marked. Drag the slider or press Play to watch it travel to where it is today.</p>
<div class="cards">${ex.map(([n, lat, lon]) => `<a href="${globe({ v: 'past', t: 200, lat, lon, z: 1.6 })}">${esc(n)}<small>200 million years ago</small></a>`).join('')}</div>
<p>For any other place, search for it on the <a href="./">globe</a>, then switch View to Time machine.</p>
<h2>How Pangaea broke up</h2>
<ul class="plain">
<li><b>About 200 million years ago:</b> Pangaea starts to crack; the central Atlantic opens between North America and Africa.</li>
<li><b>About 140 million years ago:</b> Gondwana, the southern half, breaks apart; South America and Africa begin to separate.</li>
<li><b>About 100 to 80 million years ago:</b> the South Atlantic widens; India and Madagascar split, and India races north.</li>
<li><b>About 50 million years ago:</b> India hits Asia, starting the Himalayas; Australia pulls away from Antarctica.</li>
</ul>
<p class="note">Positions from the Müller et al. (2019) plate model via the GPlates Web Service. Land shapes are today's coastlines moved back in time; real ancient shorelines differed because sea level changed.</p>`);
}
{
  lesson('ring-of-fire', 'The Ring of Fire: map of Pacific volcanoes and earthquakes', 'The Ring of Fire',
    'The Ring of Fire is the chain of volcanoes and earthquake zones around the Pacific Ocean. See why it exists and explore it on an interactive globe.',
    'The Ring of Fire is a horseshoe of volcanoes, deep ocean trenches and earthquake zones around the Pacific Ocean, from New Zealand through Japan and Alaska down to the Andes.',
    `<p><a class="cta" href="${globe({ lat: 10, lon: -170, z: 1.2, l: 'volcanoes,quakes,bounds' })}">See it on the globe</a></p>
<h2>Why is there a ring?</h2>
<p>Around most of the Pacific, ocean plates are sinking under their neighbours at subduction zones. The sinking plate releases water as it heats up, which melts the rock above it and feeds chains of volcanoes. The plates grinding past each other also cause most of the world's largest earthquakes. The plates involved include the ${pl('PA')}, ${pl('NZ')}, ${pl('CO')}, ${pl('JF')} and ${pl('PS')}.</p>
<h2>See it for yourself</h2>
<ul class="plain">
<li><a href="${globe({ a: '-90,-22', b: '-58,-20', l: 'quakes' })}">Cut across the Andes</a> to see the sinking Nazca Plate traced by earthquakes down to about 600 km.</li>
<li><a href="${globe({ a: '128,38', b: '150,36', l: 'quakes' })}">Cut across Japan</a> to see the Pacific Plate diving under it.</li>
<li><a href="volcanoes-erupting-now/">Volcanoes erupting now</a>: many are on the Ring of Fire.</li>
<li><a href="earthquakes-today/">Earthquakes today</a>.</li>
</ul>`);
}
{
  lesson('subduction-zones', 'What is a subduction zone? Explained with real earthquake data', 'Subduction zones',
    'A subduction zone is where one tectonic plate sinks beneath another. See the sinking plate traced by real earthquakes in an interactive cross-section.',
    'A subduction zone is where one plate sinks beneath another into the mantle. It makes the deepest ocean trenches, chains of volcanoes and the most powerful earthquakes on Earth.',
    `<p><a class="cta" href="${globe({ a: '-90,-22', b: '-58,-20', l: 'quakes' })}">Open the Andes cross-section</a></p>
<h2>What you see in a cross-section</h2>
<p>Cut through a subduction zone and plot every earthquake by depth: they form a sloping band that starts at the trench and dips under the other plate, down to about 700 km. That band is the cold, sinking plate itself, breaking as it goes down. Away from subduction zones, almost all earthquakes are shallow.</p>
<h2>Where to look</h2>
<ul class="plain">
<li><b>Andes</b>: the ${pl('NZ')} sinks under the ${pl('SA')}.</li>
<li><b>Japan</b>: the ${pl('PA')} sinks under Japan.</li>
<li><b>Indonesia</b>: the ${pl('AU')} sinks under the ${pl('SU')}.</li>
<li><b>Cascadia</b> (Pacific Northwest): the ${pl('JF')} sinks under the ${pl('NA')}.</li>
</ul>
<p>Use "Draw your own" under "See inside the Earth" on the <a href="./">globe</a> to cut anywhere.</p>`);
}
{
  lesson('seafloor-age', 'Seafloor age map: how old is the ocean floor?', 'How old is the seafloor?',
    'Ocean floor forms at spreading ridges and gets older with distance from them. See a seafloor age map on an interactive globe.',
    'New ocean floor forms at spreading ridges, where plates pull apart and molten rock rises to fill the gap. It then moves away on both sides, so the seafloor gets older the farther it is from a ridge.',
    `<p><a class="cta" href="${globe({ lat: 0, lon: -30, z: 1.2, l: 'age,bounds' })}">See seafloor ages on the globe</a></p>
<h2>What the colours show</h2>
<p>On the globe's Seafloor age layer, yellow is young (formed in the last 10 million years, right next to ridges) and dark purple is the oldest (around 180 million years). The stripes are mirror images on both sides of each ridge, which is one of the key pieces of evidence for plate tectonics.</p>
<h2>Why is there no very old seafloor?</h2>
<p>Ocean floor doesn't last: as it ages it cools, becomes denser, and eventually sinks back into the mantle at <a href="learn/subduction-zones/">subduction zones</a>. The oldest large areas, in the western Pacific, are about 180 million years old, far younger than the oldest continental rocks (about 4 billion years).</p>
<p class="note">Seafloor ages: Müller et al. (2019) age grid, resampled to 0.3°.</p>`);
}
{
  const url = 'learn/';
  const body = `<div class="cards">${learn.map(([u, h, d]) => `<a href="${u}">${esc(h)}<small>${esc(d)}</small></a>`).join('')}</div>
<p>Each page links into the interactive <a href="./">globe</a>, where you can tap any place for its plate, speed and nearby earthquakes and volcanoes.</p>`;
  out.set(url + 'index.html', page({ url, section: url, title: 'Learn plate tectonics: plates, earthquakes, volcanoes and Pangaea | Tectonica', desc: 'Short, clear explanations of plate tectonics for students, teachers and anyone curious, each linked to an interactive globe with real data.', h1: 'Learn plate tectonics', lead: 'Short explanations with real data, each linked to the interactive globe.', body, crumbs: [[url, 'Learn']], ld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Learn plate tectonics', url: SITE + url }] }));
  sm.push([url, LEARN_DATE]);
}

/* ---------- sitemap ---------- */
const smAll = [['', dataDate], ['methodology.html', LEARN_DATE], ...sm];
out.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${smAll.map(([u, d]) => `  <url><loc>${SITE}${u}</loc><lastmod>${d}</lastmod></url>`).join('\n')}
</urlset>
`);

/* ---------- write or check ---------- */
const check = process.argv.includes('--check');
const DIRS = ['plates', 'learn', 'today', 'earthquakes-today', 'volcanoes-erupting-now'];
const existing = new Set();
for (const d of DIRS) { const walk = p => { if (!fs.existsSync(p)) return; for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isDirectory()) walk(q); else existing.add(path.relative(ROOT, q).split(path.sep).join('/')); } }; walk(path.join(ROOT, d)); }
const stale = [];
for (const [rel, html] of out) {
  const abs = path.join(ROOT, rel), cur = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null;
  existing.delete(rel);
  if (cur !== html) { stale.push(rel); if (!check) { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, html); } }
}
for (const rel of existing) { stale.push(rel + ' (no longer generated)'); if (!check) fs.unlinkSync(path.join(ROOT, rel)); }
if (check) {
  if (stale.length) { console.log(`pages are out of date with the data (${stale.length}, e.g. ${stale.slice(0, 3).join(', ')}). Run: node tools/build_pages.js`); process.exit(1); }
  console.log(`pages: ${out.size - 1} up to date`);
} else console.log(`pages: ${out.size - 1} pages and sitemap.xml; ${stale.length} changed`);
