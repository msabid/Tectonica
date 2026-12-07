#!/usr/bin/env node
/* Repeatable performance and privacy benchmark for the site, run in headless Chromium.
 * Usage: node tools/bench.js [--runs 3] [--json out.json]
 * Measures, on a local server:
 *   - requests the page tries to make to other servers while starting (blocked, then counted by host)
 *   - bytes loaded from the site itself until the globe is ready
 *   - time until the globe is ready (median of runs)
 *   - main-thread CPU time over 5 s while idle with the volcano layer on (pulsing eruptions)
 *   - main-thread CPU time over 5 s while spinning but scrolled out of view
 * Outside servers are blocked so the numbers do not depend on the network. */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const runs = +(args[args.indexOf('--runs') + 1] || 3) || 3;
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };

function serve() {
  return new Promise(res => {
    const s = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    }).listen(0, () => res(s));
  });
}
const median = a => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };

async function cpuOver(page, cdp, ms) {
  const get = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const a = await get(); await page.waitForTimeout(ms); const b = await get();
  return Math.round((b.TaskDuration - a.TaskDuration) * 1000);
}

(async () => {
  const srv = await serve(); const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const out = { date: new Date().toISOString(), runs, ready_ms: [], own_kb: [], outside: {}, cpu_idle_volcanoes_ms: [], cpu_offscreen_spin_ms: [] };
  for (let r = 0; r < runs; r++) {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
    const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable');
    let own = 0; const outside = {};
    await page.route('**/*', route => {
      const u = new URL(route.request().url());
      if (u.origin + '/' === base) return route.continue();
      outside[u.host] = (outside[u.host] || 0) + 1; return route.abort();
    });
    page.on('response', async rsp => { if (rsp.url().startsWith(base)) { try { own += (await rsp.body()).length; } catch (e) {} } });
    const t0 = Date.now();
    await page.goto(base);
    await page.waitForFunction(() => window.__tecReady === true, null, { timeout: 60000 });
    out.ready_ms.push(Date.now() - t0);
    await page.waitForTimeout(1500);
    out.own_kb.push(Math.round(own / 1024));
    if (r === 0) out.outside = outside;
    // idle with volcano layer on, spin paused
    await page.click('#zspin');
    await page.click('#layBtn'); await page.click('[data-l="volcanoes"]');
    await page.waitForTimeout(1500);
    out.cpu_idle_volcanoes_ms.push(await cpuOver(page, cdp, 5000));
    await page.click('[data-l="volcanoes"]');
    // spinning, scrolled out of view
    await page.click('#zspin');
    await page.evaluate(() => { document.body.style.paddingBottom = '3000px'; window.scrollTo(0, 2600); });
    await page.waitForTimeout(800);
    out.cpu_offscreen_spin_ms.push(await cpuOver(page, cdp, 5000));
    await ctx.close();
  }
  await browser.close(); srv.close();
  const summary = { date: out.date, runs, ready_ms_median: median(out.ready_ms), own_kb_median: median(out.own_kb), outside_requests_at_start: out.outside,
    cpu_ms_per_5s_idle_volcanoes: median(out.cpu_idle_volcanoes_ms), cpu_ms_per_5s_offscreen_spin: median(out.cpu_offscreen_spin_ms), raw: out };
  console.log(JSON.stringify(summary, null, 2));
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(summary, null, 2) + '\n');
})().catch(e => { console.error(e); process.exit(1); });
