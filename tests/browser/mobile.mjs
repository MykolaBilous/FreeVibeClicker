import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright-core';
import { freeLevel } from '../../app/src/main/assets/model.js';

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

async function rightFaceGeometry(canvas) {
  return canvas.evaluate(element => {
    const { width, height } = element;
    const { data } = element.getContext('2d').getImageData(0, 0, width, height);
    let x = 0, y = 0, count = 0;
    let left = width, right = 0, top = height, bottom = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] !== 236 || data[i + 1] !== 232 || data[i + 2] !== 223 || data[i + 3] !== 255) continue;
      const column = (i / 4) % width, row = Math.floor(i / 4 / width);
      x += column;
      y += row;
      left = Math.min(left, column);
      right = Math.max(right, column);
      top = Math.min(top, row);
      bottom = Math.max(bottom, row);
      count++;
    }
    return { x: x / count - width / 2, y: y / count - height / 2, width: right - left, height: bottom - top };
  });
}

function assertFaceGeometry(actual, expected, message) {
  for (const key of Object.keys(expected)) {
    assert.ok(Math.abs(actual[key] - expected[key]) <= 3, `${message} (${key}): ${actual[key]} vs ${expected[key]}`);
  }
}

for (const { locale, width, height } of [
  { locale: 'uk-UA', width: 360, height: 640 },
  { locale: 'en-US', width: 667, height: 320 },
]) {
  test(`Mobile game flows in ${locale} at ${width}×${height}`, async t => {
    const context = await browser.newContext({ locale, viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    t.after(() => context.close());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const find = selector => page.locator(selector);
    const tap = selector => find(selector).tap();
    const back = async () => assert.equal(await page.evaluate(() => window.handleGameBack()), true);
    const closed = selector => find(selector).waitFor({ state: 'hidden' });
    const { layout } = freeLevel(9, 0);
    const blackArrows = layout.pieces.filter(piece => !piece.goal).map(piece => piece.id);
    const assertTasks = async (cleared, pathState, arrowState) => {
      const count = `${cleared} / ${blackArrows.length}`;
      assert.equal(await find('#path-count').textContent(), count);
      assert.equal(await find('#arrow-count').textContent(), arrowState === 'done' ? '1 / 1' : '0 / 1');
      assert.equal(await find('#path-progress').getAttribute('value'), String(cleared));
      assert.equal(await find('#path-task').getAttribute('data-state'), pathState);
      assert.equal(await find('#arrow-task').getAttribute('data-state'), arrowState);
    };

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
    const help = find('#controls-help');
    const status = find('#status');
    const helpTitle = locale === 'uk-UA' ? 'Керування' : 'Controls';
    const tasksTitle = locale === 'uk-UA' ? 'Задачі рівня' : 'Level objectives';
    assert.equal(await help.innerText(), helpTitle);
    assert.equal(await status.innerText(), '');
    await assertTasks(0, 'active', 'locked');
    const tasksToggle = find('#level-tasks-toggle');
    const compactAtStart = height <= 500;
    assert.equal(await tasksToggle.getAttribute('aria-expanded'), String(!compactAtStart));
    if (!compactAtStart) await tasksToggle.tap();
    assert.equal(await tasksToggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await find('#level-task-list .level-task').count(), 2);
    for (const task of ['#path-task', '#arrow-task']) {
      assert.equal(await find(task + ' .task-mark svg:visible').count(), 1);
      assert.equal(await find(task + ' .task-count').isVisible(), true);
    }
    assert.equal(await find('#path-progress').isVisible(), false);
    await tasksToggle.tap();
    assert.equal(await tasksToggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await find('#level-task-list').isVisible(), true);
    assert.equal(await find('#path-progress').isVisible(), true);
    assert.equal(await find('#arrow-count').isVisible(), false);
    const [helpBox, actionBox, tasksBox, hudBox, progressCountBox, lockBox] = await Promise.all([
      help.boundingBox(), find('#recenter').boundingBox(),
      page.getByRole('region', { name: tasksTitle }).boundingBox(), find('.hud').boundingBox(),
      find('#path-count').boundingBox(), find('.task-lock').boundingBox(),
    ]);
    assert.ok(helpBox.x <= 12 && width - actionBox.x - actionBox.width <= 12);
    assert.ok(height - helpBox.y - helpBox.height <= 12 && height - actionBox.y - actionBox.height <= 12);
    assert.ok(tasksBox.y <= 12 && width - tasksBox.x - tasksBox.width <= 12);
    assert.ok(hudBox.x + hudBox.width < tasksBox.x);
    const [levelBox, pauseBox] = await Promise.all([find('#level').boundingBox(), find('#pause').boundingBox()]);
    assert.equal(levelBox.x, pauseBox.x);
    assert.ok(levelBox.y >= pauseBox.y + pauseBox.height);
    for (const box of [progressCountBox, lockBox]) {
      assert.ok(box.x + box.width <= tasksBox.x + tasksBox.width - 8);
    }
    const controls = page.getByRole('dialog', { name: helpTitle });
    for (const dismiss of [() => tap('#controls-dialog .close-button'), back, () => page.keyboard.press('Escape'),
      () => page.touchscreen.tap(2, 2)]) {
      await help.tap();
      await controls.waitFor();
      assert.equal(await controls.locator('dt').count(), 5);
      assert.match(await controls.innerText(), locale === 'uk-UA' ? /два пальці/ : /two fingers/);
      assert.equal(await find('#recenter').isDisabled(), true);
      await dismiss();
      await controls.waitFor({ state: 'hidden' });
      await find('#recenter:enabled').waitFor();
      assert.equal(await page.evaluate(() => document.activeElement.id), 'controls-help');
    }
    await back();
    await tap('#game-settings');
    await back();
    await closed('#preferences');
    assert.equal(await find('#tools').isVisible(), true);
    await tap('#hint');
    await closed('#tools');
    assert.equal(await status.innerText(), locale === 'uk-UA' ? 'Ця стрілка відкриває шлях до перемоги.' : 'This arrow clears the path to victory.');
    const statusBox = await status.boundingBox();
    if (width < height) {
      assert.ok(statusBox.y + statusBox.height < Math.min(helpBox.y, actionBox.y));
    } else {
      assert.ok(statusBox.x > helpBox.x + helpBox.width && statusBox.x + statusBox.width < actionBox.x);
    }
    await tap('#pause');
    await tap('#leave');
    await tap('#catalog button');
    await tap('#resume-free');
    await find('#game').waitFor();
    assert.match(await find('#level').innerText(), /9×9/);
    await tap('#pause');
    await tap('#leave');

    // Required and optional black arrows both count when resuming a board.
    const key = 'free-vibe-clickers:game:arrow-cube:v1';
    const lastRequired = Math.min(...layout.required);
    const optionalArrow = layout.pieces.find(piece => !piece.goal && !layout.required.includes(piece.id)).id;
    const setSavedMoves = removed => page.evaluate(({key, removed}) => {
      const save = JSON.parse(localStorage.getItem(key));
      save.free.removed = removed;
      localStorage.setItem(key, JSON.stringify(save));
    }, {key, removed});
    await setSavedMoves([lastRequired, optionalArrow]);
    await page.reload();
    await tap('#catalog button');
    await tap('#start-mode');
    await find('#replace-board').waitFor();
    await back();
    await tap('#resume-free');
    await assertTasks(2, 'active', 'locked');

    const cube = find('#cube');
    const recenter = find('#recenter');
    assert.equal(await recenter.innerText(), locale === 'uk-UA' ? 'Відцентрувати' : 'Recenter');
    const initialFace = await rightFaceGeometry(cube);
    const bounds = await cube.boundingBox();
    const cdp = await context.newCDPSession(page);
    const touchPair = async (type, {angle = 0, radius = 50, dx = 0, dy = 0} = {}) => {
      const x = bounds.x + bounds.width / 2 + dx;
      const y = bounds.y + bounds.height / 2 + dy;
      await cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [-1, 1].map((side, id) => ({ id,
          x: x + side * radius * Math.cos(angle), y: y + side * radius * Math.sin(angle) })),
      });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
    };
    await touchPair('touchStart');
    await touchPair('touchMove', {dx: 3, dy: 2, radius: 52, angle: .04});
    await touchPair('touchMove', {dx: 11, radius: 61});
    await touchPair('touchEnd');
    assertFaceGeometry(await rightFaceGeometry(cube), initialFace, 'Waits for a clear gesture');

    // Each gesture starts clearly, then adds a larger movement along the other axes.
    const {x, y, width: faceWidth, height: faceHeight} = initialFace;
    for (const {mode, start, finish, expected} of [
      {
        mode: 'rotation', start: {angle: Math.PI/5},
        finish: {angle: Math.PI/2, dx: 55, dy: -32, radius: 78},
        expected: {x: -y, y: x, width: faceHeight, height: faceWidth},
      },
      {
        mode: 'pan', start: {dx: -20},
        finish: {dx: -28, dy: -17, angle: Math.PI/2, radius: 78},
        expected: {...initialFace, x: x-28, y: y-17},
      },
      {
        mode: 'zoom', start: {radius: 62},
        finish: {radius: 44, dx: -35, dy: -20, angle: Math.PI/2},
        expected: {x: x*.88, y: y*.88, width: faceWidth*.88, height: faceHeight*.88},
      },
    ]) {
      await touchPair('touchStart');
      await touchPair('touchMove', start);
      await touchPair('touchMove', finish);
      await touchPair('touchEnd');
      assertFaceGeometry(await rightFaceGeometry(cube), expected, `Locks to ${mode}`);
      await recenter.tap();
      assertFaceGeometry(await rightFaceGeometry(cube), initialFace, 'Recenter restores the initial view');
    }
    await cdp.detach();
    assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).free.removed, key), [lastRequired, optionalArrow]);

    await tap('#pause');
    await tap('#new-free');
    await tap('#replace-board [autofocus]');
    assert.equal(await find('#tools').isVisible(), true);
    await tap('#restart');
    await tap('#confirm-replace');
    await closed('#tools');
    await assertTasks(0, 'active', 'locked');
    assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).free.removed, key), []);
    await tap('#pause');
    await tap('#leave');

    await setSavedMoves(blackArrows);
    await page.reload();
    await tap('#catalog button');
    await tap('#resume-free');
    await assertTasks(blackArrows.length, 'done', 'active');
    await tap('#pause');
    await tap('#leave');

    const required = layout.required.length;
    await setSavedMoves(layout.required.filter(id => id !== lastRequired));
    await page.reload();
    await tap('#catalog button');
    await tap('#resume-free');
    await assertTasks(required - 1, 'active', 'locked');
    const tapHintedArrow = async id => {
      await tap('#pause');
      await tap('#hint');
      const [, cellX, cellY] = layout.pieces[id].path.at(-1);
      const size = Math.min(bounds.width, bounds.height) * .34;
      await page.touchscreen.tap(
        bounds.x + bounds.width/2 + ((2*cellX+1)/layout.size-1)*size,
        bounds.y + bounds.height/2 + ((2*cellY+1)/layout.size-1)*size,
      );
    };
    await tapHintedArrow(lastRequired);
    await assertTasks(required, 'active', 'active');
    await tapHintedArrow(0);
    await assertTasks(required, 'active', 'done');
    await find('#overlay').waitFor();
    await back();

    await tap('#catalog button');
    await tap('input[value=campaign]');
    await tap('#start-mode');
    await find('#game').waitFor();
    assert.equal(await find('#level-label').innerText(), locale === 'uk-UA' ? 'Рівень' : 'Level');
    assert.equal(await find('#level-count').innerText(), '1 / 100');
    const [labelBox, countBox] = await Promise.all([find('#level-label').boundingBox(), find('#level-count').boundingBox()]);
    assert.ok(labelBox.y + labelBox.height <= countBox.y);
    assert.deepEqual(errors, []);
  });
}
