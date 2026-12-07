/* Tectonica helpers with no DOM or drawing: link parsing and building, CSV export, official-agency lookup,
 * and plate-speed confidence text. Loaded as a plain script (window.TecLib) and by the Node unit tests. */
(function (root) {
  'use strict';
  const VIEWS = ['earth', 'plates', 'past'];
  const LAYERS = ['night', 'nightP', 'cities', 'quakes', 'volcanoes', 'bounds', 'age', 'arrows'];
  const MINK = 0.8, MAXK = 25;

  const num = v => (v != null && String(v).trim() !== '' ? Number(v) : NaN);
  const okPoint = (lon, lat) => isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  function arcDeg(a, b) {
    const r = Math.PI / 180, s = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2;
    return 2 * Math.asin(Math.min(1, Math.sqrt(s))) / r;
  }
  function pointParam(v) {
    if (v == null) return null;
    const m = String(v).split(',');
    if (m.length !== 2) return null;
    const lon = num(m[0]), lat = num(m[1]);
    return okPoint(lon, lat) ? [lon, lat] : null;
  }

  /* Read a shareable link. Everything is optional; anything malformed is dropped and reported in `bad`.
   *   v=earth|plates|past   lat, lon, z   t=0..240 (million years ago)   a=lon,lat & b=lon,lat (a cross-section)
   *   l=comma-separated layer names that are switched on */
  function parseLink(search) {
    const q = new URLSearchParams(search || '');
    const out = { view: null, place: null, z: null, t: null, cut: null, layers: null, bad: [] };
    if (q.has('v')) { if (VIEWS.includes(q.get('v'))) out.view = q.get('v'); else out.bad.push('v'); }
    if (q.has('lat') || q.has('lon')) {
      const lat = num(q.get('lat')), lon = num(q.get('lon'));
      if (okPoint(lon, lat)) out.place = [lon, lat]; else out.bad.push('place');
    }
    if (q.has('z')) { const z = num(q.get('z')); if (isFinite(z)) out.z = Math.max(MINK, Math.min(MAXK, z)); else out.bad.push('z'); }
    if (q.has('t')) { const t = num(q.get('t')); if (isFinite(t) && t >= 0 && t <= 240) out.t = Math.round(t); else out.bad.push('t'); }
    if (q.has('a') || q.has('b')) {
      const a = pointParam(q.get('a')), b = pointParam(q.get('b'));
      // the two ends must differ, must not be (nearly) opposite each other (the great circle would be undefined),
      // and a cut belongs to the Earth or Plates view, not the time machine
      if (a && b && (a[0] !== b[0] || a[1] !== b[1]) && arcDeg(a, b) <= 170 && out.view !== 'past') out.cut = [a, b]; else out.bad.push('cut');
    }
    if (q.has('l')) {
      const names = String(q.get('l')).split(',').map(s => s.trim()).filter(Boolean);
      out.layers = names.filter(n => LAYERS.includes(n));
      if (out.layers.length !== names.length) out.bad.push('l');
    }
    return out;
  }

  const r3 = x => (Math.round(x * 1000) / 1000).toString();
  /* Build a shareable link from the current state. Only what differs from the defaults is written. */
  function buildLink(base, st) {
    const u = new URL(String(base).split('#')[0].split('?')[0]);
    if (st.view && st.view !== 'earth') u.searchParams.set('v', st.view);
    if (st.place) { u.searchParams.set('lat', r3(st.place[1])); u.searchParams.set('lon', r3(st.place[0])); }
    if (st.z != null) u.searchParams.set('z', (Math.round(st.z * 10) / 10).toString());
    if (st.t != null && st.view === 'past') u.searchParams.set('t', String(Math.round(st.t)));
    if (st.cut) { u.searchParams.set('a', r3(st.cut[0][0]) + ',' + r3(st.cut[0][1])); u.searchParams.set('b', r3(st.cut[1][0]) + ',' + r3(st.cut[1][1])); }
    if (st.layers && st.layers.length) u.searchParams.set('l', st.layers.filter(n => LAYERS.includes(n)).join(','));
    return u.toString();
  }

  /* CSV that opens safely in spreadsheets: quotes where needed, and text that starts like a formula is prefixed with '. */
  function csvCell(v) {
    if (v == null) return '';
    if (typeof v === 'number') return isFinite(v) ? String(v) : '';
    let s = String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCSV(header, rows, notes) {
    const lines = (notes || []).map(n => '# ' + String(n).replace(/[\r\n]+/g, ' '));
    lines.push(header.map(csvCell).join(','));
    for (const r of rows) lines.push(r.map(csvCell).join(','));
    return lines.join('\r\n') + '\r\n';
  }

  /* Official national earthquake and volcano services, checked 2026-12-07 (see methodology.html). Where a country is not
   * listed, the global services are shown. These are links only: Tectonica does not repeat their alerts. */
  const GLOBAL = [['USGS earthquakes', 'https://earthquake.usgs.gov/'], ['EMSC', 'https://www.emsc-csem.org/']];
  const AGENCY = {
    'Japan': ['Japan Meteorological Agency', 'https://www.jma.go.jp/jma/indexe.html'],
    'Philippines': ['PHIVOLCS', 'https://www.phivolcs.dost.gov.ph/'],
    'Indonesia': ['BMKG', 'https://www.bmkg.go.id/'],
    'Chile': ['Centro Sismológico Nacional', 'https://www.csn.uchile.cl/'],
    'Peru': ['Instituto Geofísico del Perú', 'https://www.gob.pe/igp'],
    'New Zealand': ['GeoNet', 'https://www.geonet.org.nz/'],
    'Italy': ['INGV', 'https://www.ingv.it/'],
    'Turkey': ['AFAD', 'https://deprem.afad.gov.tr/'],
    'Mexico': ['Servicio Sismológico Nacional', 'http://www.ssn.unam.mx/'],
    'Taiwan': ['Central Weather Administration', 'https://www.cwa.gov.tw/'],
    'Ecuador': ['Instituto Geofísico (IG-EPN)', 'https://www.igepn.edu.ec/'],
    'Argentina': ['INPRES', 'https://www.inpres.gob.ar/'],
    'Colombia': ['Servicio Geológico Colombiano', 'https://www.sgc.gov.co/'],
    'Australia': ['Geoscience Australia', 'https://earthquakes.ga.gov.au/'],
    'Canada': ['Earthquakes Canada', 'https://earthquakescanada.nrcan.gc.ca/'],
    'China': ['China Earthquake Networks Center', 'https://www.ceic.ac.cn/'],
    'Iceland': ['Icelandic Met Office', 'https://www.vedur.is/'],
    'Greece': ['National Observatory of Athens', 'https://www.gein.noa.gr/'],
    'South Korea': ['Korea Meteorological Administration', 'https://www.weather.go.kr/w/earthquake-volcano/search/korea.do'],
    'Switzerland': ['Swiss Seismological Service', 'https://www.seismo.ethz.ch/'],
    'Costa Rica': ['OVSICORI', 'https://www.ovsicori.una.ac.cr/'],
    'Guatemala': ['INSIVUMEH', 'https://insivumeh.gob.gt/'],
    'El Salvador': ['MARN Observatorio', 'https://www.snet.gob.sv/'],
    'United Kingdom': ['British Geological Survey', 'https://www.bgs.ac.uk/'],
    'Spain': ['Instituto Geográfico Nacional', 'https://www.ign.es/'],
    'Portugal': ['IPMA', 'https://www.ipma.pt/'],
    'United States': ['USGS', 'https://earthquake.usgs.gov/']
  };
  const UWI = ['UWI Seismic Research Centre', 'https://uwiseismic.com/'];
  ['Trinidad and Tobago', 'Barbados', 'Grenada', 'Saint Lucia', 'Dominica', 'Saint Vincent and the Grenadines', 'Antigua and Barbuda', 'Saint Kitts and Nevis', 'Montserrat'].forEach(c => { AGENCY[c] = UWI; });
  const ALIAS = { 'United States of America': 'United States', 'Türkiye': 'Turkey', 'Republic of Korea': 'South Korea', 'Korea, Republic of': 'South Korea',
    'St. Kitts and Nevis': 'Saint Kitts and Nevis', 'St Kitts and Nevis': 'Saint Kitts and Nevis', 'St. Lucia': 'Saint Lucia', 'St Lucia': 'Saint Lucia',
    'St. Vin. and Gren.': 'Saint Vincent and the Grenadines', 'St Vincent and the Grenadines': 'Saint Vincent and the Grenadines', 'Antigua and Barb.': 'Antigua and Barbuda', 'Trinidad and Tobago': 'Trinidad and Tobago' };
  const national = country => AGENCY[ALIAS[country] || country] || null;
  function agenciesFor(country) {
    const a = national(country);
    const list = a ? [a] : [];
    for (const g of GLOBAL) if (!list.some(x => x[1] === g[1])) list.push(g);
    return list.map(([name, url]) => ({ name, url }));
  }

  /* What kind of estimate is a plate speed? From the per-plate rotation fit in data/euler.json: [wx, wy, wz, samples, rms].
   * The misfit only says how well one rotation reproduces the model's own velocities; it is NOT the accuracy of the speed
   * (the model itself can differ from GPS measurements by several mm per year). So the text reports how the number was made. */
  function speedConfidence(fit, speedMm, fmt) {
    fmt = fmt || (mm => mm + ' mm per year');
    if (!fit) return { level: 'rough', text: 'Rough model estimate: this plate has no fitted rotation, so the speed is read from the nearest model grid point.' };
    const n = fit[3], rms = fit[4];
    const rel = speedMm > 0 ? rms / speedMm : Infinity;
    const level = n >= 30 && rel <= 0.25 ? 'good' : n >= 10 && rel <= 0.6 ? 'fair' : 'rough';
    const how = level === 'rough' && n < 10 ? `from a rotation fitted to only ${n} model points` : `from a rotation fitted to ${n} model points, matching them within ${rms < 0.5 ? 'less than ' + fmt(0.5) : '±' + fmt(rms)}`;
    const word = { good: 'Model estimate', fair: 'Approximate model estimate', rough: 'Rough model estimate' }[level];
    return { level, text: `${word}, ${how}. Measured GPS speeds can differ by a few mm per year.` };
  }

  const L = { VIEWS, LAYERS, MAXK, arcDeg, parseLink, buildLink, csvCell, toCSV, agenciesFor, national, AGENCY, speedConfidence };
  if (typeof module !== 'undefined' && module.exports) module.exports = L; else root.TecLib = L;
})(typeof self !== 'undefined' ? self : this);
