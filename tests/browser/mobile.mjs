import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright-core';

const assets = new URL('../../app/src/main/assets/', import.meta.url);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
let server, browser, origin;

before(async () => {
  server = createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    const file = new URL('.' + path, assets);
    try {
      if (!file.href.startsWith(assets.href) || !types[extname(path)]) {
        response.writeHead(404).end();
        return;
      }
      const body = await readFile(file);
      response.writeHead(200, { 'Content-Type': types[extname(path)] }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ channel: 'chrome' });
});

after(async () => {
  await browser?.close();
  if (server?.listening) await new Promise(resolve => server.close(resolve));
});

for (const { locale, width, height } of [
  { locale: 'uk-UA', width: 360, height: 640 },
  { locale: 'en-US', width: 667, height: 320 },
]) {
  test(`Mobile game flows in ${locale} at ${width}×${height}`, async t => {
    const context = await browser.newContext({ locale, viewport: { width, height }, isMobile: true, hasTouch: true });
    t.after(() => context.close());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const find = selector => page.locator(selector);
    const tap = selector => find(selector).tap();
    const back = async () => assert.equal(await page.evaluate(() => window.handleGameBack()), true);
    const closed = selector => find(selector).waitFor({ state: 'hidden' });

    await page.goto(origin + '/index.html');
    await tap('#settings');
    const sound = find('#sound');
    const originalSound = await sound.isChecked();
    await tap('label:has(#sound)');
    assert.equal(await sound.isChecked(), !originalSound);
    await tap('#preferences .primary');
    await tap('#catalog button');
    assert.equal(await find('html').getAttribute('lang'), locale.slice(0, 2));
    await tap('input[value=free]');
    await find('#seed-input').fill('-1');
    await tap('#start-mode');
    await find('#seed-error').waitFor();
    await find('#seed-input').fill('0');
    await closed('#seed-error');

    await tap('#free-size');
    assert.equal(await find('#size-grid button').count(), 36);
    await find('#size-grid button').last().scrollIntoViewIfNeeded();
    await tap('#size-picker .close-button');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'free-size');
    await tap('#free-size');
    await tap('#size-grid [value="9"]');
    for (const dismiss of [back, () => page.keyboard.press('Escape'), () => page.touchscreen.tap(2, 2)]) {
      await tap('#free-size');
      await dismiss();
      await closed('#size-picker');
      assert.equal(await find('#size-value').innerText(), '9 × 9');
      assert.equal(await find('#seed-input').inputValue(), '0');
    }

    await tap('#start-mode');
    await find('#game').waitFor();
    assert.match(await find('#level').innerText(), /9×9/);
    await back();
    await tap('#game-settings');
    await back();
    await closed('#preferences');
    assert.equal(await find('#tools').isVisible(), true);
    await tap('#hint');
    await closed('#tools');
    await tap('#pause');
    await tap('#leave');
    await tap('#catalog button');
    await tap('#resume-free');
    await find('#game').waitFor();
    assert.match(await find('#level').innerText(), /9×9/);
    await tap('#pause');
    await tap('#leave');

    // Resume an existing board with one move, then cancel and confirm a replacement.
    const key = 'free-vibe-clickers:game:arrow-cube:v1';
    await page.evaluate(key => {
      const save = JSON.parse(localStorage.getItem(key));
      save.free.removed = [1];
      localStorage.setItem(key, JSON.stringify(save));
    }, key);
    await page.reload();
    await tap('#catalog button');
    await tap('#start-mode');
    await find('#replace-board').waitFor();
    await back();
    await tap('#resume-free');
    await tap('#pause');
    await tap('#new-free');
    await tap('#replace-board [autofocus]');
    assert.equal(await find('#tools').isVisible(), true);
    await tap('#restart');
    await tap('#confirm-replace');
    await closed('#tools');
    assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).free.removed, key), []);
    await tap('#pause');
    await tap('#leave');
    await tap('#catalog button');
    await tap('input[value=campaign]');
    await tap('#start-mode');
    await find('#game').waitFor();
    assert.match(await find('#level').innerText(), /100/);
    assert.deepEqual(errors, []);
  });
}
