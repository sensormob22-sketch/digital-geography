/* Run against the locally served Astro build: node tests/visual_agglomeration_focus.mjs http://127.0.0.1:4189 */
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const mins = 'Минская агломерация', delhi = 'Дели', jakarta = 'Джакарта';
export async function auditAgglomerationFocus(browser, base, filter = null) {
  const variants = [['desktop', 1365, false], ['mobile-offline', 390, false], ['desktop-fixture', 1365, true], ['mobile-offline-fixture', 390, true]];
  assert(!filter || variants.some(([mode]) => mode === filter), 'Unknown browser audit variant: ' + filter);
  for (const [mode, width, suppliedMinskGeometry] of variants.filter(([mode]) => !filter || filter === mode)) {
    const mobile = width === 390;
    const context = await browser.newContext({ viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try {
      await page.addInitScript(addGeometry => {
        localStorage.setItem('geo_site_lang', 'ru');
        // Fixture geometry exercises the rendering path without supplying or
        // suggesting a real Minsk boundary in the production data.
        if (addGeometry) Object.defineProperty(window, 'GLOBE_GRADE9_AREAS', {
          set(value) {
            Object.defineProperty(window, 'GLOBE_GRADE9_AREAS', {
              value: { ...value, 'Минская агломерация': { kind: 'urban', quality: 'schematic', rings: [[[54.02, 27.20], [54.01, 27.89], [53.72, 27.86], [53.75, 27.28]]] } },
              configurable: true
            });
          }, configurable: true,
        });
      }, suppliedMinskGeometry);

      if (mobile) {
        await page.goto(base + '/');
        await page.waitForFunction(() => !!navigator.serviceWorker.controller);
        assert(await page.evaluate(async () => !!await caches.match(new URL('globus/area-renderer.js', location.href))));
        await context.setOffline(true);
      }
      const globe = page.frameLocator('iframe#geographyGlobe');
      const stage = globe.locator('#stage');
      async function enter(grade) {
        await page.goto(base + '/#nomenclature/' + grade);
        const frame = page.locator('iframe#geographyGlobe[src*="grade=' + grade + '"]');
        await frame.waitFor();
        await globe.locator('#stage[data-agglomeration-outline=""]').waitFor();
      }
      async function pick(name, groupName = null) {
        await globe.locator('#search').fill(name);
        let scope = globe.locator('#groups details.group');
        if (groupName) scope = scope.filter({ has: globe.getByText(groupName, { exact: true }) });
        const choice = scope.locator('button.place').filter({ has: globe.getByText(name, { exact: true }) }).first();
        const group = choice.locator('xpath=ancestor::details').first();
        if (await group.getAttribute('open') === null) await group.locator('summary').click();
        await choice.click();
        await globe.locator('#stage[data-flight="done"]').waitFor({ timeout: 20000 });
        assert.equal(await globe.locator('#factName').textContent(), name);
        await stage.evaluate(e => new Promise(resolve => e.ownerDocument.defaultView.requestAnimationFrame(() => resolve())));
      }
      async function measuredUrbanOutline() {
        return await stage.evaluate(el => {
          const canvas = el.querySelector('#points'), w = canvas.width, h = canvas.height;
          const data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
          let xmin = w, xmax = -1, ymin = h, ymax = -1, count = 0;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if (data[i] < 235 || data[i + 1] > 137 || data[i + 2] < 130 || data[i + 2] > 205 || data[i + 3] < 225) continue;
            xmin = Math.min(xmin, x); xmax = Math.max(xmax, x);
            ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); count++;
          }
          return { count, occupy: Math.max((xmax - xmin) / w, (ymax - ymin) / h), inset: xmin > 2 && ymin > 2 && xmax < w - 3 && ymax < h - 3 };
        });
      }
      async function expectOutline(name) {
        await globe.locator('#stage[data-agglomeration-outline="' + name + '"]').waitFor();
        const { count, occupy, inset } = await measuredUrbanOutline();
        assert(count > 200 && inset && occupy > .49 && occupy < .88, name + ' outline must be drawn and fit within the viewport: ' + JSON.stringify({ count, occupy, inset }));
      }

      await enter(9);
      const legend = globe.locator('#legendPanel');
      if (await legend.getAttribute('open') === null) await legend.locator('summary').click();
      const layers = globe.locator('#belarusLayersControls');
      assert.equal(await layers.getAttribute('data-agglomeration'),'false');
      const hasMinskContour = await stage.evaluate(el => {
        const win = el.ownerDocument.defaultView;
        return Boolean(win.GLOBE_GRADE9_AREAS?.['Минская агломерация'] || win.GLOBE_AREAS.get('Минская агломерация'));
      });
      await pick(mins);
      if (hasMinskContour) await expectOutline(mins);
      else {
        assert(!suppliedMinskGeometry, 'Minsk test fixture was not injected');
        assert.equal(await stage.getAttribute('data-agglomeration-outline'), '', 'Do not invent a Minsk contour');
        assert.equal((await measuredUrbanOutline()).count, 0);
      }
      assert.equal(await layers.getAttribute('data-agglomeration'),'true','Selection activates agglomeration automatically');
      await globe.locator('#factClose').click();
      await globe.locator('#stage[data-agglomeration-outline=""]').waitFor();
      assert.equal(await layers.getAttribute('data-agglomeration'),'false','Closing deactivates the agglomeration');
      if (!suppliedMinskGeometry) {
        await enter(10);
        await pick(delhi, 'География расселения — крупнейшие агломерации по программе');
        await expectOutline(delhi);
        await pick(jakarta, 'География расселения — крупнейшие агломерации по программе');
        const jakartaHasPublishedOutline = await stage.evaluate(el => Boolean(el.ownerDocument.defaultView.GLOBE_GRADE10_URBAN_OUTLINES?.['Джакарта'] || el.ownerDocument.defaultView.GLOBE_AREAS.get('Джакарта')));
        if (jakartaHasPublishedOutline) {
          await expectOutline(jakarta);
          for (const [name, lat, lon] of [[jakarta,-6.20,106.82], [delhi,28.61,77.21], ['Токио',35.68,139.69]]) {
            if (name !== jakarta) await pick(name, 'География расселения — крупнейшие агломерации по программе');
            await expectOutline(name);
            const fit = await stage.evaluate((el, [rawName, lat, lon]) => {
              const win = el.ownerDocument.defaultView;
              const bounds = el.getBoundingClientRect();
              const geometry = win.GLOBE_GRADE10_URBAN_OUTLINES[rawName];
              const expected = win.GLOBE_WATER_FOCUS.focusFor({lat,lon,rawName}, {get:()=>geometry}, null, null, bounds.width, bounds.height);
              return {actual: +el.dataset.zoom, expected: expected.zoom};
            }, [name, lat, lon]);
            assert(Math.abs(fit.actual-fit.expected)<.002, name+' camera must fit the source contour: '+JSON.stringify(fit));
          }
        } else {
          assert.equal(await stage.getAttribute('data-agglomeration-outline'), '');
          assert.equal((await measuredUrbanOutline()).count, 0, 'Previous outline must not stick to the next point');
        }
      }
      assert.deepEqual(errors, []);
      console.log('AGGLOMERATION_FOCUS_OK', mode, { hasMinskContour });
    } finally {
      await context.close();
    }
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const base = process.argv[2];
  assert(base, 'A local Astro build URL is required');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader'],
  });
  try {
    await auditAgglomerationFocus(browser, base, process.env.AGGLOMERATION_FOCUS_VARIANT);
  } finally {
    await browser.close();
  }
}
