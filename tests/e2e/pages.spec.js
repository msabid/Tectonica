// Reading pages built by tools/build_pages.js: plates, earthquakes today, volcanoes now, learn, sitemap.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const fs = require('fs');

const LIVE = /earthquake\.usgs\.gov\/earthquakes\/feed/;
const HANS = /volcanoes\.usgs\.gov\/hans-public\/api/;
const NOW = Date.now();
const feed = qs => ({ type: 'FeatureCollection', metadata: { generated: NOW }, features: qs.map(([lon, lat, depth, mag, time, place, tsunami = 0]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat, depth] }, properties: { mag, time, place, tsunami, url: 'https://earthquake.usgs.gov/earthquakes/eventpage/test1' } })) });
const SITE = 'https://msabid.github.io/Tectonica/';
const pages = fs.readFileSync('sitemap.xml', 'utf8').match(/<loc>[^<]+<\/loc>/g).map(l => l.slice(5, -6).replace(SITE, '/'));

test.beforeEach(async ({ page }) => {
  await page.route(LIVE, r => r.fulfill({ json: feed([[142.37, 38.3, 24, 6.1, NOW - 3600e3, 'test quake off Honshu, Japan', 1], [-70, -20, 30, 5.2, NOW - 30 * 3600e3, 'test quake off Chile']]) }));
  await page.route(HANS, r => r.fulfill({ json: [{ volcano_name: 'Kilauea', obs_fullname: 'Hawaiian Volcano Observatory', color_code: 'ORANGE', alert_level: 'WATCH', sent_unixtime: Math.round(NOW / 1000) - 7200, notice_url: 'https://volcanoes.usgs.gov/hans-public/notice/test' }] }));
  await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); });
});

test('the sitemap lists every reading page, and each one exists with a title, description and canonical link', async ({ request }) => {
  expect(pages.length).toBeGreaterThan(60);
  for (const p of pages) {
    const r = await request.get(p); expect(r.status(), p).toBe(200);
    const html = await r.text();
    expect(html, p).toMatch(/<title>[^<]{10,}<\/title>/);
    expect(html, p).toMatch(/<meta name="description" content="[^"]{50,}"/);
    expect(html, p).toContain(`<link rel="canonical" href="${SITE}${p.slice(1)}"`);
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  }
});

test('links inside the reading pages all lead somewhere', async ({ page, request }) => {
  const seen = new Set();
  for (const p of ['/today/', '/plates/', '/plates/pacific/', '/earthquakes-today/', '/volcanoes-erupting-now/', '/learn/', '/learn/ring-of-fire/']) {
    await page.goto(p);
    const hrefs = await page.$$eval('a[href]', as => as.map(a => a.href).filter(h => h.startsWith(location.origin)));
    for (const h of hrefs) { const u = h.split('#')[0]; if (seen.has(u)) continue; seen.add(u); expect((await request.get(u)).status(), `${u} (from ${p})`).toBe(200); }
  }
  expect(seen.size).toBeGreaterThan(40);
});

test('a plate page shows its facts from the data and opens the globe on that plate', async ({ page }) => {
  await page.goto('/plates/nazca/');
  await expect(page.locator('h1')).toHaveText('The Nazca Plate');
  await expect(page.locator('.stats')).toContainText('million km²');
  await expect(page.locator('table').first()).toContainText('Subduction zones');
  await expect(page.locator('a', { hasText: 'South America Plate' }).first()).toHaveAttribute('href', 'plates/south-america/');
  await page.click('text=See the Nazca Plate on the globe');
  await expect(page.locator('#status')).toBeHidden({ timeout: 30000 });
  await expect(page.locator('#modeLbl')).toHaveText('Plates');
  expect(await page.evaluate(() => window.__csp)).toEqual([]);
});

test('earthquakes today replaces the saved copy with the live USGS list', async ({ page }) => {
  await page.goto('/earthquakes-today/');
  await expect(page.locator('#qStamp')).toContainText('Live from USGS');
  await expect(page.locator('#qBody tr')).toHaveCount(2);
  await expect(page.locator('#qBody tr').first()).toContainText('test quake off Honshu');
  await expect(page.locator('#sDay')).toHaveText('1');
  await expect(page.locator('#sWeek')).toHaveText('2');
  await expect(page.locator('#sBig')).toHaveText('M6.1');
  expect(await page.evaluate(() => window.__csp)).toEqual([]);
});

test('earthquakes today still shows the saved copy when USGS is unreachable', async ({ page }) => {
  await page.unroute(LIVE); await page.route(LIVE, r => r.abort());
  await page.goto('/earthquakes-today/');
  await expect(page.locator('#qStamp')).toContainText('showing the saved copy');
  expect(await page.locator('#qBody tr').count()).toBeGreaterThan(5);
});

test('the last-24-hours page rewrites its summary from the live feeds', async ({ page }) => {
  await page.goto('/today/');
  await expect(page.locator('#qStamp')).toContainText('Live from USGS');
  // one quake in the past day (the other is 30 h old); the feed holds 2 over 30 days
  await expect(page.locator('#dSum')).toContainText('In the past 24 hours, 1 earthquake of magnitude 4.5 or more was recorded worldwide');
  await expect(page.locator('#dSum')).toContainText('average of 0.1 a day');
  await expect(page.locator('#dSum')).toContainText('The strongest was magnitude 6.1, test quake off Honshu, Japan, 24 km deep. One was magnitude 6 or stronger');
  await expect(page.locator('#dTop li')).toHaveCount(1);
  await expect(page.locator('#dTsu')).toContainText('USGS marked 1 of these');
  await expect(page.locator('#dTsu')).toContainText('does not mean a tsunami happened');
  await expect(page.locator('#usAlerts')).toContainText('Kilauea');
  await expect(page.locator('header nav a[aria-current="page"]')).toHaveText('Today');
  expect(await page.evaluate(() => window.__csp)).toEqual([]);
});

test('the last-24-hours page keeps its saved summary when USGS is unreachable', async ({ page }) => {
  await page.unroute(LIVE); await page.route(LIVE, r => r.abort());
  await page.goto('/today/');
  await expect(page.locator('#qStamp')).toContainText('showing the saved copy');
  await expect(page.locator('#dSum')).toContainText(/In the 24 hours to \d+ \w+ \d{4}|No earthquakes of magnitude 4\.5/);
  await expect(page.locator('#dTsu')).not.toContainText('USGS marked');
});

test('volcanoes now lists the eruption list and live US alerts', async ({ page }) => {
  await page.goto('/volcanoes-erupting-now/');
  await expect(page.locator('#usAlerts')).toContainText('Kilauea');
  await expect(page.locator('#usAlerts .badge')).toHaveText('watch');
  expect(await page.locator('table tbody tr').count()).toBeGreaterThan(10);
});

for (const p of ['/today/', '/plates/pacific/', '/earthquakes-today/', '/learn/pangaea/', '/plates/']) {
  test(`no serious accessibility problems (axe): ${p}`, async ({ page }) => {
    await page.goto(p);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(r.violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => v.id + ': ' + v.nodes.length)).toEqual([]);
  });
}

test('reading pages fit a phone screen without sideways scrolling', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  for (const p of ['/today/', '/plates/pacific/', '/earthquakes-today/', '/learn/']) {
    await page.goto(p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), p).toBe(true);
  }
  await page.close();
});
