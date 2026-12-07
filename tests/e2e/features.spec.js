// Browser tests for trust, sharing, export, accessibility and security features.
// USGS is replaced with fixed responses so results are the same every run.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const fs = require('fs');

const LIVE = /earthquake\.usgs\.gov\/earthquakes\/feed/;
const QUAKE = [142.37, 38.3, 24, 6.1, Date.now() - 3600e3, 'test quake off Honshu, Japan', 'https://earthquake.usgs.gov/earthquakes/eventpage/test0001'];
const feed = qs => ({ type: 'FeatureCollection', metadata: { generated: Date.now() },
  features: qs.map(([lon, lat, depth, mag, time, place, url]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat, depth] }, properties: { mag, time, place, url } })) });

test.beforeEach(async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.route(LIVE, r => r.fulfill({ json: feed([QUAKE]) }));
  await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); });
});
async function ready(page) { await expect(page.locator('#status')).toBeHidden({ timeout: 30000 }); }
async function noCSP(page) { expect(await page.evaluate(() => window.__csp)).toEqual([]); }
async function search(page, text) { await page.fill('#q', text); await expect(page.locator('#res button').first()).toBeVisible(); await page.keyboard.press('Enter'); }

test('the security policy blocks nothing the site needs, and fonts come from the site', async ({ page }) => {
  await page.goto('/?l=quakes,volcanoes,cities,night');
  await ready(page);
  await search(page, 'Tokyo');
  await page.click('[data-pre="andes"]');
  await expect(page.locator('#sInterp')).toBeVisible({ timeout: 20000 });
  await page.click('#modeBtn'); await page.click('[data-v="past"]');
  await expect(page.locator('#tLabel')).toBeVisible();
  await noCSP(page);
  expect(await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px Inter') && [...document.fonts].some(f => f.family.replace(/"/g, '') === 'Inter' && f.status === 'loaded'); })).toBe(true);
});

test('a place card links to the national service and says it is not a warning service', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await search(page, 'Tokyo');
  await expect(page.locator('#iOff')).toContainText('Not a warning service');
  await expect(page.locator('#iOff a', { hasText: 'Japan Meteorological Agency' })).toHaveAttribute('href', 'https://www.jma.go.jp/jma/indexe.html');
  await expect(page.locator('#iOff a', { hasText: 'EMSC' })).toBeVisible();
});

test('an earthquake card links to its USGS page and the national service', async ({ page }) => {
  await page.goto(`/?lat=${QUAKE[1]}&lon=${QUAKE[0]}&z=6&l=quakes`); await ready(page);
  await expect(page.locator('#dnote')).toContainText('live from USGS');
  await page.waitForTimeout(1600); // fly-to animation
  const box = await page.locator('#cv').boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('#iTitle')).toContainText('Magnitude 6.1');
  await expect(page.locator('#iOff a', { hasText: 'USGS page for this earthquake' })).toHaveAttribute('href', QUAKE[6]);
  await expect(page.locator('#iOff')).toContainText('Japan Meteorological Agency');
});

test('a plate speed says how sure it is', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await search(page, 'Madrid');
  await expect(page.locator('#f1')).toContainText(/(Model estimate|Approximate model estimate|Rough model estimate), /);
});

test('the Andes cut names the overriding plate, not the sinking plate twice (F61)', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.click('[data-pre="andes"]');
  const t = page.locator('#sInterp');
  await expect(t).toContainText('Nazca plate sinking under the', { timeout: 20000 });
  await expect(t).not.toContainText('Nazca plate sinking under the Nazca');
});

test('a cross-section link opens the cut, and copying gives the same link back', async ({ page }) => {
  await page.goto('/?a=-90,-22&b=-58,-20&l=quakes'); await ready(page);
  await expect(page.locator('#sTitle')).toContainText('Cross-section', { timeout: 20000 });
  await expect(page.locator('#sSub')).toContainText('earthquakes plotted');
  await page.click('#copyCut');
  const u = new URL(await page.evaluate(() => navigator.clipboard.readText()));
  expect(u.searchParams.get('a')).toBe('-90,-22');
  expect(u.searchParams.get('b')).toBe('-58,-20');
  expect(u.searchParams.get('l')).toContain('quakes');
});

test('the cross-section downloads as CSV with provenance, and as a standalone SVG', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.click('[data-pre="japan"]');
  await expect(page.locator('#sSub')).toContainText('earthquakes plotted', { timeout: 20000 });
  const n = +(await page.locator('#sSub').textContent()).match(/(\d+) earthquakes plotted/)[1];
  const [csv] = await Promise.all([page.waitForEvent('download'), page.click('#dlCsv')]);
  const text = fs.readFileSync(await csv.path(), 'utf8').split('\r\n').filter(Boolean);
  expect(csv.suggestedFilename()).toMatch(/^tectonica-cross-section-\d{4}-\d\d-\d\d\.csv$/);
  // the header is the first line, so spreadsheets and data tools read it as-is; provenance is in the last two columns
  expect(text[0]).toBe('distance_from_A_km,offset_from_line_km,latitude,longitude,depth_km,magnitude,source,tectonica_link');
  expect(text.length - 1).toBe(n);
  expect(text[1]).toContain('USGS ANSS ComCat');
  expect(text[1]).toMatch(/a=128%2C38|a=128,38/);
  const [svg] = await Promise.all([page.waitForEvent('download'), page.click('#dlSvg')]);
  const s = fs.readFileSync(await svg.path(), 'utf8');
  expect(s.startsWith('<?xml')).toBe(true);
  expect(s).toContain('xmlns="http://www.w3.org/2000/svg"');
  expect(s).toContain('USGS ANSS ComCat');
  expect(s).toMatch(/<svg[^>]*><rect[^>]*fill="#0f1a2b"/);
});

test('the earthquake layer downloads as CSV', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.click('#layBtn'); await page.click('[data-l=quakes]');
  await expect(page.locator('#dlQuakes')).toBeVisible();
  const [d] = await Promise.all([page.waitForEvent('download'), page.click('#dlQuakes')]);
  const rows = fs.readFileSync(await d.path(), 'utf8').split('\r\n').filter(l => l && !l.startsWith('#'));
  expect(rows[0]).toBe('time_utc,latitude,longitude,depth_km,magnitude,place,usgs_page');
  expect(rows[1]).toContain(',38.3,142.37,24,6.1,"test quake off Honshu, Japan",https://earthquake.usgs.gov/earthquakes/eventpage/test0001');
});

test('a time-machine link opens that moment, and copying keeps it', async ({ page }) => {
  await page.goto('/?v=past&t=200'); await ready(page);
  await expect(page.locator('#tLabel')).toContainText('200');
  await expect(page.locator('#tr')).toHaveValue('40');
  await page.click('#copyTime');
  const u = new URL(await page.evaluate(() => navigator.clipboard.readText()));
  expect(u.searchParams.get('v')).toBe('past');
  expect(u.searchParams.get('t')).toBe('200');
});

test('a link with bad parts still opens, and says what was ignored', async ({ page }) => {
  await page.goto('/?t=9999&l=nonsense&a=1,2'); await ready(page);
  await expect(page.locator('#banner')).toContainText("Part of that link wasn't valid");
});

test('zoom buttons sit on the globe, not on the search box (F62)', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const zb = await page.locator('#zb').boundingBox(), q = await page.locator('#q').boundingBox(), st = await page.locator('#stage').boundingBox();
  const overlap = !(zb.x > q.x + q.width || zb.x + zb.width < q.x || zb.y > q.y + q.height || zb.y + zb.height < q.y);
  expect(overlap).toBe(false);
  expect(zb.y).toBeGreaterThanOrEqual(st.y); expect(zb.y + zb.height).toBeLessThanOrEqual(st.y + st.height);
});

test('on a phone, zoom buttons stay inside the globe area', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await page.goto('/'); await expect(page.locator('#status')).toBeHidden({ timeout: 30000 });
  const zb = await page.locator('#zb').boundingBox(), st = await page.locator('#stage').boundingBox();
  // below the globe, not on it (review finding: the row covered part of the globe), and not over the credits line
  expect(zb.y).toBeGreaterThanOrEqual(st.y + st.height);
  const attr = await page.locator('#attr').boundingBox();
  expect(zb.y + zb.height).toBeLessThanOrEqual(attr.y);
  await page.close();
});

test('search behaves as an accessible combobox', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await expect(page.locator('#q')).toHaveAttribute('aria-expanded', 'false');
  await page.fill('#q', 'Lima');
  await expect(page.locator('#q')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#resN')).toContainText('result');
  await page.keyboard.press('Escape');
  await expect(page.locator('#q')).toHaveAttribute('aria-expanded', 'false');
});

test('the globe has a text description for screen readers', async ({ page }) => {
  await page.goto('/?lat=35.68&lon=139.69&z=4&l=quakes'); await ready(page);
  await expect(page.locator('#srView')).toContainText('Earth view, centred on', { timeout: 10000 });
  await expect(page.locator('#srView')).toContainText('Japan');
  await expect(page.locator('#cv')).toHaveAttribute('aria-describedby', 'srView');
});

for (const [name, url] of [['home page', '/'], ['place card', '/?lat=40.417&lon=-3.704&z=4'], ['methodology page', '/methodology.html']]) {
  test(`no serious accessibility problems (axe): ${name}`, async ({ page }) => {
    await page.goto(url);
    if (url !== '/methodology.html') { await ready(page); await page.waitForTimeout(1500); }
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    const bad = r.violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => `${v.id}: ${v.nodes.length} × ${v.nodes[0].target.join(' ')}`);
    expect(bad).toEqual([]);
    await noCSP(page);
  });
}

test('a time-machine link made after tapping near a city follows that city', async ({ page }) => {
  await page.goto('/?lat=35.75&lon=139.80'); await ready(page);
  await expect(page.locator('#iTitle')).toContainText('Adachi');
  await page.click('#modeBtn'); await page.click('[data-v="past"]');
  await expect(page.locator('#pastCity')).toContainText('Following Adachi');
  await page.click('#copyTime');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto(link); await ready(page);
  await expect(page.locator('#pastCity')).toContainText('Following Adachi');
});

test('after a link opens, the address bar no longer holds its old parameters', async ({ page }) => {
  await page.goto('/?v=plates&lat=10&lon=10'); await ready(page);
  await expect(page).toHaveURL(/\/#plates$/);
  await page.click('#modeBtn'); await page.click('[data-v="earth"]');
  await page.reload(); await ready(page);
  await expect(page.locator('#modeLbl')).toHaveText('Earth');
});

test('a cut copied in the Plates view reopens in the Plates view with its layers', async ({ page }) => {
  await page.goto('/#plates'); await ready(page);
  await page.click('[data-pre="japan"]');
  await expect(page.locator('#sSub')).toContainText('earthquakes plotted', { timeout: 20000 });
  await page.click('#copyCut');
  const u = new URL(await page.evaluate(() => navigator.clipboard.readText()));
  expect(u.searchParams.get('v')).toBe('plates');
  expect(u.searchParams.get('l')).toContain('arrows');
});

test('a cut with nearly opposite ends is refused', async ({ page }) => {
  await page.goto('/?a=0,0&b=180,0'); await ready(page);
  await expect(page.locator('#banner')).toContainText("wasn't valid");
  await expect(page.locator('#sliceCard')).toBeHidden();
});

test('Escape in the search results closes them and returns to the search box', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.fill('#q', 'Lima');
  await expect(page.locator('#res button').first()).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#res button').first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#q')).toBeFocused();
  await expect(page.locator('#q')).toHaveAttribute('aria-expanded', 'false');
});

test('a near-perfect model fit is not shown as a precise speed', async ({ page }) => {
  await page.goto('/?lat=-20&lon=-100&z=3'); await ready(page); // middle of the Nazca plate
  await expect(page.locator('#f1')).toContainText('Model estimate');
  await expect(page.locator('#f1')).not.toContainText('±0 ');
  await expect(page.locator('#f1')).toContainText('GPS');
});
