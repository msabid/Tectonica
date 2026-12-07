// End-to-end tests for Tectonica. Network calls to USGS are replaced with fixed
// responses so the tests give the same result every run.
const { test, expect } = require('@playwright/test');

const LIVE = /earthquake\.usgs\.gov\/earthquakes\/feed/;
const feed = (quakes, generated = Date.now()) => ({
  type: 'FeatureCollection', metadata: { generated },
  features: quakes.map(([lon, lat, depth, mag, time, place]) => ({
    type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat, depth] }, properties: { mag, time, place } })),
});
// US volcano alerts (USGS HANS) are stubbed too: an empty list unless a test says otherwise.
test.beforeEach(async ({ page }) => {
  await page.route(/volcanoes\.usgs\.gov\/hans-public\/api/, r => r.fulfill({ json: [] }));
  await page.route(/api\.open-meteo\.com/, r => r.fulfill({ status: 503, body: '' }));
});
async function ready(page) {
  await expect(page.locator('#status')).toBeHidden({ timeout: 30000 });
}
async function search(page, text) {
  await page.fill('#q', text);
  await expect(page.locator('#res button').first()).toBeVisible();
  await page.keyboard.press('Enter');
}

test('boots without errors and without any CDN', async ({ page }) => {
  const errors = [], external = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { const u = new URL(r.url()); if (u.hostname !== 'localhost' && u.hostname !== 'earthquake.usgs.gov' && u.hostname !== 'volcanoes.usgs.gov') external.push(u.hostname); });
  await page.goto('/');
  await ready(page);
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('still starts when every outside server is blocked', async ({ page }) => {
  await page.route(url => new URL(url).hostname !== 'localhost', r => r.abort());
  await page.goto('/');
  await ready(page);
});

test('says so when the drawing library cannot load, instead of loading forever', async ({ page }) => {
  await page.route(/\/vendor\/d3-[^/]*\.js/, r => r.fulfill({ status: 404, body: '' }));
  await page.goto('/');
  await expect(page.locator('#status')).toContainText("couldn't start");
});

for (const place of ['Madrid', 'Lisbon']) {
  test(`switching to miles updates the card for ${place}`, async ({ page }) => {
    await page.route(LIVE, r => r.fulfill({ json: feed([]) }));
    await page.goto('/');
    await ready(page);
    await search(page, place);
    await expect(page.locator('#iFacts')).toContainText(' km');
    await page.click('#layBtn');
    await page.click('#uMi');
    await expect(page.locator('#iFacts')).toContainText(' mi');
    await expect(page.locator('#iFacts')).not.toContainText(' km');
  });
}

test('an invalid link position is refused', async ({ page }) => {
  await page.goto('/?lat=999&lon=999&z=4');
  await ready(page);
  await expect(page.locator('#banner')).toContainText("isn't valid");
  await expect(page.locator('#iSub')).not.toContainText('999');
});

test('a valid link position opens that place, with zoom clamped', async ({ page }) => {
  await page.route(LIVE, r => r.fulfill({ json: feed([]) }));
  await page.goto('/?lat=35.68&lon=139.69&z=-5');
  await ready(page);
  await expect(page.locator('#iSub')).toContainText('35.68°N, 139.69°E');
});

test('live earthquakes are checked again every 5 minutes', async ({ page }) => {
  let calls = 0;
  await page.clock.install();
  await page.route(LIVE, r => { calls++; return r.fulfill({ json: feed([[140, 35, 10, 5.1, Date.now(), 'test quake']]) }); });
  await page.goto('/');
  await ready(page);
  await page.click('#layBtn');
  await page.click('[data-l=quakes]');
  await expect(page.locator('#dnote')).toContainText('live from USGS');
  expect(calls).toBe(1);
  await page.clock.fastForward('05:05');
  await expect.poll(() => calls).toBe(2);
});

test('big earthquakes newer than the saved record are counted', async ({ page }) => {
  // Tamanghasset (Tamanrasset), Algeria: no M5+ quakes nearby since 2016. Add a fake M6.0 50 km away, timed "now".
  await page.route(LIVE, r => r.fulfill({ json: feed([[5.9, 22.9, 10, 6.0, Date.now(), 'test quake']]) }));
  await page.goto('/');
  await ready(page);
  await search(page, 'Tamanghasset');
  await expect(page.locator('#f3')).toContainText('1 big earthquake nearby');
  await expect(page.locator('#f3')).toContainText('M6.0');
});

test('an out-of-date eruption list is not shown as current', async ({ page }) => {
  const old = new Date(Date.now() - 60 * 864e5).toISOString();
  await page.route('**/data/erupting.json', r => r.fulfill({ json: { asof: old, e: [['Etna', 15.0, 37.75, '20130101']] } }));
  await page.goto('/');
  await ready(page);
  await page.click('#layBtn');
  await page.click('[data-l=volcanoes]');
  await expect(page.locator('#dnote')).toContainText('too old to show as current');
});

test('a current eruption list is labelled with its date', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await page.click('#layBtn');
  await page.click('[data-l=volcanoes]');
  await expect(page.locator('#dnote')).toContainText('continuing eruptions, updated');
});
