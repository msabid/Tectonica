/* Live updates for the reading pages. The page is complete without this script (a saved copy written by the data job);
   this replaces the saved copy with the latest from USGS while the page is open: earthquakes every 5 minutes,
   US volcano alert levels every 15 minutes. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const QFEED = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_month.geojson';
  const HANS = 'https://volcanoes.usgs.gov/hans-public/api/volcano/getElevatedVolcanoes';
  const base = document.baseURI;
  const when = t => new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  const magClass = m => m >= 7 ? 'mag m7' : m >= 6 ? 'mag m6' : m >= 5 ? 'mag m5' : 'mag';
  const ALERT = { RED: '#ff5a5f', ORANGE: '#ff9f43', YELLOW: '#ffe14d', GREEN: '#7bd88f' };
  function get(url) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000);
    return fetch(url, { cache: 'no-cache', signal: ac.signal }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).finally(() => clearTimeout(to));
  }

  function quakes() {
    const body = $('qBody'), dsum = $('dSum'); if (!body && !dsum) return;
    get(QFEED).then(j => {
      const now = Date.now(), qs = (j.features || []).map(f => ({ lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], depth: f.geometry.coordinates[2], mag: f.properties.mag, time: f.properties.time, place: f.properties.place, url: f.properties.url, tsu: f.properties.tsunami === 1 }))
        .filter(q => Number.isFinite(q.mag) && Number.isFinite(q.time)).sort((a, b) => b.time - a.time);
      const day = qs.filter(q => now - q.time < 864e5), week = qs.filter(q => now - q.time < 7 * 864e5);
      const big = week.reduce((m, q) => !m || q.mag > m.mag ? q : m, null);
      if ($('sDay')) $('sDay').textContent = day.length;
      if ($('sWeek')) $('sWeek').textContent = week.length;
      if ($('sMonth')) $('sMonth').textContent = qs.length;
      if ($('sBig') && big) { $('sBig').textContent = 'M' + big.mag.toFixed(1); $('sBigWhere').textContent = big.place || ''; }
      if (dsum) digest(qs, now);
      if (body) body.innerHTML = qs.slice(0, 25).map(q => `<tr><td><span class="${magClass(q.mag)}">M${q.mag.toFixed(1)}</span></td><td>${esc(q.place || '')}</td><td class="n">${esc(when(q.time))}</td><td class="n">${Math.round(q.depth)} km</td><td><a href="${esc(new URL(`./?lat=${q.lat.toFixed(3)}&lon=${q.lon.toFixed(3)}&z=5&l=quakes,cities,night`, base))}">Globe</a>${/^https:\/\/earthquake\.usgs\.gov\//.test(q.url || '') ? ` · <a href="${esc(q.url)}" rel="noopener">USGS</a>` : ''}</td></tr>`).join('');
      $('qStamp').innerHTML = `<b>Live from USGS</b>, updated ${esc(when(j.metadata && j.metadata.generated || now))}. Times are in your time zone.`;
    }).catch(() => { const s = $('qStamp'); if (s && !s.dataset.failed) { s.dataset.failed = 1; s.textContent += " Couldn't reach USGS just now; showing the saved copy."; } });
  }

  /* "Earth in the last 24 hours" (today/): the same wording as tools/build_pages.js, from the live feed */
  function digest(qs, now) {
    const day = qs.filter(q => now - q.time < 864e5), avg = qs.length / 30, n = day.length;
    const cmp = n > avg * 1.3 ? 'more than' : n < avg * 0.7 ? 'fewer than' : 'close to';
    const top = day.slice().sort((a, b) => b.mag - a.mag || b.time - a.time).slice(0, 5), big = top[0], n6 = day.filter(q => q.mag >= 6).length;
    const globe = q => esc(new URL(`./?lat=${q.lat.toFixed(3)}&lon=${q.lon.toFixed(3)}&z=5&l=quakes,cities,night`, base));
    $('dSum').innerHTML = n
      ? `In the past 24 hours, ${n} earthquake${n === 1 ? '' : 's'} of magnitude 4.5 or more ${n === 1 ? 'was' : 'were'} recorded worldwide, ${cmp} the average of ${avg.toFixed(1)} a day over the past 30 days. The strongest was magnitude ${big.mag.toFixed(1)}, ${esc(big.place || '')}, ${Math.round(big.depth)} km deep.${n6 ? ` ${n6 === 1 ? 'One was' : n6 + ' were'} magnitude 6 or stronger, strong enough to cause damage near the epicentre.` : ' None reached magnitude 6.'}`
      : `No earthquakes of magnitude 4.5 or more were recorded worldwide in the past 24 hours. The average over the past 30 days is ${avg.toFixed(1)} a day.`;
    if ($('dTop')) $('dTop').innerHTML = top.map(q => `<li><span class="${magClass(q.mag)}">M${q.mag.toFixed(1)}</span> <b>${esc(q.place || '')}</b>, ${esc(when(q.time))}, ${Math.round(q.depth)} km deep · <a href="${globe(q)}">Globe</a>${/^https:\/\/earthquake\.usgs\.gov\//.test(q.url || '') ? ` · <a href="${esc(q.url)}" rel="noopener">USGS</a>` : ''}</li>`).join('');
    const ts = day.filter(q => q.tsu).length;
    if ($('dTsu')) $('dTsu').innerHTML = (ts ? `USGS marked ${ts} of these as in an ocean region where a tsunami centre checks for tsunamis. That flag does not mean a tsunami happened. ` : '') + 'For tsunami alerts, check <a href="https://www.tsunami.gov/" rel="noopener">tsunami.gov</a> or your national warning centre.';
  }

  function alerts() {
    const ul = $('usAlerts'); if (!ul) return;
    get(HANS).then(j => {
      if (!Array.isArray(j)) throw new Error('format');
      const rows = j.filter(h => h && h.volcano_name).sort((a, b) => (b.sent_unixtime || 0) - (a.sent_unixtime || 0));
      ul.innerHTML = rows.length ? rows.map(h => { const c = String(h.color_code || '').toUpperCase(), ok = /^https:\/\/volcanoes\.usgs\.gov\//.test(h.notice_url || '');
        return `<li><span class="badge" style="background:${ALERT[c] || '#c9d3e0'}">${esc(String(h.alert_level || c).toLowerCase())}</span> <b>${esc(h.volcano_name)}</b> (${esc(h.obs_fullname || '')})${h.sent_unixtime ? ', latest notice ' + esc(when(h.sent_unixtime * 1000)) : ''}${ok ? ` · <a href="${esc(h.notice_url)}" rel="noopener">notice</a>` : ''}</li>`; }).join('')
        : '<li>No US volcano is on a raised alert level right now.</li>';
      $('aStamp').innerHTML = '<b>Live from the USGS volcano observatories.</b>';
    }).catch(() => { $('aStamp').textContent = "Couldn't reach the USGS alert service just now. See volcanoes.usgs.gov."; });
  }

  function tick() { if (!document.hidden) quakes(); }
  quakes(); alerts();
  setInterval(tick, 5 * 60e3);
  setInterval(() => { if (!document.hidden) alerts(); }, 15 * 60e3);
})();
