import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { after, before, test } from 'node:test';
import {hint as auroraHint,play as auroraPlay} from '../../app/src/main/assets/games/aurora/model.js';
import {cellCenter} from '../../app/src/main/assets/games/aurora/renderer.js';
import * as reefModel from '../../app/src/main/assets/games/reef/model.js';
import * as cards from '../../app/src/main/assets/games/solitaire/model.js';
import {layout as cardLayout} from '../../app/src/main/assets/games/solitaire/art.js';
import * as groveModel from '../../app/src/main/assets/games/grove/model.js';
import {layout as reefLayout} from '../../app/src/main/assets/games/reef/art.js';
import {gameCues, gameMusic} from '../../app/src/main/assets/shared/game-sounds.js';
import * as orbitModel from '../../app/src/main/assets/games/orbit/model.js';
import {layout as tideLayout} from '../../app/src/main/assets/games/tide/view.js';
import * as tideModel from '../../app/src/main/assets/games/tide/model.js';
import {campaignBoard as campaignLevel} from '../../app/src/main/assets/shared/campaign.js';
import * as paws from '../../app/src/main/assets/games/starpaws/model.js';
import * as legionModel from '../../app/src/main/assets/games/skyfleet/model.js';
import * as emberModel from '../../app/src/main/assets/games/ember/model.js';
import {layout as nectarLayout} from '../../app/src/main/assets/games/nectar/art.js';
import {solve as nectarSolution} from '../../app/src/main/assets/games/nectar/model.js';
import { chromium } from 'playwright-core';
import { freeBoard, campaignBoard } from '../../app/src/main/assets/games/shop/model.js';
import { freeLevel, makeLevel } from '../../app/src/main/assets/model.js';

const assets = new URL('../../app/src/main/assets/', import.meta.url);
const types = { '.png': 'image/png', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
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
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
});

after(async () => {
  await browser?.close();
  if (server?.listening) await new Promise(resolve => server.close(resolve));
});

test('FreeVibe Pop renders the Ukrainian and English alphabets without fallback glyphs', async t => {
  const page = await browser.newPage({locale:'uk-UA', viewport:{width:320,height:568}, isMobile:true});
  t.after(() => page.close());
  await page.goto(origin + '/index.html');
  await page.evaluate(() => document.fonts.ready);
  const selector = '#title-arrow-cube';
  const title = page.locator(selector);
  await title.evaluate(el => {
    const letters = 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    el.style.overflowWrap = 'anywhere';
    el.textContent = letters + ' ' + letters.toLowerCase() + ' 0123456789 · «Риф» розв’язано!';
  });
  await title.scrollIntoViewIfNeeded();
  // FontFaceSet.check alone also succeeds when individual letters fall back.
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('DOM.enable');
  await devtools.send('CSS.enable');
  const {root} = await devtools.send('DOM.getDocument');
  const {nodeId} = await devtools.send('DOM.querySelector', {nodeId:root.nodeId, selector});
  const {fonts} = await devtools.send('CSS.getPlatformFontsForNode', {nodeId});
  assert.deepEqual(fonts.map(font => [font.familyName, font.isCustomFont]), [['FreeVibe Pop', true]]);
});

test('Theme follows the device or a saved choice across the library and game dialogs', async t => {
  const page = await browser.newPage({
    locale:'uk-UA', viewport:{width:320,height:568}, isMobile:true, hasTouch:true,
    colorScheme:'dark', reducedMotion:'reduce'
  });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  const tap = selector => page.tap(selector);
  const scheme = selector => page.locator(selector).evaluate(el => getComputedStyle(el).colorScheme);
  const theme = value => tap(`[name=theme][value=${value}]`);
  await page.goto(origin + '/index.html');
  await page.waitForSelector('#play-arrow-cube');
  assert.equal(await scheme('#menu'), 'dark');
  await page.emulateMedia({colorScheme:'light'});
  await page.waitForSelector('html[data-theme=light]');
  await tap('#settings');
  await tap('#ui-tab');
  assert.ok(await page.isChecked('[name=theme][value=system]'));
  assert.deepEqual(await page.locator('.theme-options span').allTextContents(), ['Системна','Світла','Темна']);
  await theme('dark');
  assert.equal(await scheme('#preferences'), 'dark');
  await page.reload();
  await page.waitForSelector('#play-arrow-cube');
  assert.equal(await scheme('#search'), 'dark');
  await tap('#play-arrow-cube');
  await page.waitForSelector('#launch[open]');
  assert.equal(await scheme('#launch'), 'dark');
  await tap('#start-mode');
  await tap('#pause');
  assert.equal(await scheme('#tools'), 'dark');
  assert.equal(await scheme('#overlay'), 'dark');
  assert.equal(await scheme('.board'), 'light');
  const boardStyle = () => page.locator('.board').evaluate(el => getComputedStyle(el).background);
  const original = await boardStyle();
  await tap('#game-settings');
  await page.setViewportSize({width:568,height:320});
  await tap('#language-tab');
  await tap('[name=language][value=en]');
  await tap('#ui-tab');
  assert.deepEqual(await page.locator('.theme-options span').allTextContents(), ['System','Light','Dark']);
  assert.ok(await page.isChecked('[name=theme][value=dark]'));
  await theme('light');
  await page.emulateMedia({colorScheme:'dark'});
  assert.equal(await scheme('#tools'), 'light');
  assert.equal(await boardStyle(), original);
  await theme('system');
  assert.equal(await scheme('#tools'), 'dark');
  await tap('#preferences .primary');
  assert.ok(await page.isVisible('#tools'));
});

test('Studio, responsive catalog, bilingual search, filters and favorites across menus', async t => {
  const page = await browser.newPage({
    locale:'uk-UA', viewport:{width:320,height:568}, isMobile:true, hasTouch:true, reducedMotion:'reduce'
  });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const tap = selector => page.tap(selector);
  const back = async () => assert.equal(await page.evaluate(() => window.handleGameBack()), true);
  const results = () => page.locator('.game-card:visible').evaluateAll(cards => cards.map(card => card.dataset.game));
  await page.goto(origin + '/index.html');
  for (const [width,height,columns] of [[1024,768,4],[667,320,3],[320,568,2]]) {
    await page.setViewportSize({width,height});
    assert.equal(await page.locator('#catalog').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), columns);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
  assert.equal(await page.innerText('#level-name'), 'Рівень 0');
  await tap('#pass');
  await page.waitForSelector('#winter-pass[open]');
  assert.equal(await page.innerText('#winter-title'),await page.innerText('#pass span'));
  await back();
  await tap('#team');
  await page.waitForSelector('#ty-panel[open]');
  assert.equal(await page.innerText('#ty-title'),'Команда й навчання');
  assert.equal(await page.locator('#ty-list .ty-item').count(),6);
  await back();
  await back();
  await tap('#account');
  assert.equal(await page.innerText('#profile .preference strong'), 'Режим студії');
  assert.ok(await page.isChecked('#tycoon'));
  await tap('#tycoon');
  await back();
  assert.ok(await page.isHidden('#story'));
  await tap('[data-game=sudoku] .favorite');
  assert.ok(await page.isHidden('#launch'));
  await page.reload();
  assert.ok(await page.isHidden('#pass'));
  assert.ok(await page.isChecked('[data-game=sudoku] .favorite input'));
  await tap('#favorites-only');
  assert.deepEqual(await results(), ['sudoku']);
  const cover = await page.locator('[data-game=sudoku] .game-cover').boundingBox();
  await page.touchscreen.tap(cover.x + cover.width / 2, cover.y + cover.height / 2);
  await page.waitForSelector('#launch[open]');
  assert.equal(await page.getAttribute('#launch-favorite','aria-pressed'), 'true');
  await tap('#launch-favorite');
  await tap('#start-mode');
  await tap('#pause');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'tools-title');
  assert.equal(await page.getAttribute('#menu-favorite','aria-pressed'), 'false');
  await tap('#menu-favorite');
  await tap('#leave');
  assert.deepEqual(await results(), ['sudoku']);
  await tap('[data-game=sudoku] button');
  await tap('#start-mode');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#tools[open]');
  assert.equal(await page.locator('#tools button:focus').count(), 0);
  await page.keyboard.press('Tab');
  assert.ok(await page.isVisible('#menu-favorite:focus-visible'));
  assert.equal(await page.getAttribute('#menu-favorite','aria-pressed'), 'true');
  await tap('#menu-favorite');
  await tap('#leave');
  assert.deepEqual(await results(), []);
  await tap('#show-all');
  assert.equal((await results()).length, 19);
  await page.fill('#search','захоплення територій');
  assert.deepEqual(await results(),['tide']);
  for (const [query,id] of [['роуглайк','ember'],['archers','skyfleet'],['переливання','nectar'],
    ['самоцвіт','mosaic'],['pixel art','mosaic'],['match-3','aurora'],['три в ряд','aurora'],['пазли','jigsaw'],['jigsaw','jigsaw'],['хвиля','prism'],['wave','prism']]) {
    await page.fill('#search',query);
    assert.deepEqual(await results(),[id]);
  }
  await page.fill('#search', '  OrBiT ');
  assert.deepEqual(await results(), ['orbit']);
  await page.fill('#search', 'лісов');
  assert.deepEqual(await results(), ['grove']);
  await page.fill('#search', 'xyz');
  assert.ok(await page.isVisible('#empty'));
  await tap('#show-all');
  await tap('#filter');
  await tap('#filters [value=arcade]');
  await tap('#filters [value=az]');
  await tap('#filters .primary');
  assert.deepEqual(await results(), ['ember','orbit','color-bastion','starpaws','skyfleet','tide','prism']);
  await tap('#account');
  await tap('#tycoon');
  await back();
  await tap('#settings');
  await tap('#language-tab');
  await tap('[name=language][value=en]');
  await tap('#preferences .primary');
  assert.equal(await page.innerText('#level-name'), 'Level 0');
  assert.equal(await page.textContent('#profile .preference strong'), 'Tycoon mode');
  assert.equal(await page.innerText('#story'), 'Story');
  assert.deepEqual(await results(), ['color-bastion','ember','skyfleet','prism','orbit','starpaws','tide']);
  await page.setViewportSize({width:667,height:320});
  await tap('#filter');
  assert.doesNotMatch(await page.innerText('#filters'), /[а-яіїєґ]/i);
  await tap('#filters [type=reset]');
  await tap('#filters [value=favorites]');
  await tap('#filters .primary');
  await tap('[data-game=grove] .favorite');
  assert.equal((await results())[0], 'grove');
  await page.reload();
  assert.ok(await page.isVisible('#team'));
  assert.ok(await page.isChecked('[data-game=grove] input'));
  assert.ok(!await page.isChecked('[data-game=sudoku] input'));
  assert.deepEqual(errors, []);
});

test('Studio types each line, pauses under help and finishes before advancing',async t=>{
  const page=await finalePage(t);
  await page.tap('#story');
  await page.waitForSelector('#ty-words',{state:'attached'});
  await page.clock.runFor(210);
  const words=()=>page.textContent('#ty-words');
  const rest=()=>page.textContent('#ty-rest');
  assert.match(await words(),/^Хочу/);
  assert.ok((await rest()).length>0);
  await page.tap('[data-act=help]');
  const paused=await words();
  await page.clock.runFor(500);
  assert.equal(await words(),paused);
  // Chrome queues the native close event separately from the Playwright
  // clock. Advance the typing timer only after the app resumed it.
  await Promise.all([
    page.evaluate(()=>new Promise(resolve=>document.getElementById('controls-dialog')
      .addEventListener('close',()=>resolve(),{once:true}))),
    page.tap('#controls-dialog [data-close]')
  ]);
  await page.clock.runFor(150);
  assert.ok((await words()).length>paused.length);
  await page.tap('#ty-card p');
  assert.equal(await rest(),'');
  assert.match(await words(),/120 монет/);
  await page.tap('#ty-card button[data-act=next]');
  assert.match(await rest(),/маяк/);
  await page.tap('#ty-stage');
  assert.equal(await rest(),'');
  assert.match(await words(),/маяк/);
  await page.tap('[data-act=skip]');
  assert.equal(await page.locator('#ty-words').count(),0);
});

test('Winter Fair on a phone: free and Premium tracks, shop, saved décor and language',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:320,height:568},
    isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>page.close());
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(5500);
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  const key='free-vibe-clickers:game:studio:v1';
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const tap=name=>page.tap('[data-winter="'+name+'"]');
  const back=async()=>assert.ok(await page.evaluate(()=>window.handleGameBack()));
  await page.goto(origin+'/index.html');
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
    coins:150,chapter:2,line:-1,hardware:1,software:1,winter:{season:1,xp:155,flakes:12,victories:10}
  })),key);
  await page.reload();
  await page.tap('#winter-wallet');
  assert.match(await page.innerText('#winter-xp'),/Рівень 5/);
  assert.match(await page.innerText('#winter-banner'),/Зимовий ярмарок/);
  for(const [width,height] of [[320,568],[568,320]]) {
    await page.setViewportSize({width,height});
    assert.ok(await page.locator('.snow-gift').evaluateAll(items=>items.length===5 &&
      items.every(el=>el.scrollHeight<=el.clientHeight+1 && el.getBoundingClientRect().bottom<=innerHeight)));
    assert.ok(await page.locator('.winter-window').evaluate(el=>el.scrollWidth<=el.clientWidth));
    await tap('next');
    assert.ok(await page.isVisible('[data-winter=gift-f10]'));
    await tap('prev');
  }
  await tap('gift-p1');
  assert.match(await page.innerText('#winter-details'),/Оплати/);
  await back();
  assert.equal((await read()).coins,150);
  await tap('gift-f5');
  assert.equal((await read()).coins,450);
  assert.match(await page.innerText('#winter-details'),/Зимовий ліхтар/);
  await page.tap('#winter-accept');
  assert.ok(await page.isDisabled('[data-winter=gift-f5]'));
  await tap('quests');
  await tap('gift-rink');
  assert.equal((await read()).winter.flakes,20);
  await tap('premium');
  await page.tap('#winter-accept');
  await tap('collect');
  assert.equal((await read()).winter.claimed.length,7);
  assert.ok(await page.isDisabled('[data-winter=collect]'));
  await tap('shop');
  await tap('buy-tree');
  await page.tap('#winter-accept');
  assert.equal((await read()).winter.displayed,9);
  await tap('toggle-tree');
  assert.equal((await read()).winter.displayed,8);
  await tap('toggle-tree');
  const saved=await read();
  await back();
  await page.tap('#story');
  await page.waitForSelector('#ty-stage');
  await back();
  await page.reload();
  assert.deepEqual((await read()).winter,saved.winter);
  await page.tap('#settings');
  await page.tap('#language-tab');
  await page.tap('[name=language][value=en]');
  await page.tap('#preferences .primary');
  await page.tap('#account');
  await page.tap('#tycoon');
  await page.tap('#profile-pass');
  await page.setViewportSize({width:320,height:568});
  assert.match(await page.innerText('#winter-banner'),/Winter Fair/);
  assert.match(await page.innerText('[data-winter=premium]'),/✓ Premium/);
  for(const tab of ['track','quests','shop']){
    await tap(tab);
    assert.doesNotMatch(await page.innerText('#winter-pass'),/[а-яіїєґ]/i);
  }
  assert.match(await page.innerText('[data-winter=toggle-tree]'),/Hide/);
  assert.deepEqual(errors,[]);
});

test('Winter Fair company rewards, training and room shortcuts in both languages',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const key='free-vibe-clickers:game:studio:v1';
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const back=async()=>assert.ok(await page.evaluate(()=>window.handleGameBack()));
  const action=id=>page.tap('#tycoon-game [data-act="'+id+'"]');
  const sheet=id=>page.tap('#ty-panel [data-act="'+id+'"]');
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  await page.goto(origin+'/index.html');
  await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({
    chapter:20,line:-1,hardware:4,software:4,team:5,office:3,releases:12,finale:1,coins:1e7,
    winter:{season:1,xp:900,flakes:60},company:{round:1,sites:[{type:0,floors:1,crew:[8,2,0]}]}
  })),key);
  await page.reload();
  await page.tap('#pass');
  assert.match(await page.getAttribute('[data-winter=gift-f5]','aria-label'),/6000/);
  await page.tap('.snow-pip');
  assert.match(await page.innerText('[data-winter=gift-f30]'),/Піп/);
  await page.tap('[data-winter=collect]');
  assert.match(await page.innerText('#winter-details'),/ноутбук/);
  await page.tap('#winter-accept');
  const earned=await read();
  assert.equal(earned.winter.decor,24);
  assert.equal(earned.winter.claimed.length,9);
  assert.equal(earned.coins,1e7+20*(4050+1350));
  await back();
  await page.tap('#story');
  await page.waitForSelector('#ty-stage');
  for (const lang of ['uk','en']) {
    if (lang==='en') {
      await action('settings');
      await page.tap('#language-tab');
      await page.tap('[name=language][value=en]');
      await page.tap('#preferences .primary');
    }
    for (const [width,height] of [[320,568],[568,320]]) {
      await page.setViewportSize({width,height});
      assert.match(await page.innerText('#ty-room-hint'),lang==='uk'?/Торкнися кімнати/:/Tap the room/);
      assert.match(await page.innerText('#ty-equip'),lang==='uk'?/навчання/:/training/);
      await action('team');
      if (lang==='uk') await sheet('train-pip');
      else assert.doesNotMatch(await page.innerText('#ty-panel'),/[а-яіїєґ]/i);
      await back();
      await page.tap('#ty-stage');
      await sheet('edit');
      if (await page.isVisible('#ty-panel [data-act=movers-0-1]')) await sheet('movers-0-1');
      await action('cancel');
      await page.tap('#ty-nav [data-act=company]');
      assert.equal(await page.locator('#ty-panel [data-act=team]').count(),0);
      await sheet('visit-0');
      await page.tap(width===320?'#ty-room-hint':'#ty-stage');
      await sheet('edit');
      await action('cancel');
      await action('room');
      assert.ok(await page.locator('#ty-room-hint,#ty-equip,#ty-card,#ty-nav').evaluateAll(nodes=>
        nodes.every(n=>n.scrollWidth<=n.clientWidth+1 && n.scrollHeight<=n.clientHeight+1)));
    }
  }
  assert.equal((await read()).pipTraining,2);
  await page.reload();
  await page.tap('#team');
  assert.match(await page.innerText('#ty-panel'),/Pip[\s\S]*\+4 per 2s/);
  assert.equal(await page.locator('[data-act=train-pip]').count(),0);
  assert.deepEqual(errors,[]);
});

test('Studio story on a phone: cutscene, map, shopping, production, launch and replay',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:320,height:568},
    isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:2});
  t.after(()=>page.close());
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const tap=name=>page.tap('[data-act="'+name+'"]');
  const back=async()=>assert.ok(await page.evaluate(()=>window.handleGameBack()));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:studio:v1')));
  const canvas=page.locator('#ty-stage');
  await page.goto(origin+'/index.html');
  await page.tap('#story');
  await canvas.waitFor();
  assert.match(await page.innerText('#ty-card'),/Хочу створювати ігри/);
  await tap('next');
  await back();
  await page.reload();
  await page.tap('#story');
  await canvas.waitFor();
  assert.match(await page.innerText('#ty-card'),/маяк/);
  for(const lang of ['uk','en']) {
    if(lang==='en'){
      await tap('settings');
      await page.tap('#language-tab');
      await page.tap('[name=language][value=en]');
      await page.tap('#preferences .primary');
      await page.waitForSelector('#preferences[open]',{state:'detached'});
      assert.match(await page.innerText('#ty-card'),/lighthouse/);
    }
    for(const [width,height] of [[568,320],[320,568]]){
      await page.setViewportSize({width,height});
      await tap('help');
      for(const i of [0,1,2,3]){
        await page.tap('#guide-tab-'+i);
        assert.equal(await page.getAttribute('#guide-tab-'+i,'aria-selected'),'true');
        assert.ok(await page.isVisible('#guide-panel-'+i));
        assert.ok(await page.locator('#ty-guide .sheet-body').evaluate(el=>el.scrollWidth<=el.clientWidth && el.clientHeight>=100));
        if(lang==='en') assert.doesNotMatch(await page.innerText('#ty-guide'),/[а-яіїєґ]/i);
      }
      await back();
      assert.ok(await page.locator('#ty-card').evaluate(el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight+1));
    }
  }
  await tap('skip');
  for(const [kind,col] of [['hardware',.25],['software',.75]]){
    await page.tap('#ty-nav [data-act=city]');
    const {width,height}=await canvas.boundingBox();
    await canvas.tap({position:{x:width*col,y:height*.16}});
    if (kind==='hardware') {
      assert.ok(await page.isDisabled('[data-act=buy-hardware-1]'));
      await tap('seat-0-1');
    }
    await tap('buy-'+kind+'-1');
    assert.equal((await read())[kind],1);
    await tap('skip');
  }
  assert.equal((await read()).coins,0);
  await page.tap('#ty-nav [data-act=project]');
  await tap('pick-theme-2');
  await tap('start');
  const match=async()=>{
    const p=(await read()).project;
    const {width,height}=await canvas.boundingBox();
    const radius=Math.min(36,width*.102,height*.134);
    const y=height*(p.phase===2 ? .22+.25*((p.slot+p.hits+p.misses)%3) : .27);
    await canvas.tap({position:{x:width/2+(p.slot-1)*radius*2.95,y}});
  };
  await match();
  const saved=await read();
  assert.equal(saved.project.hits,1);
  await page.reload();
  await page.tap('#story');
  await canvas.waitFor();
  assert.deepEqual((await read()).project,saved.project);
  for(let step=1;step<12;step++){
    if(step===4) await tap('choice-2');
    await match();
  }
  await tap('publish');
  const result=await read();
  assert.equal(result.portfolio[0].hits,12);
  assert.equal(result.releases,1);
  assert.ok(result.coins>=240);
  await tap('ok');
  await tap('skip');
  await tap('journal');
  await tap('replay-0');
  assert.match(await page.innerText('#ty-card'),/make games/);
  await tap('skip');
  assert.equal((await read()).chapter,3);
  assert.equal((await read()).coins,result.coins);
  await back();
  await page.waitForSelector('#menu');
  assert.deepEqual(errors,[]);
});

test('Studio editor, post-premiere offices and offline earnings on a phone',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:320,height:568},
    isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:2});
  t.after(()=>page.close());
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const key='free-vibe-clickers:game:studio:v1';
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const tap=name=>page.tap('[data-act="'+name+'"]:visible');
  const sheet=name=>page.tap('#ty-panel [data-act="'+name+'"]');
  const close=()=>page.tap('#ty-panel [data-close]');
  const fit=async()=>{
    const overflow=await page.locator('.ty-hud, #ty-card, #ty-nav, #ty-equip, #ty-panel[open] #ty-list, #ty-panel[open] .sheet-heading')
      .evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1 || (n.id==='ty-card' && n.scrollHeight>n.clientHeight+1)).map(n=>n.id||n.className));
    assert.deepEqual(overflow,[]);
  };
  const now=Date.UTC(2027,5,1);
  await page.clock.setFixedTime(now);
  await page.goto(origin+'/index.html');
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
    chapter:2,line:-1,hardware:1,software:1,coins:800
  })),key);
  await page.reload();
  await page.tap('#story');
  await tap('edit');
  await sheet('movers-0-1');
  const canvas=page.locator('#ty-stage');
  const {x,y,width,height}=await canvas.boundingBox();
  await canvas.tap({position:{x:width*.25,y:height*.7}});
  await tap('flip');
  await tap('save');
  const layout=(await read()).depot.studios[0].layout[0];
  assert.ok(layout[0]<360 && layout[3]);
  await tap('edit');
  await page.mouse.move(x+width*.25,y+height*.63);
  await page.mouse.down();
  await page.mouse.move(x+width*.7,y+height*.63,{steps:4});
  await page.mouse.up();
  await tap('save');
  const dragged=(await read()).depot.studios[0].layout[0];
  assert.ok(dragged[0]>600 && dragged[3]);
  await tap('edit');
  await tap('reset');
  await tap('cancel');
  await tap('exit');
  assert.deepEqual((await read()).depot.studios[0].layout[0],dragged);
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
    chapter:20,line:0,hardware:4,software:4,team:5,office:3,releases:12,coins:1e7,finale:2,fans:3200,decor:7
  })),key);
  await page.reload();
  await page.tap('#story');
  await tap('skip');
  await tap('market');
  await fit();
  await sheet('acquire-0');
  await tap('manage');
  assert.equal(await page.locator('#ty-panel [data-act=hire-0]').count(),0);
  await sheet('seat-0-1');
  await sheet('install-1-1');
  await sheet('hire-0');
  await sheet('batch-1');
  await sheet('seat-0-5');
  await sheet('install-1-5');
  await sheet('hire-2');
  await sheet('upgrades');
  await sheet('focus-2');
  await sheet('upgrade');
  await sheet('expand');
  await close();
  const site=(await read()).company.sites[0];
  assert.deepEqual(site.crew,[1,0,5]);
  assert.equal(site.floors,2);
  assert.equal(site.gear,1);
  await tap('manage');
  await sheet('batch-2');
  await sheet('seat-0-12');
  await sheet('supplies');
  await sheet('manage');
  assert.equal((await read()).company.floor,1);
  await sheet('batch-2');
  await sheet('install-1-12');
  for (const [width,height] of [[568,320],[320,568]]) {
    await page.setViewportSize({width,height});
    await fit();
    assert.ok(await page.locator('#ty-panel [data-act=hire-0]').evaluate(el=>
      el.getBoundingClientRect().bottom<=document.getElementById('ty-list').getBoundingClientRect().bottom));
  }
  await sheet('hire-0');
  const afterHire=(await read()).company;
  assert.equal(afterHire.floor,1);
  assert.deepEqual(afterHire.sites[0].rooms[0],site.rooms[0]);
  assert.deepEqual(afterHire.sites[0].crew,[13,0,5]);
  assert.equal(await page.locator('#ty-panel [data-act^=hire]').count(),0);
  await fit();
  await sheet('swap');
  assert.ok(await page.isDisabled('#ty-panel [data-act=swapUp]'));
  assert.ok(await page.isDisabled('#ty-panel [data-act=exchange]'));
  await sheet('here-0');
  await sheet('there-2');
  await sheet('exchange');
  const swapped=(await read()).company.sites[0];
  assert.deepEqual(swapped.crew,afterHire.sites[0].crew);
  assert.notEqual(swapped.rooms[0].staff,site.rooms[0].staff);
  await sheet('floorDown');
  assert.equal((await read()).company.floor,0);
  await close();
  await tap('edit');
  await sheet('movers-0-1');
  await tap('design');
  await tap('plan-1');
  await tap('color-2');
  await tap('save');
  await page.reload();
  assert.equal(await page.innerText('#story'),'Компанія');
  await page.clock.setFixedTime(now+3600000);
  await page.tap('#story');
  await page.waitForSelector('#tycoon-game[data-view=branch]');
  await tap('payout');
  assert.deepEqual((await read()).company.sites[0].rooms.map(r=>r.staff),swapped.rooms.map(r=>r.staff));
  await tap('help');
  assert.equal(await page.getAttribute('#guide-tab-3','aria-selected'),'true');
  await page.tap('#controls-dialog [data-close]');
  assert.ok((await read()).company.science>=150);
  assert.equal((await read()).company.sites[0].plan,1);
  assert.equal((await read()).company.sites[0].color,2);
  assert.ok(await page.isDisabled('#ty-card [data-act=payout]'));
  await page.tap('#ty-nav [data-act=company]');
  await sheet('lab');
  await sheet('research-0');
  await sheet('deals');
  await sheet('deal-0');
  await sheet('company');
  await sheet('markets');
  await sheet('distribute-0');
  await sheet('company');
  await sheet('market');
  await sheet('acquire-2');
  const saved=(await read()).company;
  assert.equal(saved.round,1);
  assert.equal(saved.tech[0],1);
  assert.equal(saved.markets[0],1);
  assert.equal(saved.sites.length,2);
  assert.deepEqual(saved.sites[0].crew,swapped.crew);
  await tap('settings');
  await page.tap('#language-tab');
  await page.tap('[name=language][value=en]');
  await page.tap('#preferences .primary');
  for (const [width,height] of [[568,320],[320,568]]) {
    await page.setViewportSize({width,height});
    await tap('edit');
    await fit();
    await tap('cancel');
    await tap('manage');
    await fit();
    await sheet('upgrades');
    await fit();
    assert.doesNotMatch(await page.innerText('#ty-panel'),/[а-яіїєґ]/i);
    await close();
    await page.tap('#ty-nav [data-act=company]');
    for (const key of ['market','company','lab','deals','company','markets']) {
      await sheet(key);
      await fit();
      assert.doesNotMatch(await page.innerText('#ty-panel'),/[а-яіїєґ]/i);
    }
    await close();
  }
  await page.tap('#ty-nav [data-act=company]');
  await sheet('visit-0');
  assert.match(await page.innerText('#ty-heading'),/Harbor loft/);
  await tap('room');
  await tap('edit');
  await tap('prev');
  await tap('toggle');
  await tap('save');
  assert.equal((await read()).depot.studios[3].layout[9][2],true);
  assert.deepEqual(errors,[]);
});

test('Storage deliveries between the attic, studio and individual office floors',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:320,height:568},isMobile:true,
    hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const key='free-vibe-clickers:game:studio:v1';
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const tap=id=>page.tap('#tycoon-game [data-act="'+id+'"]');
  const sheet=id=>page.tap('#ty-panel [data-act="'+id+'"]');
  const close=()=>page.tap('#ty-panel [data-close]');
  await page.goto(origin+'/index.html');
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
    chapter:20,line:-1,hardware:4,software:4,team:5,office:3,releases:12,coins:1e6,finale:1,
    winter:{decor:7,displayed:7},company:{sites:[{type:0,floors:2,crew:[1,0,0],gear:0}]}
  })),key);
  await page.reload();
  await page.tap('#story');
  await tap('depot');
  await sheet('rack-0-1');
  await sheet('supplies');
  await sheet('lot-1');
  await sheet('stock-5-5');
  await sheet('depot');
  assert.ok(await page.isDisabled('#ty-panel [data-act=take-5-1]'));
  await sheet('movers-0-1');
  await sheet('fixtures');
  await sheet('send-4-1');
  await sheet('send-9-1');
  await sheet('addresses');
  await sheet('studio-0');
  await sheet('lot-1');
  await sheet('take-5-3');
  assert.ok(await page.isDisabled('#ty-panel [data-act=take-5-1]'));
  assert.equal((await read()).depot.stock[5],2);
  await close();
  await tap('edit');
  await tap('pack');
  await sheet('dispatch');
  await sheet('addresses');
  await sheet('destination-0');
  await sheet('floorUp');
  await sheet('fixtures');
  await sheet('seat-0-1');
  await sheet('depot');
  await sheet('take-4-1');
  await sheet('take-9-1');
  await sheet('take-5-1');
  await close();
  await tap('edit');
  await tap('nextItem');
  await tap('flip');
  await tap('save');
  await page.reload();
  await page.tap('#story');
  await page.waitForSelector('#tycoon-game[data-view=branch]');
  const saved=await read();
  assert.equal(saved.company.floor,1);
  assert.deepEqual(saved.company.sites[0].rooms[1].pc,[4]);
  assert.equal(saved.company.sites[0].rooms[1].layout[30][3],true);
  assert.equal(saved.depot.display[1],'0.1');
  assert.equal(saved.depot.studios[0].props.filter(Boolean).length,2);
  assert.equal(saved.depot.stock[5],2);
  for(const lang of ['uk','en']) {
    if (lang==='en') {
      await tap('settings');
      await page.tap('#language-tab');
      await page.tap('[name=language][value=en]');
      await page.tap('#preferences .primary');
    }
    for(const [width,height] of [[320,568],[568,320]]) {
      await page.setViewportSize({width,height});
      await tap('depot');
      for(const tab of ['fixtures','supplies','depot','addresses']) {
        await sheet(tab);
        assert.ok(await page.locator('#ty-list').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        if(lang==='en') assert.doesNotMatch(await page.innerText('#ty-panel'),/[а-яіїєґ]/i);
      }
      await close();
    }
  }
  assert.deepEqual(errors,[]);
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
    assert.deepEqual(await find('#preferences').boundingBox(), {x: 0, y: 0, width, height});
    for (const tab of ['ui', 'language', 'sound']) {
      await tap('#' + tab + '-tab');
      assert.equal(await find('#preferences [role=tabpanel]:visible').getAttribute('id'), tab + '-panel');
      assert.ok(await find('#preferences .sheet-body').evaluate(el => el.scrollHeight <= el.clientHeight));
    }
    const music = find('#music');
    const originalMusic = await music.isChecked();
    await tap('label:has(#music)');
    assert.equal(await music.isChecked(), !originalMusic);
    await find('#music-volume').fill('65');
    assert.equal(await find('#music-volume-value').innerText(), '65%');
    const sound = find('#sound');
    const originalSound = await sound.isChecked();
    await tap('label:has(#sound)');
    assert.equal(await sound.isChecked(), !originalSound);
    await find('#sound-volume').fill('80');
    assert.equal(await find('#sound-volume-value').innerText(), '80%');
    await tap('#preferences .primary');
    await tap('[data-game=arrow-cube] button');
    assert.equal(await find('html').getAttribute('lang'), locale.slice(0, 2));
    await tap('#free-tab');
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
    const status = find('#game-announcement');
    const helpTitle = locale === 'uk-UA' ? 'Керування' : 'Controls';
    const tasksTitle = locale === 'uk-UA' ? 'Задачі рівня' : 'Level objectives';
    assert.equal(await help.innerText(), helpTitle);
    assert.equal(await status.innerText(), '');
    await assertTasks(0, 'active', 'locked');
    const tasksToggle = find('#level-tasks-toggle');
    assert.equal(await tasksToggle.getAttribute('aria-expanded'), 'true');
    await tasksToggle.tap();
    await find('.level-tasks.is-collapsed').waitFor();
    assert.equal(await tasksToggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await find('#level-task-list .level-task').count(), 2);
    for (const task of ['#path-task', '#arrow-task']) {
      assert.equal(await find(task + ' .task-mark svg:visible').count(), 1);
      assert.equal(await find(task + ' .task-count').isVisible(), true);
    }
    assert.equal(await find('#path-progress').isVisible(), false);
    await tasksToggle.tap();
    await find('.level-tasks:not(.is-folding):not(.is-collapsed)').waitFor();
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
    const [levelBox, pauseBox, hintBox] = await Promise.all([find('#level').boundingBox(), find('#pause').boundingBox(), find('#hint').boundingBox()]);
    assert.equal(hintBox.y, pauseBox.y);
    assert.ok(hintBox.x >= pauseBox.x + pauseBox.width && hintBox.x + hintBox.width < tasksBox.x);
    assert.equal(await find('#hint').getAttribute('aria-label'), locale === 'uk-UA' ? 'Підказка' : 'Hint');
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
      assert.equal(await controls.getByRole('tab', {selected: true}).innerText(), locale === 'uk-UA' ? 'Ходи' : 'Moves');
      await controls.getByRole('tab', {name: locale === 'uk-UA' ? 'Огляд' : 'View'}).tap();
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
    assert.equal(await find('#tools #hint').count(), 0);
    assert.equal(await find('#hint').isDisabled(), true);
    await tap('#back');
    await closed('#tools');
    await tap('#hint');
    assert.equal(await status.innerText(), locale === 'uk-UA' ? 'Ця стрілка відкриває шлях до перемоги.' : 'This arrow clears the path to victory.');
    assert.equal(await find('.game-footer [role=status]').count(),0);
    assert.equal(await status.evaluate(el=>el.classList.contains('sr-only')),true);
    assert.equal(helpBox.y,actionBox.y);
    await tap('#pause');
    await tap('#leave');
    await tap('[data-game=arrow-cube] button');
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
    await tap('[data-game=arrow-cube] button');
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
      // Chrome can deliver the synthesized click after the final touch event.
      await recenter.evaluate(button => {
        window.recenterClicked = new Promise(resolve => button.addEventListener('click', () => resolve(true), {once:true}));
      });
      await recenter.tap();
      await page.waitForFunction(() => window.recenterClicked, null, {timeout: 2000});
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
    await tap('[data-game=arrow-cube] button');
    await tap('#resume-free');
    await assertTasks(blackArrows.length, 'done', 'active');
    await tap('#pause');
    await tap('#leave');

    const required = layout.required.length;
    await setSavedMoves(layout.required.filter(id => id !== lastRequired));
    await page.reload();
    await tap('[data-game=arrow-cube] button');
    await tap('#resume-free');
    await assertTasks(required - 1, 'active', 'locked');
    const tapHintedArrow = async id => {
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
    assert.equal(await find('#victory-stars').isVisible(), false);
    assert.equal(await find('#replay-level').innerText(), locale === 'uk-UA' ? 'Повторити рівень' : 'Replay level');
    await tap('#replay-level');
    await closed('#overlay');
    await assertTasks(0, 'active', 'locked');
    const replay = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).free, key);
    assert.equal(replay.seed, 0);
    assert.equal(replay.size, 9);
    assert.deepEqual(replay.removed, []);
    await tap('#pause');
    await tap('#leave');
    assert.equal(await find('#level-name').innerText(), locale === 'uk-UA' ? 'Рівень 1' : 'Level 1');
    assert.equal(await find('#level-meter').getAttribute('max'), '5');
    assert.equal(await find('#level-meter').getAttribute('value'), '0');

    await tap('[data-game=arrow-cube] button');
    await tap('#campaign-tab');
    await tap('#start-mode');
    await find('#game').waitFor();
    assert.equal(await find('#level-label').innerText(), locale === 'uk-UA' ? 'Рівень' : 'Level');
    assert.equal(await find('#level-count').innerText(), '1 / 100');
    assert.equal(await help.isVisible(), true);
    const [labelBox, countBox] = await Promise.all([find('#level-label').boundingBox(), find('#level-count').boundingBox()]);
    assert.ok(labelBox.y + labelBox.height <= countBox.y);
    assert.deepEqual(errors, []);
  });
}

test('Campaign victory animates three stars, plays chimes and clears effects on advance', async t => {
  const page = await browser.newPage({
    viewport: {width: 360, height: 640}, isMobile: true, hasTouch: true, reducedMotion: 'no-preference',
  });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  const level = makeLevel(1);
  await page.goto(origin + '/index.html');
  await page.evaluate(removed => {
    localStorage.setItem('free-vibe-clickers:game:arrow-cube:v1', JSON.stringify({
      generator: 4, campaign: {level: 1, removed},
    }));
    localStorage.setItem('free-vibe-clickers:settings:v1', JSON.stringify({sound: true}));
  }, level.pieces.slice(1).map(piece => piece.id));
  await page.reload();
  await page.evaluate(() => {
    window.bgmStarted = 0;
    window.victoryAudioStarted = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (this.buffer && this.buffer.duration > 20) window.bgmStarted++;
      else if (this.buffer && this.buffer.duration > 2.5) window.victoryAudioStarted++;
      return start.apply(this, args);
    };
  });
  await page.tap('[data-game=arrow-cube] button');
  await page.waitForFunction(() => window.bgmStarted > 0);
  await page.tap('#start-mode');
  await page.tap('#hint');
  const [, x, y] = level.pieces[0].path.at(-1);
  const offset = cell => ((2 * cell + 1) / level.size - 1) * 360 * .34;
  await page.touchscreen.tap(180 + offset(x), 320 + offset(y));
  await page.waitForSelector('#victory-stars');
  assert.ok(await page.locator('.victory-confetti i').count() > 0);
  const delays = await page.locator('#victory-stars .earned').evaluateAll(stars =>
    stars.map(star => parseFloat(getComputedStyle(star).animationDelay)));
  assert.ok(delays.length === 3 && delays[0] < delays[1] && delays[1] < delays[2]);
  assert.ok(await page.evaluate(() => window.victoryAudioStarted > 0));
  await page.tap('#resume');
  assert.equal(await page.innerText('#level-count'), '2 / 100');
  assert.equal(await page.locator('.victory-confetti, #victory-stars i').count(), 0);
  await page.tap('#pause');
  await page.tap('#menu-choose-level');
  await page.tap('.level-trail [value="1"]');
  assert.equal(await page.innerText('#level-count'), '1 / 100');
  assert.equal(await page.locator('dialog[open]').count(), 0);
});

test('Aurora Lights swaps, saves, upgrades the valley and replays seeded missions',async t=>{
  const key='free-vibe-clickers:game:aurora:v1';
  for(const [locale,width,height] of [['uk-UA',320,568],['en-US',667,320]]){
    const page=await browser.newPage({locale,viewport:{width,height},isMobile:true,hasTouch:true,
      reducedMotion:locale==='uk-UA' ? 'no-preference' : 'reduce'});
    t.after(()=>page.close());
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const tap=id=>page.tap('#'+id);
    const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const idle=()=>page.waitForSelector('#aurora-board[aria-busy=false]');
    const board=page.locator('#aurora-board');
    const point=async i=>{
      const {x,y,width,height}=await board.boundingBox();
      const [u,v]=cellCenter(i);
      return [x+u*width,y+v*height];
    };
    const start=async()=>{
      await tap('play-aurora');
      await tap('start-mode');
      await idle();
    };
    await page.goto(origin+'/index.html');
    await start();
    assert.equal(await page.isVisible('#aurora-area canvas'),true);
    for(const viewport of [{width:height,height:width},{width,height}]){
      await page.setViewportSize(viewport);
      const bounds=await board.boundingBox();
      assert.ok(bounds.width>=270 && Math.abs(bounds.width-bounds.height)<2);
      assert.ok(await board.evaluate(el=>{
        const a=el.getBoundingClientRect();
        return [...document.querySelectorAll('.game-topbar button,.game-footer button,.aurora-mission')].every(node=>{
          const b=node.getBoundingClientRect();
          return b.right<=a.left || b.left>=a.right || b.bottom<=a.top || b.top>=a.bottom;
        });
      }));
      await tap('controls-help');
      for(const tab of await page.locator('.guide-tabs button').all()){
        await tab.tap();
        assert.equal(await tab.getAttribute('aria-selected'),'true');
        assert.ok(await page.locator('#controls-dialog .sheet-body').evaluate(el=>el.scrollWidth<=el.clientWidth));
        if(locale==='en-US') assert.doesNotMatch(await page.innerText('#controls-dialog'),/[а-яіїєґ]/i);
      }
      await page.tap('#controls-dialog [data-close]');
    }
    const initial=(await read()).boards[1];
    const [a,b]=auroraHint(initial);
    await page.mouse.move(...await point(a));
    await page.mouse.down();
    await page.mouse.move(...await point(b),{steps:4});
    await page.mouse.up();
    const moved=(await read()).boards[1];
    assert.deepEqual(moved,auroraPlay(initial,a,b).game);
    await tap('pause');
    await tap('leave');
    await start();
    assert.deepEqual((await read()).boards[1],moved);
    let game=moved;
    while(game.status==='playing'){
      await tap('hint');
      const [from,to]=auroraHint(game);
      await page.touchscreen.tap(...await point(from));
      if(from!==to) await page.touchscreen.tap(...await point(to));
      game=auroraPlay(game,from,to).game;
      await idle();
      if(game.status==='playing') assert.deepEqual((await read()).boards[1].board,game.board);
    }
    await page.waitForSelector('#overlay.is-victory');
    assert.equal((await read()).completed,1);
    await tap('aurora-village-win');
    await tap('aurora-build');
    const built=(await read()).village;
    assert.equal(built.reduce((a,b)=>a+b,0),1);
    await page.evaluate(()=>window.handleGameBack());
    await tap('resume');
    await tap('aurora-town');
    assert.ok(await page.isDisabled('#aurora-build'));
    assert.deepEqual((await read()).village,built);
    await page.evaluate(()=>window.handleGameBack());
    await tap('pause');
    await tap('leave');
    await tap('play-aurora');
    await tap('free-tab');
    await tap('free-size');
    await page.tap('#size-grid [value="16"]');
    await page.fill('#seed-input','0');
    await tap('start-mode');
    const free=(await read()).free;
    assert.equal(free.level,16);
    assert.equal(free.seed,0);
    await tap('aurora-hammer');
    await page.touchscreen.tap(...await point(free.board.indexOf(9)));
    await idle();
    const result=(await read()).free;
    assert.equal(result.moves,0);
    assert.equal(result.hammer,0);
    assert.ok(result.goals[9]<free.goals[9]);
    await tap('pause');
    await tap('restart');
    await idle();
    assert.deepEqual((await read()).free,free);
    assert.deepEqual(errors,[]);
  }
});


test('Every game has an illustrated, navigable mobile controls guide', async t => {
  for (const [locale, width, height] of [['uk-UA', 360, 640], ['en-US', 667, 320]]) {
    const context = await browser.newContext({locale, viewport: {width, height}, isMobile: true, hasTouch: true});
    t.after(() => context.close());
    const page = await context.newPage();
    await page.goto(origin + '/index.html');
    const games = await page.locator('[data-game]').evaluateAll(cards => cards.map(card => card.dataset.game));
    for (const game of games) {
      await page.tap(`[data-game="${game}"] button`);
      await page.tap('#start-mode');
      assert.equal(await page.locator('#status,.game-status,.game-footer [role=status]').count(),0,game);
      await page.tap('#controls-help');
      const dialog = page.locator('#controls-dialog');
      assert.ok(await dialog.locator('figure > svg').first().isVisible(), game);
      const tabs = dialog.getByRole('tab');
      const count = await tabs.count();
      for (let i = 0; i < Math.max(count, 1); i++) {
        if (count) await tabs.nth(i).tap();
        const panel = count ? dialog.getByRole('tabpanel') : dialog.locator('.sheet-body');
        assert.equal(await panel.count(), 1);
        assert.ok(await panel.locator('li').count() > 0, game);
        assert.equal(await panel.locator('li').count(), await panel.locator('.guide-icon > *').count());
        if (locale === 'en-US') assert.doesNotMatch(await dialog.innerText(), /[а-яіїєґ]/i, game);
        assert.ok(await dialog.locator('.sheet-body').evaluate(el => el.scrollWidth <= el.clientWidth), game);
      }
      if (count) {
        await page.keyboard.press('Home');
        assert.equal(await tabs.first().getAttribute('aria-selected'), 'true');
      }
      await dialog.locator('[data-close]').tap();
      await page.tap('#pause');
      await page.tap('#leave');
    }
  }
});

test('Controls move after level 3 and global preferences survive a relaunch', async t => {
  const page = await browser.newPage({
    locale: 'uk-UA', viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  const tap = selector => page.tap(selector);
  const back = async () => assert.equal(await page.evaluate(() => window.handleGameBack()), true);
  const level = makeLevel(3,3); // Resume a board saved before the edge limit.
  await page.clock.install();
  await page.goto(origin + '/index.html');
  await page.evaluate(removed => {
    localStorage.setItem('free-vibe-clickers:game:arrow-cube:v1', JSON.stringify({
      generator: 3, campaign: {level: 3, removed},
    }));
    localStorage.setItem('free-vibe-clickers:settings:v1', JSON.stringify({sound: false, vibration: true}));
  }, level.required);
  await page.reload();
  await tap('[data-game=arrow-cube] button');
  await tap('#start-mode');
  assert.equal(await page.isVisible('#controls-help'), true);
  await page.clock.fastForward(6000);
  assert.equal(await page.getAttribute('#level-tasks-toggle', 'aria-expanded'), 'true');
  await tap('#hint');
  const [, x, y] = level.pieces[0].path.at(-1);
  const offset = cell => ((2 * cell + 1) / level.size - 1) * 320 * .34;
  await page.touchscreen.tap(160 + offset(x), 284 + offset(y));
  await page.waitForSelector('#victory-stars');
  assert.equal(await page.locator('#victory-stars .earned').count(), 1);
  assert.equal(await page.locator('.victory-confetti').count(), 0);
  assert.equal(await page.locator('#victory-stars').evaluate(el => el.getAnimations({subtree:true}).length), 0);
  await tap('#resume');
  assert.equal(await page.innerText('#level-count'), '4 / 100');
  assert.equal(await page.isVisible('#controls-help'), false);
  assert.equal(await page.getAttribute('#level-tasks-toggle', 'aria-expanded'), 'true');
  await page.clock.fastForward(4100);
  assert.equal(await page.isVisible('.level-tasks.is-collapsed'), true);
  assert.equal(await page.isVisible('.level-tasks.is-folding'), false);
  await tap('#hint');
  await tap('#pause');
  await tap('#restart + #menu-controls');
  await back();
  assert.equal(await page.isVisible('#tools'), true);
  await tap('#game-settings');
  assert.equal(await page.isChecked('#sound'), false);
  await tap('#ui-tab');
  assert.equal(await page.isChecked('[name=controls][value=auto]'), true);
  await tap('[name=controls][value=screen]');
  await tap('#language-tab');
  await tap('[name=language][value=en]');
  assert.equal(await page.innerText('#preferences-title'), 'Settings');
  await back();
  await page.waitForSelector('#menu-controls', {state: 'hidden'});
  assert.equal(await page.innerText('#tools-title'), 'Game menu');
  await tap('#back');
  assert.equal(await page.isVisible('#controls-help'), true);
  assert.equal(await page.innerText('#level-label'), 'Level');
  assert.equal(await page.innerText('#game-announcement'), 'This arrow clears the path to victory.');
  await tap('#pause');
  await tap('#leave');
  assert.equal(await page.innerText('[data-game=arrow-cube] button'), 'Play');
  await page.reload();
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  await tap('#settings');
  assert.equal(await page.isChecked('#sound'), false);
  await tap('#ui-tab');
  assert.equal(await page.isChecked('[name=controls][value=screen]'), true);
  await tap('[name=controls][value=menu]');
  await tap('#language-tab');
  await tap('[name=language][value=system]');
  await tap('#preferences .primary');
  assert.equal(await page.innerText('[data-game=arrow-cube] button'), 'Грати');
  await tap('[data-game=arrow-cube] button');
  await tap('#choose-level');
  assert.equal(await page.locator('.level-trail button[value="3"] .earned').count(), 1);
  await back();
  await tap('#free-tab');
  await tap('#start-mode');
  assert.equal(await page.isVisible('#controls-help'), false);
  await tap('#pause');
  assert.equal(await page.innerText('#restart + #menu-controls'), 'Керування');
  await tap('#menu-controls');
  assert.equal(await page.innerText('#controls-title'), 'Керування');
});

test('Rotation keeps the map position, guide, pause menu and active board', async t => {
  const portrait = {width: 320, height: 667}, landscape = {width: 667, height: 320};
  const page = await browser.newPage({locale:'uk-UA', viewport:portrait, isMobile:true, hasTouch:true});
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  await page.goto(origin + '/index.html');
  await page.tap('[data-game=arrow-cube] button');
  await page.setViewportSize(landscape);
  await page.waitForSelector('#choose-level');
  assert.ok(await page.locator('#launch .sheet-body').evaluate(el => el.scrollHeight <= el.clientHeight));
  await page.tap('#choose-level');
  const node = page.locator('.level-trail button[value="57"]');
  await node.evaluate(el => el.scrollIntoView({block:'center'}));
  await node.tap();
  await page.setViewportSize(portrait);
  await page.tap('#locked-level button');
  // The viewport can change one frame before ResizeObserver restores the scroll.
  const waitForStop = width => page.waitForFunction(width => {
    const el = document.querySelector('.level-trail button[value="57"]');
    const box = el.getBoundingClientRect();
    const viewport = el.closest('.map-scroll').getBoundingClientRect();
    return innerWidth === width && box.top >= viewport.top && box.bottom <= viewport.bottom;
  }, width, {timeout: 1500});
  await waitForStop(320);
  await page.setViewportSize(landscape);
  await waitForStop(667);
  await page.tap('#locate-level');
  await page.tap('.level-trail [aria-current]');
  await page.tap('#hint');
  const status = await page.innerText('#game-announcement');
  await page.tap('#pause');
  await page.setViewportSize(portrait);
  await page.tap('#back');
  await page.setViewportSize(landscape);
  await page.waitForSelector('#hint:enabled');
  assert.equal(await page.innerText('#game-announcement'), status);
  assert.equal(await page.innerText('#level-count'), '1 / 100');
});

test('Winter trail changes all five scenes with the system theme without moving stops',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:360,height:740},
    colorScheme:'dark',isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  await page.goto(origin+'/index.html');
  await page.tap('#play-arrow-cube');
  const preview=()=>page.locator('#choose-level').evaluate(el=>getComputedStyle(el,'::before').backgroundImage);
  assert.match(await preview(),/market-night\.webp/);
  await page.tap('#choose-level');
  const stops=()=>page.locator('.level-trail button').evaluateAll(nodes=>nodes.map(el=>[el.offsetLeft,el.offsetTop]));
  const images=()=>page.locator('.map-scene').evaluateAll(async nodes=>{
    const urls=[...new Set(nodes.map(el=>getComputedStyle(el).backgroundImage.slice(5,-2)))];
    for(const url of urls){
      const img=new Image();
      img.src=url;
      await img.decode();
      if(img.width*2!==img.height) throw Error('Invalid trail section '+url);
    }
    return urls;
  });
  const dark=await images(),positions=await stops();
  assert.equal(dark.length,5);
  assert.ok(dark.every(url=>url.endsWith('-night.webp')));
  await page.emulateMedia({colorScheme:'light'});
  await page.waitForSelector('html[data-theme=light]');
  assert.deepEqual(await images(),dark.map(url=>url.replace('-night.webp','.webp')));
  assert.deepEqual(await stops(),positions);
  assert.match(await preview(),/market\.webp/);
});

test('Winter trail gates levels and preserves the current board during replays', async t => {
  const page = await browser.newPage({
    locale: 'uk-UA', viewport: {width: 360, height: 740}, isMobile: true, hasTouch: true,
  });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  const key = 'free-vibe-clickers:game:arrow-cube:v1';
  const save = (level, removed) => page.evaluate(({key,level,removed}) => {
    localStorage.setItem(key, JSON.stringify({generator:3,campaign:{level,removed}}));
  }, {key,level,removed});
  const launchMap = async () => {
    await page.tap('[data-game=arrow-cube] button');
    await page.tap('#choose-level');
  };
  const node = n => page.locator(`.level-trail button[value="${n}"]`);
  await page.goto(origin + '/index.html');
  await save(12, [2]);
  await page.reload();
  await launchMap();
  assert.equal(await page.locator('.level-trail button').count(), 100);
  const playable = page.locator('.level-trail button:not(.locked)');
  assert.equal(await playable.count(), 12);
  assert.equal(await page.locator('.map-scene').evaluateAll(scenes =>
    new Set(scenes.map(scene => getComputedStyle(scene).backgroundImage)).size), 5);
  assert.equal(await node(12).getAttribute('aria-current'), 'step');
  await node(13).tap();
  await page.waitForFunction(() => document.querySelector('#guide-words').textContent.length > 0);
  assert.ok((await page.textContent('#guide-rest')).length > 0);
  await page.tap('.guide-bubble p');
  assert.match(await page.textContent('#guide-words'), /пройди рівень 12/);
  assert.equal(await page.textContent('#guide-rest'), '');
  await page.evaluate(() => window.handleGameBack());
  assert.equal(await page.isVisible('#level-map'), true);
  await node(15).tap();
  assert.match(await page.textContent('#locked-description'), /попередні рівні/);
  await page.tap('#locked-level .guide-bubble button');
  await node(100).scrollIntoViewIfNeeded();
  assert.ok((await node(100).boundingBox()).y >= 64);
  await page.emulateMedia({reducedMotion:'reduce'});
  await node(100).tap();
  assert.match(await page.textContent('#guide-words'), /85–100 поки недоступні/);
  assert.equal(await page.isVisible('#game'), false);
  await page.tap('#locked-level button');
  await page.tap('#locate-level');
  assert.ok((await node(12).boundingBox()).y < 740);
  await page.evaluate(() => window.handleGameBack());
  assert.equal(await page.isVisible('#launch'), true);
  await page.tap('#choose-level');
  await node(10).tap();
  assert.equal(await page.innerText('#level-count'), '10 / 100');
  await page.tap('#pause');
  await page.tap('#leave');
  await page.reload();
  await launchMap();
  await node(12).tap();
  assert.equal(await page.innerText('#level-count'), '12 / 100');
  assert.match(await page.innerText('#path-count'), /^1 \//);
  await page.tap('#pause');
  await page.tap('#leave');
  for (const [won, unlocked] of [[12,13],[84,84]]) {
    await save(won, [0]);
    await page.reload();
    await launchMap();
    assert.equal(await playable.count(), unlocked);
    assert.equal(await node(unlocked+1).getAttribute('aria-controls'), 'locked-level');
  }
});

test('Objective preview counts active play, respects manual choices and resets on restart', async t => {
  const page = await browser.newPage({
    locale: 'en-US', viewport: {width: 667, height: 320}, isMobile: true, hasTouch: true,
  });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  await page.clock.install();
  await page.goto(origin + '/index.html');
  const toggle = page.locator('#level-tasks-toggle');
  const panel = page.locator('.level-tasks');
  const expanded = () => toggle.getAttribute('aria-expanded');
  await page.tap('[data-game=arrow-cube] button');
  await page.tap('#free-tab');
  await page.tap('#start-mode');
  const full = await panel.boundingBox();
  await page.clock.fastForward(2000);
  await page.tap('#pause');
  await page.clock.fastForward(8000);
  assert.equal(await expanded(), 'true');
  await page.tap('#back');
  await page.waitForSelector('#hint:enabled');
  await page.clock.fastForward(2200);
  await page.waitForSelector('.level-tasks.is-collapsed');
  const small = await panel.boundingBox();
  assert.ok(small.width < full.width && small.height < full.height);
  assert.equal(small.x + small.width, full.x + full.width);
  assert.equal(small.y, full.y);
  await toggle.tap();
  await page.clock.fastForward(6000);
  assert.equal(await expanded(), 'true');
  await page.waitForSelector('.level-tasks:not(.is-folding)');
  assert.deepEqual(await panel.boundingBox(), full);
  await page.tap('#pause');
  await page.tap('#restart');
  await page.waitForSelector('#hint:enabled');
  assert.equal(await expanded(), 'true');
  await page.clock.fastForward(4100);
  await page.waitForSelector('.level-tasks.is-collapsed');
  await page.tap('#pause');
  await page.tap('#new-free');
  await page.waitForSelector('#hint:enabled');
  assert.equal(await expanded(), 'true');
  // Reverse halfway through the fold, before the automatic preview expires.
  await toggle.evaluate(button => {
    button.click();
    const panel = button.closest('.level-tasks');
    const animations = panel.getAnimations({subtree: true});
    if (!animations.length) throw new Error('Missing fold animation');
    for (const animation of animations) animation.currentTime = 150;
    const mid = panel.getBoundingClientRect();
    button.click();
    return {width: mid.width, height: mid.height, right: mid.right};
  }).then(mid => {
    assert.ok(mid.width > small.width && mid.width < full.width);
    assert.ok(mid.height > small.height && mid.height < full.height);
    assert.equal(mid.right, full.x + full.width);
  });
  await page.waitForSelector('.level-tasks:not(.is-folding)');
  await page.clock.fastForward(6000);
  assert.equal(await expanded(), 'true');
  assert.deepEqual(await panel.boundingBox(), full);
});

const shopInspect = page => page.evaluate(() => document.querySelector('#shelves').inspect());
const shopSlot = async (page, index) => {
  const info = await shopInspect(page);
  const slot = info.slots.find(entry => entry.slot === index);
  assert.ok(slot, `Missing slot ${index}`);
  return slot;
};
const tapShopSlot = async (page, index) => {
  const s = await shopSlot(page, index);
  await page.touchscreen.tap(s.x + s.width / 2, s.y + s.height / 2);
};
const tapSuggested = async page => {
  const info = await shopInspect(page);
  const s = info.slots.find(entry => entry.suggested);
  assert.ok(s, 'Missing suggested slot');
  await page.touchscreen.tap(s.x + s.width / 2, s.y + s.height / 2);
  return s;
};
const dragShopSlot = async (page, from, to) => {
  const a = await shopSlot(page, from);
  const b = await shopSlot(page, to);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
  await page.mouse.up();
};

test('Sweet Shop loses the three vacancies on level 3 and retries the same puzzle',async t=>{
  const page=await browser.newPage({locale:'en-US',isMobile:true,hasTouch:true,viewport:{width:320,height:568}});
  t.after(()=>page.close());
  await page.goto(origin+'/index.html');
  await page.evaluate(()=>localStorage.setItem('free-vibe-clickers:game:sweet-shop:v1',
    JSON.stringify({completed:2,boards:{}})));
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#start-mode');
  const places=async()=>(await shopInspect(page)).slots.filter(s=>s.item===0).length;
  assert.equal(await places(),3);
  await tapShopSlot(page,0);
  await tapShopSlot(page,5);
  assert.equal(await places(),0);
  assert.equal(await page.innerText('#overlay-title'),'No moves left');
  assert.ok(await page.isDisabled('#hint'));
  await page.tap('#resume');
  assert.equal(await places(),3);
  assert.equal(await page.innerText('#level-count'),'3 / 100');

  // Exiting to the games catalog from the defeat screen must reset the lost board and not replay the defeat jingle on reopen.
  await page.evaluate(()=>{
    window.lossJingles=0;
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer && this.buffer.duration>1.5 && this.buffer.duration<20) window.lossJingles++;
      return start.apply(this,args);
    };
  });
  await tapShopSlot(page,0);
  await tapShopSlot(page,5);
  assert.equal(await page.innerText('#overlay-title'),'No moves left');
  await page.waitForFunction(()=>window.lossJingles===1);
  await page.tap('#loss-exit');
  await page.locator('#catalog:visible').waitFor();
  assert.equal(await page.innerText('#level-name'),'Level 0');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:sweet-shop:v1')).boards[3]),undefined);
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#choose-level');
  await page.tap('.level-trail button[value="3"]');
  assert.equal(await page.isHidden('#overlay'),true);
  assert.equal(await places(),3);
  assert.equal(await page.isDisabled('#hint'),false);
  assert.equal(await page.evaluate(()=>window.lossJingles),1);

  // A lost free-play board also exits cleanly without offering to resume into defeat.
  await page.evaluate(()=>localStorage.setItem('free-vibe-clickers:game:sweet-shop:v1',JSON.stringify({
    completed:2,boards:{},preferredMode:'free',
    free:{size:4,generator:7,seed:7,moves:2,history:[],slots:[1,1,2,2,2,3,3,3,4,4,4,1]}
  })));
  await page.reload();
  await page.tap('[data-game=sweet-shop] button');
  assert.equal(await page.isHidden('#resume-free'),true);
  await page.tap('#start-mode');
  assert.equal(await page.isHidden('#replace-board'),true);
  assert.equal(await page.isHidden('#overlay'),true);
  assert.ok((await places())>0);
});

test('Sweet Shop counts only active time and awards every fifth match',async t=>{
  const page=await browser.newPage({locale:'en-US',hasTouch:true,isMobile:true,reducedMotion:'reduce',viewport:{width:390,height:844}});
  t.after(()=>page.close());
  await page.goto(origin+'/index.html');
  await page.clock.install();
  await page.evaluate(()=>{
    const slots=Array.from({length:12},(_,i)=>[i+1,i+1,0]).flat();
    slots.push(1,0,0,0,0,0);
    const queues=Array.from({length:14},()=>[]);
    queues[12]=Array.from({length:11},(_,i)=>[i+2,0,0]);
    localStorage.setItem('free-vibe-clickers:game:sweet-shop:v1',JSON.stringify({completed:0,boards:{
      1:{moves:1,history:[],slots,queues,budget:30,total:12,timeLeft:60000,belts:0}
    }}));
  });
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#start-mode');
  await page.tap('#pause');
  const paused=await page.innerText('#shop-clock b');
  await page.clock.fastForward(90000);
  assert.equal(await page.innerText('#shop-clock b'),paused);
  await page.tap('#back');
  await page.locator('#hint:enabled').waitFor();
  const durations=[];
  for(let i=0;i<11;i++) {
    await page.tap('#hint');
    await tapSuggested(page);
    durations.push(await page.evaluate(()=>document.querySelector('#shop-streak i').getAnimations()[0].effect.getTiming().duration));
  }
  assert.equal(durations[0],5000);
  assert.equal(durations[10],1000);
  assert.equal(await page.innerText('#shop-clock em'),'+5 s');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:sweet-shop:v1')).boards[1]);
  assert.equal(saved.history.filter(move=>move.timeBonus).length,2);
  assert.ok(saved.timeLeft>65000 && saved.timeLeft<=70000);
  await page.clock.fastForward(75000);
  await page.locator('#resume:visible').waitFor();
  assert.equal(await page.innerText('#overlay-title'),'Time is up');
  await page.tap('#loss-exit');
  await page.locator('#catalog:visible').waitFor();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:sweet-shop:v1')).boards[1]),undefined);
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#start-mode');
  assert.equal(await page.isHidden('#overlay'),true);
  assert.notEqual(await page.innerText('#shop-clock b'),'0:00');
  assert.equal(await page.isDisabled('#hint'),false);
});

test('Sweet Shop saves a shelf, awards stars and advances independently', async t => {
  const page = await browser.newPage({locale:'uk-UA',viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  t.after(()=>page.close());
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  const tap = selector=>page.tap(selector);
  async function play() {
    await page.goto(origin+'/index.html');
    await tap('[data-game=sweet-shop] button');
    await tap('#start-mode');
    await page.waitForSelector('#launch',{state:'hidden'});
  }
  await play();
  assert.equal((await shopSlot(page,0)).behind,10);
  await tapShopSlot(page,5);
  await tapShopSlot(page,2);
  assert.equal(await page.innerText('#triples-count'),'1 / 5');
  assert.equal((await shopSlot(page,0)).item,10);
  assert.equal((await shopInspect(page)).bursts.length,1);
  await tap('#shop-undo');
  assert.equal((await shopInspect(page)).bursts.length,0);
  assert.equal((await shopSlot(page,0)).item,5);
  assert.equal((await shopSlot(page,0)).behind,10);
  await dragShopSlot(page,5,0);
  assert.equal(await page.innerText('#triples-count'),'1 / 5');
  await page.evaluate(()=>window.handleGameBack());
  await tap('#leave');
  await play();
  assert.equal(await page.innerText('#triples-count'),'1 / 5');
  assert.equal((await shopSlot(page,0)).item,10);
  for(const i of [8,5,9,8]) await tapShopSlot(page,i);
  assert.equal(await page.innerText('#shop-streak'),'Комбо ×2');
  for(const i of [5,1,3,8]) await tapShopSlot(page,i);
  await page.waitForSelector('#resume:enabled');
  assert.equal(await page.locator('#victory-stars .earned').count(),3);
  await tap('#resume');
  // Level two hides the third coffee behind a single jar. Moving the jar
  // exposes the coffee without a match, and undo puts it back in storage.
  assert.equal((await shopSlot(page,3)).behind,12);
  for(const i of [3,11]) await tapShopSlot(page,i);
  assert.equal((await shopSlot(page,3)).item,12);
  assert.equal(await page.innerText('#triples-count'),'0 / 5');
  await tap('#shop-undo');
  assert.equal((await shopSlot(page,3)).behind,12);
  await tap('#pause');
  await tap('#leave');
  await tap('[data-game=sweet-shop] button');
  await tap('#choose-level');
  await tap('.level-trail button[value="1"]');
  assert.equal(await page.innerText('#level-count'),'1 / 100');
  await tap('#pause');
  await tap('#leave');
  await tap('[data-game=arrow-cube] button');
  await page.waitForSelector('#launch');
  assert.deepEqual(errors,[]);
});

test('Sweet Shop keeps vacancies unmarked and squashes goods on drop and match',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  await page.goto(origin+'/index.html');
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#start-mode');
  const unmarked=async()=>(await shopInspect(page)).slots.filter(s=>s.item===0).every(s=>!s.suggested);
  const checkSquash=(kind,targetId)=>page.evaluate(({kind,targetId})=>{
    const inspect=document.querySelector('#shelves').inspect();
    const low=inspect.sampleSquash(kind,targetId,78);
    const high=inspect.sampleSquash(kind,targetId,156);
    const pair=(a,b)=>a && b && a.height<b.height && a.width>b.width && Math.abs(a.bottom-b.bottom)<1;
    return Array.isArray(low) ? low.map((entry,i)=>pair(entry,high[i])) : [pair(low,high)];
  },{kind,targetId});
  const source=await shopSlot(page,5), target=await shopSlot(page,10);
  await page.mouse.move(source.x+source.width/2,source.y+source.height/2);
  await page.mouse.down();
  await page.mouse.move(target.x+target.width/2,target.y+target.height/2,{steps:4});
  assert.ok((await shopInspect(page)).dragging);
  assert.ok(await unmarked());
  await page.mouse.up();
  assert.deepEqual(await checkSquash('settle',10),[true]);
  await page.tap('#shop-undo');
  await tapShopSlot(page,5);
  assert.ok(await unmarked());
  await tapShopSlot(page,2);
  assert.deepEqual(await checkSquash('burst',0),[true,true,true]);
});

test('Sweet Shop resumes a single-row save and upgrades on restart',async t=>{
  const page=await browser.newPage({locale:'en-US',isMobile:true,hasTouch:true,viewport:{width:360,height:640},reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  await page.goto(origin+'/index.html');
  await page.evaluate(()=>localStorage.setItem('free-vibe-clickers:game:sweet-shop:v1',JSON.stringify({
    completed:0,boards:{},preferredMode:'free',
    free:{size:4,generator:1,seed:0,moves:1,history:[],slots:[1,1,0,2,2,1,3,3,2,3,0,0]}
  })));
  await page.reload();
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#resume-free');
  assert.equal((await shopInspect(page)).slots.filter(s=>s.behind).length,0);
  assert.equal(await page.innerText('#moves-count'),'1');
  await page.tap('#pause');
  await page.tap('#restart');
  await page.tap('#confirm-replace');
  assert.ok((await shopInspect(page)).slots.filter(s=>s.behind).length>0);
  for(let i=0;i<4;i++) {
    await page.tap('#hint');
    await tapSuggested(page);
    if(await page.isVisible('#shop-streak')) break;
  }
  assert.equal(await page.innerText('#shop-streak'),'Combo ×1');
  assert.equal((await shopInspect(page)).bursts.length,0);
  await page.tap('#pause');
  assert.equal(await page.locator('#shop-streak i').evaluate(el=>el.getAnimations()[0].playState),'paused');
  await page.evaluate(()=>window.handleGameBack());
  await page.waitForSelector('#hint:enabled');
  await page.locator('#shop-streak i').evaluate(el=>el.getAnimations()[0].finish());
  await page.waitForSelector('#shop-streak',{state:'hidden'});
});

test('Sweet Shop enforces shared locks on old saves and keeps a fixed camera',async t=>{
  const page=await browser.newPage({locale:'en-US',isMobile:true,hasTouch:true,viewport:{width:320,height:568}});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  await page.goto(origin+'/index.html');
  await page.evaluate(()=>localStorage.setItem('free-vibe-clickers:game:sweet-shop:v1',
    JSON.stringify({level:100,completed:99,boards:{},free:{size:40,slots:[1],moves:1}})));
  await page.reload();
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#free-tab');
  assert.ok(await page.isDisabled('#resume-free'));
  await page.tap('#campaign-tab');
  await page.tap('#choose-level');
  assert.equal(await page.locator('.level-trail .locked').count(),16);
  await page.tap('.level-trail [value="85"]');
  assert.match(await page.textContent('#locked-description'),/Levels 85–100/);
  await page.tap('#locked-level button');
  await page.tap('#level-map [data-close]');
  await page.tap('#start-mode');
  assert.equal(await page.innerText('#level-count'),'84 / 100');
  assert.equal(await page.locator('#recenter').count(),0);
  for(const [width,height] of [[320,568],[667,320]]) {
    await page.setViewportSize({width,height});
    // CSS can resize the canvas a frame before ResizeObserver updates its bitmap and camera.
    await page.waitForFunction(([w,h])=>{
      const canvas=document.querySelector('#shelves');
      const area=document.querySelector('#shelf-area');
      const dpr=Math.min(devicePixelRatio,3);
      return innerWidth===w && innerHeight===h &&
        canvas.width===Math.round(area.clientWidth*dpr) && canvas.height===Math.round(area.clientHeight*dpr) &&
        canvas.getBoundingClientRect().bottom<=document.querySelector('.game-footer').getBoundingClientRect().top;
    },[width,height]);
    const area=await page.locator('#shelf-area').boundingBox();
    const bounds=async()=>(await shopInspect(page)).boardBounds;
    const initial=await bounds();
    assert.ok(initial.width<=area.width && initial.height<=area.height);
    const x=area.x+area.width/2, y=area.y+area.height/2;
    await page.mouse.move(x,y);
    await page.mouse.wheel(0,240);
    const cdp=await page.context().newCDPSession(page);
    for(const [type,dx,r] of [['touchStart',0,45],['touchMove',25,45],['touchMove',35,70],['touchEnd',0,0]]) {
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd' ? [] :
        [{id:0,x:x+dx-r,y},{id:1,x:x+dx+r,y}]});
    }
    await cdp.detach();
    assert.deepEqual(await bounds(),initial);
    assert.ok(await page.isDisabled('#shop-undo'));
  }
});

test('Sweet Shop finishes the open campaign at 84 and returns to the catalog', async t=>{
  const page=await browser.newPage({locale:'en-US',isMobile:true,hasTouch:true,viewport:{width:667,height:320},reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(10000);
  await page.goto(origin+'/index.html');
  await page.evaluate(()=>localStorage.setItem('free-vibe-clickers:game:sweet-shop:v1',
    JSON.stringify({level:84,completed:83,boards:{}})));
  await page.reload();
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#start-mode');
  for(let i=0;i<400 && await page.isHidden('#resume');i++) {
    await page.tap('#hint');
    await tapSuggested(page);
  }
  assert.equal(await page.innerText('#locked-range'),'Levels 85–100');
  assert.ok(await page.isVisible('#victory-lock'));
  await page.tap('#resume');
  await page.waitForSelector('#catalog',{state:'visible'});
});

test('Sweet Shop moves within one shelf by drag or tap without exposing the back',async t=>{
  const page=await browser.newPage({locale:'en-US',isMobile:true,hasTouch:true,viewport:{width:360,height:640}});
  t.after(()=>page.close());
  await page.goto(origin+'/index.html');
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#start-mode');
  for(const drag of [true,false]) {
    if(drag) await dragShopSlot(page,0,2);
    else {await tapShopSlot(page,0);await tapShopSlot(page,2);}
    assert.equal((await shopSlot(page,0)).item,0);
    assert.equal((await shopSlot(page,2)).item,5);
    assert.equal((await shopSlot(page,0)).behind,10);
    await page.tap('#shop-undo');
    assert.equal((await shopSlot(page,0)).item,5);
  }
});

test('Sweet Shop extends the saved campaign beyond the original 30 levels', async t => {
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,viewport:{width:360,height:640}});
  t.after(()=>page.close());
  await page.goto(origin+'/index.html');
  await page.evaluate(()=>localStorage.setItem('free-vibe-clickers:game:sweet-shop:v1',
    JSON.stringify({level:30,completed:30,stars:{30:3},boards:{}})));
  await page.reload();
  await page.tap('[data-game=sweet-shop] button');
  assert.equal(await page.innerText('#campaign-note'),'Пройдено 30 з 100');
  await page.tap('#choose-level');
  assert.equal(await page.locator('.level-trail button').count(),100);
  assert.equal(await page.locator('.level-trail [value="30"] .earned').count(),3);
  assert.equal(await page.getAttribute('.level-trail [aria-current]','value'),'31');
  await page.tap('.level-trail [value="31"]');
  assert.equal(await page.innerText('#level-count'),'31 / 100');
  assert.equal((await shopInspect(page)).shelves.length,9);
});

test('Sweet Shop shares game menus, hints, free play and restart confirmation', async t => {
  const page=await browser.newPage({locale:'en-US',isMobile:true,hasTouch:true,viewport:{width:360,height:640}});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  const tap=selector=>page.tap(selector);
  const items=async()=>(await shopInspect(page)).slots.map(s=>s.item);
  const menu='[data-game=sweet-shop] button';
  await page.goto(origin+'/index.html');
  await tap(menu);
  await page.waitForSelector('#launch[open]');
  assert.deepEqual(await page.locator('#launch').getByRole('tab').allInnerTexts(),['Campaign','Record run','Builder']);
  await tap('#choose-level');
  await tap('.level-trail [value="2"]');
  assert.equal(await page.innerText('#locked-title'),'Level 2 is locked');
  await tap('#locked-level button');
  await tap('#level-map [data-close]');
  await tap('#free-tab');
  await tap('#free-size');
  assert.deepEqual(await page.locator('#size-grid button').evaluateAll(nodes=>nodes.map(n=>+n.value)),Array.from({length:18},(_,i)=>4+2*i));
  assert.match(await page.innerText('#size-picker .lock-badge'),/40 – 50/);
  await tap('#size-grid [value="8"]');
  await page.fill('#seed-input','0');
  await tap('#start-mode');
  assert.equal(await page.innerText('#level-label'),'Builder');
  assert.equal(await page.innerText('#level-count'),'Shelves: 8');
  const initial=await items();
  assert.equal(initial.length,24);
  await tap('#controls-help');
  await tap('#controls-dialog [data-close]');
  await tap('#hint');
  await tapSuggested(page);
  const changed=await items();
  assert.notDeepEqual(changed,initial);
  await tap('#pause');
  assert.equal(await page.innerText('#seed-note'),'Seed: 0 · shelves: 8 · Layers');
  await tap('#menu-choose-level');
  assert.equal(await page.innerText('#launch-title'),'Level generator');
  assert.equal(await page.isVisible('#resume-free'),false);
  await tap('#start-mode');
  await tap('#replace-board [data-close]');
  await tap('#launch [data-close]');
  assert.deepEqual(await items(),changed);
  await tap('#new-free');
  await tap('#replace-board [data-close]');
  await tap('#leave');
  await page.reload();
  await tap(menu);
  assert.equal(await page.getAttribute('#free-tab','aria-selected'),'true');
  await tap('#resume-free');
  assert.deepEqual(await items(),changed);
  await tap('#pause');
  await tap('#restart');
  await tap('#confirm-replace');
  assert.deepEqual(await items(),initial);
  await tap('#pause');
  await tap('#menu-choose-level');
  await tap('#shop-modes [value="belt"] + span');
  await page.fill('#seed-input','42');
  await tap('#start-mode');
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.equal(await page.getAttribute('#shelves','data-mode'),'belt');
  await tap('#pause');
  await tap('#leave');
  await tap(menu);
  await tap('#campaign-tab');
  await tap('#start-mode');
  assert.equal(await page.innerText('#level-count'),'1 / 100');
  await tap('#pause');
  assert.equal(await page.isVisible('#new-free'),false);
});

test('Sweet Shop selects mode separately, conceals the next item and restores sequential locks',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,viewport:{width:320,height:568},reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  const tap=selector=>page.tap(selector);
  const menu='[data-game=sweet-shop] button';
  const mode=value=>tap('#shop-modes [value="'+value+'"] + span');
  await page.goto(origin+'/index.html');
  await tap(menu);
  await tap('#free-tab');
  await tap('#free-size');
  await tap('#size-grid [value="14"]');
  await mode('belt');
  assert.ok(await page.isVisible('#shop-direction') && await page.isChecked('#shop-horizontal'));
  await tap('#shop-locks');
  await tap('#shop-single');
  await mode('fall');
  assert.ok(await page.isHidden('#shop-direction'));
  assert.equal(await page.isVisible('#shop-extras'),true);
  assert.equal(await page.isVisible('#shop-single-wrap'),false);
  assert.equal(await page.isVisible('#fall-note'),true);
  await mode('layers');
  assert.equal(await page.isVisible('#shop-single-wrap'),true);
  assert.ok(await page.isChecked('#shop-locks') && await page.isChecked('#shop-single'));
  await page.fill('#seed-input','42');
  await tap('#start-mode');
  assert.equal(await page.getAttribute('#shelves','data-mode'),'layers');
  let info=await shopInspect(page);
  assert.equal(info.shelves.length,14);
  assert.equal(info.slots.filter(s=>s.disabled && !info.shelves.find(sh=>sh.id===s.shelf).single).length,9);
  const active=async()=>(await shopInspect(page)).shelves.find(s=>s.activeLock)?.lockLeft;
  assert.equal(await active(),2);
  const getSingle=async()=>{
    const snap=await shopInspect(page);
    const shelf=snap.shelves.find(s=>s.single);
    const slots=snap.slots.filter(s=>s.shelf===shelf.id);
    return {shelf,slots,slot:slots[0]};
  };
  let single=await getSingle();
  assert.equal(single.slots.length,1);
  assert.equal(single.slot.behind,0);
  const count=single.shelf.count;
  const item=single.slot.item;
  assert.ok(count>=3);
  await tapShopSlot(page,single.slot.slot);
  const freeSlot=info.slots.find(s=>s.item===0 && !s.disabled && s.shelf!==single.shelf.id);
  await tapShopSlot(page,freeSlot.slot);
  assert.equal((await getSingle()).shelf.count,count-1);
  await tap('#shop-undo');
  assert.equal((await getSingle()).shelf.count,count);
  assert.equal((await getSingle()).slot.item,item);
  for(let i=0;i<40 && (await shopInspect(page)).shelves.filter(s=>s.locked).length===3;i++) {
    await tap('#hint');
    await tapSuggested(page);
  }
  assert.match(await page.innerText('#triples-count'),/^2 \//);
  assert.equal(await active(),3);
  await tap('#pause');
  await tap('#leave');
  await page.reload();
  await tap(menu);
  await tap('#resume-free');
  assert.equal(await active(),3);
  await tap('#shop-undo');
  assert.equal(await active(),1);
  assert.equal((await shopInspect(page)).shelves.filter(s=>s.locked).length,3);
  await tap('#pause');
  await tap('#restart');
  await tap('#confirm-replace');
  assert.equal(await active(),2);
  assert.equal((await getSingle()).slot.item,item);
});

for (const [size,mode] of [[22,'belt'],[36,'fall']]) {
  test('Sweet Shop free board '+size+' stays fixed during a triple',async t=>{
    const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,viewport:{width:360,height:640}});
    t.after(()=>page.close());
    page.setDefaultTimeout(5000);
    await page.goto(origin+'/index.html');
    await page.tap('[data-game=sweet-shop] button');
    await page.tap('#free-tab');
    await page.tap('#free-size');
    await page.tap('#size-grid [value="'+size+'"]');
    await page.tap('#shop-modes [value="'+mode+'"] + span');
    await page.fill('#seed-input','0');
    await page.tap('#start-mode');
    const total=freeBoard(size,0,{mode}).total;
    let info=await shopInspect(page);
    assert.equal(info.slots.filter(s=>s.behind).length>0,mode==='belt');
    assert.equal(await page.innerText('#triples-count'),'0 / '+total);
    assert.equal(info.shelves.length,size===36 ? 9 : size);
    const ids=async()=>(await shopInspect(page)).shelves.map(s=>s.id).sort((a,b)=>a-b);
    const initial=await ids();
    for(let step=0;step<6;step++) {
      await page.tap('#hint');
      const before=(await shopInspect(page)).boardBounds;
      await tapSuggested(page);
      if ((await page.innerText('#triples-count')).startsWith('1 /')) {
        const snap=await shopInspect(page);
        assert.ok(snap.flashes.length>0 && snap.bursts.length>0);
        assert.ok(await page.locator('#shelf-area').evaluate(area=>{
          const style=getComputedStyle(area);
          return style.overflow==='clip' && !area.scrollTop && !area.scrollLeft &&
            !document.scrollingElement.scrollTop;
        }));
        assert.deepEqual(snap.boardBounds,before);
        break;
      }
    }
    assert.equal(await page.innerText('#triples-count'),'1 / '+total);
    if(size===36) {
      await page.waitForFunction(()=>document.querySelector('#shelves').inspect().falling.length===0);
      const after=await ids();
      const removed=initial.filter(id=>!after.includes(id));
      assert.equal(removed.length,1);
      assert.deepEqual(after.filter(id=>!initial.includes(id)),[9+removed[0]%3]);
    }
    await page.tap('#shop-undo');
    assert.deepEqual(await ids(),initial);
    assert.equal(await page.innerText('#triples-count'),'0 / '+total);
  });
}

for(const [size,mode] of [[12,'fall'],[14,'belt']]) {
  test('Sweet Shop solves '+size+' shelves with reachable hints and restores a saved move',async t=>{
    const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,viewport:{width:360,height:640},reducedMotion:'reduce'});
    t.after(()=>page.close());
    page.setDefaultTimeout(10000);
    const open=async()=>{
      await page.goto(origin+'/index.html');
      await page.tap('[data-game=sweet-shop] button');
    };
    await open();
    await page.tap('#free-tab');
    await page.tap('#free-size');
    await page.tap('#size-grid [value="'+size+'"]');
    await page.tap('#shop-modes [value="'+mode+'"] + span');
    if(mode==='belt') await page.tap('#shop-vertical + span');
    await page.fill('#seed-input','0');
    await page.tap('#start-mode');
    const contents=async()=>(await shopInspect(page)).slots.map(s=>s.slot+'-'+s.item).sort();
    await page.tap('#hint');
    await tapSuggested(page);
    const saved=await contents();
    await page.tap('#pause');
    await page.tap('#leave');
    await open();
    if(mode==='belt') assert.ok(await page.isChecked('#shop-vertical'));
    await page.tap('#resume-free');
    assert.deepEqual(await contents(),saved);
    if(mode==='belt') assert.deepEqual((await shopInspect(page)).belts.map(b=>b.direction),['up','down']);
    let won=false;
    for(let i=0;i<220;i++) {
      if(!(await page.isHidden('#resume'))) { won=true; break; }
      await page.tap('#hint');
      const hit=await page.evaluate(()=>{
        const inspect=document.querySelector('#shelves').inspect();
        const target=inspect.slots.find(s=>s.suggested);
        if(!target) return {error:'missing hint'};
        const cx=target.x+target.width/2, cy=target.y+target.height/2;
        if(inspect.hitTest(cx,cy)!==target.slot) return {error:'unreachable slot '+target.slot};
        return {cx,cy};
      });
      assert.equal(hit.error,undefined,hit.error);
      await page.touchscreen.tap(hit.cx,hit.cy);
    }
    assert.ok(won,'Board should finish within 220 hint moves');
  });
}

test('Sweet Shop falling columns block all free shelves when an emptied shelf drops a full shelf',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,viewport:{width:360,height:640},reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  await page.goto(origin+'/index.html');
  await page.evaluate(()=>localStorage.setItem('free-vibe-clickers:game:sweet-shop:v1',
    JSON.stringify({completed:16,level:17,boards:{}})));
  await page.reload();
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#start-mode');
  assert.equal(await page.getAttribute('#shelves','data-mode'),'fall');
  const snap=await shopInspect(page);
  assert.equal(snap.slots.filter(s=>s.item===0).length,3);
  const trapShelf=snap.shelves.find(sh=>snap.slots.filter(s=>s.shelf===sh.id && s.item===0).length===2);
  const fromSlot=snap.slots.find(s=>s.shelf===trapShelf.id && s.item>0);
  const toSlot=snap.slots.find(s=>s.shelf!==trapShelf.id && s.item===0);
  await tapShopSlot(page,fromSlot.slot);
  await tapShopSlot(page,toSlot.slot);
  assert.equal((await shopInspect(page)).slots.filter(s=>s.item===0).length,0);
  assert.equal(await page.innerText('#overlay-title'),'Ходів більше немає');
  await page.tap('#resume');
  assert.equal(await page.isHidden('#overlay'),true);
  assert.equal((await shopInspect(page)).slots.filter(s=>s.item===0).length,3);
});

test('Sweet Shop loops horizontal rows at one shelf per 4.8 seconds and freezes during pause',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,viewport:{width:360,height:640}});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  const start=new Date('2026-04-10T12:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+1000));
  await page.goto(origin+'/index.html');
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#free-tab');
  await page.tap('#free-size');
  await page.tap('#size-grid [value="14"]');
  await page.tap('#shop-modes [value="belt"] + span');
  await page.tap('#start-mode');
  const positions=async()=>(await shopInspect(page)).belts.map(b=>b.firstX);
  const initial=await positions();
  await page.clock.runFor(1200);
  const moved=await positions();
  assert.ok(Math.abs(moved[0]-initial[0]+150/4)<1);
  assert.ok(Math.abs(moved[1]-initial[1]-150/4)<1);
  await page.tap('#pause');
  const paused=await positions();
  await page.clock.runFor(500);
  assert.deepEqual(await positions(),paused);
  await page.evaluate(()=>window.handleGameBack());
  await page.waitForSelector('#hint:enabled');
  await page.clock.runFor(4*4800-1200);
  const wrapped=await positions();
  assert.ok(wrapped.every((x,i)=>Math.abs(x-initial[i])<1));
});

test('Sweet Shop moves large vertical belts in opposite directions on Canvas and culls offscreen shelves',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,viewport:{width:360,height:640},deviceScaleFactor:2});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  const start=new Date('2026-04-10T12:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+1000));
  await page.goto(origin+'/index.html');
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#free-tab');
  await page.tap('#free-size');
  await page.tap('#size-grid [value="38"]');
  await page.tap('#shop-modes [value="belt"] + span');
  await page.tap('#shop-vertical + span');
  await page.tap('#start-mode');
  const initial=(await shopInspect(page)).belts;
  await page.clock.runFor(1200);
  const moved=(await shopInspect(page)).belts;
  assert.deepEqual(moved.map(b=>b.firstX),initial.map(b=>b.firstX));
  const distance=94*1200/3150;
  assert.ok(Math.abs(moved[0].firstY-initial[0].firstY+distance)<1);
  assert.ok(Math.abs(moved[1].firstY-initial[1].firstY-distance)<1);
  const metrics=await page.evaluate(()=>{
    const area=document.querySelector('#shelf-area');
    const canvas=document.querySelector('#shelves');
    const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    let painted=0;
    for(let i=3;i<data.length;i+=16) if(data[i]>0) painted++;
    const inspect=canvas.inspect();
    const visible=inspect.shelves.filter(s=>s.visible).length;
    const culled=inspect.shelves.filter(s=>!s.visible).length;
    const {y,height}=inspect.boardBounds;
    const hitSlots=inspect.slots.filter(s=>s.visible && s.y>=y && s.y+s.height<=y+height);
    return {
      tag:canvas.tagName,
      hits:hitSlots.filter(s=>inspect.hitTest(s.x+s.width/2,s.y+s.height/2)===s.slot).length,
      domChildren:area.querySelectorAll('*').length,
      svgCount:area.querySelectorAll('svg').length,
      painted,
      total:inspect.shelves.length,
      visible,
      culled
    };
  });
  assert.equal(metrics.tag,'CANVAS');
  assert.equal(metrics.domChildren,1);
  assert.equal(metrics.svgCount,0);
  assert.ok(metrics.painted>1000,'Canvas should draw shelf and item pixels');
  assert.equal(metrics.total,38);
  assert.equal(metrics.hits,39,'All 13 fully visible shelves should accept touches in all three slots');
  assert.ok(metrics.culled>=20 && metrics.visible<=17,`Expected offscreen belt shelves to be culled (${metrics.visible} visible, ${metrics.culled} culled)`);
});

test('Sweet Shop keeps staggered and stacked shelf joints straight without shadow bleed',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2.625});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  await page.goto(origin+'/index.html');
  await page.evaluate(()=>localStorage.setItem('free-vibe-clickers:game:sweet-shop:v1',
    JSON.stringify({completed:15,level:1,boards:{}})));

  // Level 10: staggered columns meet along x = 155 in board coordinates.
  // Neither column's shadow/extrude may bleed over the neighbor's post across row joints.
  await page.goto(origin+'/index.html');
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#choose-level');
  await page.tap('.level-trail button[value="10"]');
  const staggered=await page.evaluate(()=>{
    const area=document.querySelector('#shelf-area').getBoundingClientRect();
    const canvas=document.querySelector('#shelves');
    const ctx=canvas.getContext('2d');
    const dpr=window.devicePixelRatio;
    const {boardBounds:b,shelves}=canvas.inspect();
    const leftCol=shelves.filter(s=>Math.round((s.x-b.x)/b.scale)===10);
    const rightCol=shelves.filter(s=>Math.round((s.x-b.x)/b.scale)===160);
    const yStart=Math.max(Math.min(...leftCol.map(s=>s.y)),Math.min(...rightCol.map(s=>s.y)))+12;
    const yEnd=Math.min(Math.max(...leftCol.map(s=>s.y+s.height)),Math.max(...rightCol.map(s=>s.y+s.height)))-12;
    // Sample inside right column's left post (board x = 157.5, highlight band) from yStart to yEnd.
    const px=Math.round((b.x-area.left+157.5*b.scale)*dpr);
    let minAlpha=255, maxDelta=0, ref=null;
    for(let y=yStart;y<=yEnd;y+=2) {
      const py=Math.round((y-area.top)*dpr);
      const [r,g,bl,a]=ctx.getImageData(px,py,1,1).data;
      if(a<minAlpha) minAlpha=a;
      if(!ref) ref=[r,g,bl];
      else maxDelta=Math.max(maxDelta,Math.abs(r-ref[0]),Math.abs(g-ref[1]),Math.abs(bl-ref[2]));
    }
    return {minAlpha,maxDelta};
  });
  assert.equal(staggered.minAlpha,255,'Staggered vertical post joint must stay fully opaque');
  assert.ok(staggered.maxDelta<=6,`Staggered vertical post should not step or darken across joints (maxDelta=${staggered.maxDelta})`);

  // Level 11: stacked rows meet vertically without horizontal cracks across vertical uprights.
  await page.tap('#pause');
  await page.tap('#leave');
  await page.tap('[data-game=sweet-shop] button');
  await page.tap('#choose-level');
  await page.tap('.level-trail button[value="11"]');
  const stacked=await page.evaluate(()=>{
    const area=document.querySelector('#shelf-area').getBoundingClientRect();
    const canvas=document.querySelector('#shelves');
    const ctx=canvas.getContext('2d');
    const dpr=window.devicePixelRatio;
    const {boardBounds:b,shelves}=canvas.inspect();
    const leftCol=shelves.filter(s=>Math.round((s.x-b.x)/b.scale)===10);
    const y0=Math.min(...leftCol.map(s=>s.y))-area.top+6*b.scale;
    const y1=Math.max(...leftCol.map(s=>s.y+s.height))-area.top-6*b.scale;
    // Sample down the outer left upright (board x = 7.5) across all 3 row joints.
    const px=Math.round((b.x-area.left+7.5*b.scale)*dpr);
    let minAlpha=255, maxDelta=0, ref=null;
    for(let y=y0;y<=y1;y+=1) {
      const py=Math.round(y*dpr);
      const [r,g,bl,a]=ctx.getImageData(px,py,1,1).data;
      if(a<minAlpha) minAlpha=a;
      if(!ref) ref=[r,g,bl];
      else maxDelta=Math.max(maxDelta,Math.abs(r-ref[0]),Math.abs(g-ref[1]),Math.abs(bl-ref[2]));
    }
    return {minAlpha,maxDelta,rows:leftCol.length};
  });
  assert.equal(stacked.rows,4);
  assert.equal(stacked.minAlpha,255,'Stacked vertical upright must have no subpixel seam crack');
  assert.ok(stacked.maxDelta<=6,`Stacked vertical upright must stay continuous across row joints (maxDelta=${stacked.maxDelta})`);
});

const sudokuInspect = page => page.evaluate(() => document.querySelector('#sudoku-board').inspect());

test('Sudoku appears third in catalog, renders purely on Canvas, adapts keypad on rotation, and handles notes, undo, free play and 3-star victory', async t => {
  const page = await browser.newPage({
    locale: 'uk-UA',
    isMobile: true,
    hasTouch: true,
    viewport: {width: 360, height: 640},
    deviceScaleFactor: 2,
    reducedMotion: 'reduce'
  });
  t.after(() => page.close());
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.goto(origin + '/index.html');
  const gameIds = await page.locator('#catalog .game-card').evaluateAll(cards => cards.map(c => c.dataset.game));
  assert.deepEqual(gameIds, ['arrow-cube', 'sweet-shop', 'sudoku', 'aurora', 'jigsaw', 'mosaic', 'color-bastion', 'ember', 'skyfleet', 'nectar',
    'reef', 'grove', 'orbit', 'starpaws', 'prism', 'tide',
    'klondike','spider','freecell']);
  assert.equal(await page.innerText('[data-game=sudoku] h2'), 'Судоку');

  // Seeded free play, notes, mistakes, erase, undo, and persistence
  await page.tap('[data-game=sudoku] button');
  await page.tap('#free-tab');
  await page.tap('#free-size');
  assert.equal(await page.locator('#size-grid button').count(), 19);
  await page.tap('#size-grid [value="20"]');
  await page.fill('#seed-input', '7');
  await page.tap('#start-mode');
  await page.waitForSelector('#sudoku-board:visible');

  const canvasCheck = await page.evaluate(() => {
    const area = document.querySelector('#sudoku-area');
    const canvas = document.querySelector('#sudoku-board');
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let painted = 0;
    for (let i = 3; i < data.length; i += 16) if (data[i] > 0) painted++;
    return {
      tag: canvas.tagName,
      domChildren: area.querySelectorAll('*').length,
      svgCount: area.querySelectorAll('svg').length,
      painted,
      inspect: canvas.inspect()
    };
  });
  assert.equal(canvasCheck.tag, 'CANVAS');
  assert.equal(canvasCheck.domChildren, 1);
  assert.equal(canvasCheck.svgCount, 0);
  assert.ok(canvasCheck.painted > 1000);
  assert.equal(canvasCheck.inspect.layout, 'portrait');
  assert.equal(canvasCheck.inspect.animating, false, 'Static Sudoku board must not spin requestAnimationFrame');
  for (const key of canvasCheck.inspect.keys) {
    assert.ok(key.width >= 44 && key.height >= 44, `Portrait key ${key.digit} must meet 44x44px target (${key.width}x${key.height})`);
  }

  // Rotate to landscape 667x320 and switch language to English
  await page.setViewportSize({width: 667, height: 320});
  await page.waitForFunction(() => document.querySelector('#sudoku-board').inspect().layout === 'landscape');
  const landSnap = await sudokuInspect(page);
  for (const key of landSnap.keys) {
    assert.ok(key.width >= 44 && key.height >= 44, `Landscape key ${key.digit} must meet 44x44px target (${key.width}x${key.height})`);
  }
  await page.tap('#pause');
  await page.tap('#game-settings');
  await page.tap('#language-tab');
  await page.tap('[name=language][value=en]');
  await page.tap('#preferences .primary');
  await page.tap('#back');
  assert.equal(await page.innerText('#level-label'), 'Builder');
  assert.match(await page.innerText('#level-count'), /Easy · 20/);

  // Test digit highlight without auto-placement, Notes toggle, Hint, and Undo on touch screen
  await page.setViewportSize({width: 320, height: 568});
  await page.waitForFunction(() => document.querySelector('#sudoku-board').inspect().layout === 'portrait');
  let snap = await sudokuInspect(page);
  const emptyCell = snap.cells.find(c => !c.given && c.value === 0);
  const key5 = snap.keys.find(k => k.digit === 5);
  await page.touchscreen.tap(key5.x + key5.width / 2, key5.y + key5.height / 2);
  snap = await sudokuInspect(page);
  assert.equal(snap.keys.find(k => k.digit === 5).highlighted, true);
  assert.equal(await page.innerText('#game-announcement'), 'Digit 5 highlighted · select a cell');

  // Tapping an empty cell while a digit is highlighted must ONLY select the cell, not auto-fill 5
  await page.touchscreen.tap(emptyCell.x + emptyCell.width / 2, emptyCell.y + emptyCell.height / 2);
  snap = await sudokuInspect(page);
  assert.equal(snap.cells[emptyCell.cell].selected, true);
  assert.equal(snap.cells[emptyCell.cell].value, 0);
  assert.equal(snap.keys.find(k => k.digit === 5).highlighted, false);

  await page.tap('#sudoku-notes');
  assert.equal(await page.getAttribute('#sudoku-notes', 'aria-pressed'), 'true');
  const key3 = snap.keys.find(k => k.digit === 3);
  await page.touchscreen.tap(key3.x + key3.width / 2, key3.y + key3.height / 2);
  snap = await sudokuInspect(page);
  assert.equal(snap.cells[emptyCell.cell].notes, 1 << 2);

  await page.tap('#sudoku-undo');
  snap = await sudokuInspect(page);
  assert.equal(snap.cells[emptyCell.cell].notes, 0);

  // Use Hint to make 1 confirmed move, exit to catalog, and resume saved free game
  await page.tap('#hint');
  snap = await sudokuInspect(page);
  const hintedKey = snap.keys.find(k => k.suggested);
  assert.ok(hintedKey);
  await page.touchscreen.tap(hintedKey.x + hintedKey.width / 2, hintedKey.y + hintedKey.height / 2);
  assert.equal(await page.innerText('#cells-count'), '1 / 20');

  await page.tap('#pause');
  await page.tap('#leave');
  assert.equal(await page.innerText('[data-game=sudoku] h2'), 'Sudoku');
  await page.tap('[data-game=sudoku] button');
  await page.tap('#resume-free');
  assert.equal(await page.innerText('#cells-count'), '1 / 20');
  await page.tap('#pause');
  await page.tap('#leave');

  // Campaign level 1 -> solve via hints with 0 mistakes -> 3 stars -> advance to level 2
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.tap('[data-game=sudoku] button');
  await page.tap('#campaign-tab');
  await page.tap('#start-mode');
  assert.equal(await page.innerText('#level-count'), '1 / 100');
  assert.equal(await page.innerText('#mistakes-count'), '0 / 0');

  const initialCount = await page.innerText('#cells-count');
  for (let step = 0; step < 20; step++) {
    if (await page.isDisabled('#hint')) break;
    await page.tap('#hint');
    const s = await sudokuInspect(page);
    const k = s.keys.find(entry => entry.suggested);
    assert.ok(k, 'Expected hinted keypad button');
    await page.touchscreen.tap(k.x + k.width / 2, k.y + k.height / 2);
  }
  await page.waitForSelector('#victory-stars:visible');
  assert.equal(await page.locator('#victory-stars .earned').count(), 3);
  await page.tap('#replay-level');
  assert.equal(await page.innerText('#level-count'), '1 / 100');
  assert.equal(await page.innerText('#cells-count'), initialCount);
  await page.tap('#pause');
  await page.tap('#menu-choose-level');
  await page.tap('.level-trail [value="2"]');
  assert.equal(await page.innerText('#level-count'), '2 / 100');
  assert.deepEqual(errors, []);
});

const bastionInspect = page => page.evaluate(() => document.querySelector('#bastion-board').inspect());

test('Color Bastion appears fourth with WebP cover, themed arenas, tower cannon sprites, shell swap, hints, defeat retry, and 3-star victory', async t => {
  const page = await browser.newPage({
    locale: 'uk-UA',
    isMobile: true,
    hasTouch: true,
    viewport: {width: 360, height: 640},
    deviceScaleFactor: 2,
    reducedMotion: 'reduce'
  });
  t.after(() => page.close());
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.goto(origin + '/index.html');
  assert.equal(await page.innerText('[data-game=color-bastion] h2'), 'Кольоровий бастіон');
  const coverLoaded = await page.locator('[data-game=color-bastion] img.game-cover').evaluate(async img => {
    if (!img.complete) await img.decode();
    return img.naturalWidth > 0 && img.naturalHeight > 0;
  });
  assert.equal(coverLoaded, true, 'Color Bastion WebP cover must load cleanly');

  // Bastion uses the same Winter Fair campaign as the other games.
  await page.tap('[data-game=color-bastion] button');
  assert.equal(await page.innerText('.campaign-info span'), 'Зимовий ярмарок');
  await page.tap('#choose-level');
  assert.equal(await page.innerText('#map-title'), 'Зимовий ярмарок');
  assert.match(await page.locator('.map-scene').first().evaluate(el => getComputedStyle(el).backgroundImage), /market\.webp/);
  await page.tap('#level-map [data-close]');

  // Free play -> select Harbor Fortress arena, size 28, seed 11
  await page.tap('#free-tab');
  await page.tap('#free-size');
  assert.equal(await page.locator('#size-grid button').count(), 18);
  assert.match(await page.innerText('#size-picker .lock-badge'), /96 – 108/);
  await page.tap('#size-grid [value="28"]');
  await page.selectOption('#bastion-arena', 'harbor');
  await page.fill('#seed-input', '11');
  await page.tap('#start-mode');
  await page.waitForSelector('#bastion-board:visible');
  await page.waitForFunction(() => {
    const info = document.querySelector('#bastion-board')?.inspect();
    return info?.spritesLoaded && info?.arenasLoaded;
  });

  assert.equal(await page.innerText('#bastion-theme'), 'Портова фортеця');

  const canvasCheck = await page.evaluate(() => {
    const area = document.querySelector('#bastion-area');
    const canvas = document.querySelector('#bastion-board');
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let painted = 0;
    for (let i = 3; i < data.length; i += 16) if (data[i] > 0) painted++;
    return {
      tag: canvas.tagName,
      domChildren: area.querySelectorAll('*').length,
      svgCount: area.querySelectorAll('svg').length,
      painted,
      inspect: canvas.inspect()
    };
  });
  assert.equal(canvasCheck.tag, 'CANVAS');
  assert.equal(canvasCheck.domChildren, 1);
  assert.equal(canvasCheck.svgCount, 0);
  assert.ok(canvasCheck.painted > 2000, 'Color Bastion canvas must render arena, trench, shells and cannon');
  assert.equal(canvasCheck.inspect.layout, 'portrait');
  assert.equal(canvasCheck.inspect.arenaId, 'harbor');
  assert.ok(canvasCheck.inspect.visibleCount >= 8);

  // Swap shells via footer button and via direct tap on cannon tower
  let snap = await bastionInspect(page);
  const c0 = snap.launcher.currentColor;
  const c1 = snap.launcher.nextColor;
  assert.notEqual(c0, c1);
  await page.tap('#bastion-swap');
  snap = await bastionInspect(page);
  assert.equal(snap.launcher.currentColor, c1);
  assert.equal(snap.launcher.nextColor, c0);

  await page.touchscreen.tap(snap.launcher.x, snap.launcher.y);
  snap = await bastionInspect(page);
  assert.equal(snap.launcher.currentColor, c0);
  assert.equal(snap.launcher.nextColor, c1);

  // Hint freezes the convoy (animating === false in reducedMotion) and aims the cannon
  await page.tap('#hint');
  snap = await bastionInspect(page);
  assert.ok(snap.hint, 'Expected active Color Bastion hint');
  assert.equal(snap.animating, false, 'Hint-frozen board with reduced motion must halt rAF');

  // Rotate to landscape 667x320, switch language to English, and verify themed HUD localization
  await page.setViewportSize({width: 667, height: 320});
  await page.waitForFunction(() => document.querySelector('#bastion-board').inspect().layout === 'landscape');
  await page.tap('#pause');
  await page.tap('#game-settings');
  await page.tap('#language-tab');
  await page.tap('[name=language][value=en]');
  await page.tap('#preferences .primary');
  await page.tap('#back');
  assert.equal(await page.innerText('#level-label'), 'Builder');
  assert.match(await page.innerText('#level-count'), /Easy · 28/);
  assert.equal(await page.innerText('#bastion-theme'), 'Harbor Fortress');

  // Fire cannon at the hinted target, wait for shell to land, exit and resume saved battle
  snap = await bastionInspect(page);
  await page.touchscreen.tap(snap.hint.targetX, snap.hint.targetY);
  await page.waitForFunction(() => document.querySelector('#bastion-board').inspect().projectiles.length === 0);
  assert.equal(await page.innerText('#shots-count'), '1');

  await page.tap('#pause');
  await page.tap('#leave');
  assert.equal(await page.innerText('[data-game=color-bastion] h2'), 'Color Bastion');
  await page.tap('[data-game=color-bastion] button');
  assert.match(await page.innerText('#resume-free-label'), /Harbor Fortress/);
  await page.tap('#resume-free');
  assert.equal(await page.innerText('#shots-count'), '1');
  assert.equal(await page.innerText('#bastion-theme'), 'Harbor Fortress');
  await page.tap('#pause');
  await page.tap('#leave');

  // Verify breach defeat screen & retry when convoy reaches the citadel core
  await page.setViewportSize({width: 360, height: 640});
  await page.evaluate(() => {
    localStorage.setItem('free-vibe-clickers:game:color-bastion:v1', JSON.stringify({
      completed: 0,
      preferredMode: 'campaign',
      boards: {
        1: {
          generator: 2,
          level: 1,
          size: 24,
          total: 24,
          seed: 123,
          trackIndex: 0,
          arenaChoice: 'forest',
          colors: 4,
          speed: 35,
          par: 15,
          nextId: 10,
          chain: [{id: 1, color: 0, s: 10000, shot: false}],
          queue: [],
          projectiles: [],
          cleared: 23,
          shots: 10,
          maxCombo: 1,
          chainCombo: 0,
          drawStep: 4,
          currentColor: 0,
          nextColor: 1,
          aimAngle: 0,
          introLeft: 0
        }
      }
    }));
  });
  await page.reload();
  await page.tap('[data-game=color-bastion] button');
  await page.tap('#start-mode');
  await page.waitForSelector('#resume:visible');
  assert.equal(await page.innerText('#overlay-title'), 'Convoy breached the bastion');
  await page.tap('#resume');
  assert.equal(await page.isHidden('#overlay'), true);
  assert.equal(await page.innerText('#shells-count'), '0 / 24');
  assert.equal(await page.innerText('#bastion-theme'), 'Forest Outpost');
  await page.tap('#pause');
  await page.tap('#leave');

  // Verify 3-star campaign victory on level 4 (Mountain Pass) -> advances to level 5
  await page.evaluate(() => {
    localStorage.setItem('free-vibe-clickers:game:color-bastion:v1', JSON.stringify({
      completed: 3,
      preferredMode: 'campaign',
      boards: {
        4: {
          generator: 2,
          level: 4,
          size: 24,
          total: 24,
          seed: 456,
          trackIndex: 1,
          arenaChoice: 'mountain',
          colors: 4,
          speed: 10,
          par: 15,
          nextId: 10,
          chain: [
            {id: 1, color: 2, s: 220, shot: false},
            {id: 2, color: 2, s: 244, shot: false}
          ],
          queue: [],
          projectiles: [],
          cleared: 22,
          shots: 9,
          maxCombo: 2,
          chainCombo: 0,
          drawStep: 5,
          currentColor: 2,
          nextColor: 2,
          aimAngle: 0,
          introLeft: 0
        }
      }
    }));
  });
  await page.reload();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.tap('[data-game=color-bastion] button');
  await page.tap('#start-mode');
  assert.equal(await page.innerText('#bastion-theme'), 'Mountain Pass');
  await page.tap('#hint');
  snap = await bastionInspect(page);
  await page.touchscreen.tap(snap.hint.targetX, snap.hint.targetY);
  await page.waitForSelector('#victory-stars:visible');
  assert.equal(await page.locator('#victory-stars .earned').count(), 3);
  await page.tap('#resume');
  assert.equal(await page.innerText('#level-count'), '5 / 100');
  assert.equal(await page.innerText('#bastion-theme'), 'Mountain Pass');
  assert.deepEqual(errors, []);
});

test('Game sounds decode, stay within their sprite, respect mute and stop when interrupted',async t=>{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:720}});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  await page.goto(origin+'/index.html');
  await page.evaluate(async()=>{
    const {createAudio}=await import('/shared/audio.js');
    const settings={sound:true,soundVolume:70,music:false};
    const audio=createAudio(settings);
    const start=AudioBufferSourceNode.prototype.start;
    const sources=[];
    AudioBufferSourceNode.prototype.start=function(...args){
      if(args.length===3){
        this.disconnect();
        sources.push({node:this,args});
      }
      return start.apply(this,args);
    };
    window.probe={audio,settings,sources};
  });
  await page.tap('#settings');
  assert.deepEqual(Object.keys(gameCues).sort(),[
    'ember','freecell','grove','jigsaw','klondike','nectar','orbit','reef','skyfleet','spider','starpaws'
  ]);
  for(const [id,bank] of Object.entries(gameCues)){
    await page.evaluate(id=>{
      const p=window.probe;
      p.local=p.audio.forGame(id);
      p.local.hint();
    },id);
    await page.waitForFunction(()=>window.probe.sources.length>0);
    const result=await page.evaluate(({id,bank})=>{
      const {audio,settings,sources,local}=window.probe;
      const buffer=sources.pop().node.buffer;
      const data=buffer.getChannelData(0), unit=buffer.sampleRate/1000;
      const checkEdges=['nectar','grove','orbit','starpaws','ember','skyfleet','jigsaw'].includes(id);
      let end=0;
      for(const [name,[offset,duration]] of Object.entries(bank)){
        if(offset<end || offset+duration>buffer.duration*1000) return name+' range';
        end=offset+duration;
        const clip=data.subarray(Math.round(offset*unit),Math.round(end*unit));
        if(!clip.some(v=>Math.abs(v)>.04) || !clip.every(v=>Math.abs(v)<1)) return name+' PCM';
        if(id==='nectar' && clip.some(v=>Math.abs(v)>.15)) return name+' too loud';
        if(checkEdges){
          // Check the playable slice, since silence between cues cannot prevent a cut at start() boundaries.
          const audible=v=>Math.abs(v)>.005;
          if(clip.subarray(0,Math.round(2*unit)).some(audible)) return name+' abrupt start';
          if(!clip.subarray(0,Math.round(50*unit)).some(audible)) return name+' delayed attack';
          if(clip.subarray(-Math.round(7*unit)).some(audible)) return name+' abrupt end';
        }
        if(name==='hint') continue;
        audio.stopEffects();
        if(!local[name]()) return name+' silent';
        const {node,args}=sources.pop();
        if(node.buffer!==buffer || args[1]!==offset/1000 || args[2]!==duration/1000) return name+' playback';
      }
      audio.stopJingles();
      settings.sound=false;
      if(local.victory()) return 'mute';
      settings.sound=true;
      settings.soundVolume=0;
      if(local.victory()) return 'volume';
      settings.soundVolume=70;
      audio.setBackground(true);
      if(local.victory()) return 'background';
      audio.setBackground(false);
      if(audio.forGame('sudoku')!==audio) return 'leaked into other games';
      return 'ok';
    },{id,bank});
    assert.equal(result,'ok',id+' '+result);
  }
});

test('Each game loads its own effects and plays them on real board actions',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,viewport:{width:360,height:720}});
  t.after(()=>page.close());
  page.setDefaultTimeout(7000);
  const loaded=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{
    const game=new URL(req.url()).pathname.match(/\/audio\/sfx-(\w+)\.ogg$/);
    if(game) loaded.push(game[1]);
  });
  await page.addInitScript(()=>{
    localStorage.setItem('free-vibe-clickers:settings:v1',JSON.stringify({music:false,sound:true}));
    const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
    window.clips=[];
    window.activeClips=new Set();
    AudioBufferSourceNode.prototype.start=function(...args){
      if(args.length===3){
        this.disconnect();
        window.clips.push(args.slice(1).map(n=>Math.round(n*1000)));
        window.activeClips.add(this);
        this.addEventListener('ended',()=>window.activeClips.delete(this));
      }
      return start.apply(this,args);
    };
    AudioBufferSourceNode.prototype.stop=function(...args){
      window.activeClips.delete(this);
      return stop.apply(this,args);
    };
  });
  await page.goto(origin+'/index.html');
  assert.deepEqual(loaded,[]);
  for(const [id,bank] of Object.entries(gameCues)){
    await page.evaluate(()=>window.clips.length=0);
    await page.tap('#play-'+id);
    await page.tap('#start-mode');
    const heard=cue=>page.waitForFunction(([at,d])=>window.clips.some(([a,b])=>a===at && b===d),bank[cue]);
    const board=()=>page.evaluate(id=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:'+id+':v1')).boards[1],id);
    if(bank.deal){
      await heard('deal');
      const s=await board();
      if(id==='reef') await tapReef(page,s,'draw');
      else{
        const b=await page.locator('#'+id+'-board').boundingBox();
        const table=cardLayout(s,b.width,b.height);
        for(const i of id==='freecell' ? [6,cards.CELL] : [cards.STOCK]){
          const r=table.rect(i);
          await page.touchscreen.tap(b.x+r.x+r.w/2,b.y+r.y+r.h/2);
        }
      }
      await heard(id==='freecell' ? 'cell' : 'draw');
      await page.tap(id==='reef' ? '#reef-undo' : '#cards-undo');
      await heard('undo');
    }else if(id==='nectar'){
      const s=await board(),b=await page.locator('#nectar-board').boundingBox();
      const bottles=nectarLayout(b.width,b.height,s.bottles.length);
      const [from,to]=nectarSolution(s)[0];
      const tapBottle=i=>page.touchscreen.tap(b.x+bottles[i].x,b.y+bottles[i].y);
      await tapBottle(from);
      assert.deepEqual(await page.evaluate(()=>window.clips),[],'Picking up a bottle should be silent');
      await tapBottle(to);
      await heard('place');
      assert.deepEqual(await page.evaluate(()=>window.clips),[bank.place]);
    }else if(id==='grove'){
      const s=await board(),next=groveModel.route(s)[0];
      await page.keyboard.press(next===1?'ArrowRight':'ArrowDown');
      await heard(groveModel.step(s,next));
    }else if(id==='jigsaw'){
      await page.waitForSelector('#jigsaw-board[aria-busy=false]');
      await page.tap('#jigsaw-difficulty');
      await heard('place');
    }else if(id==='starpaws'){
      await page.tap('#paws-pulse');
      await heard('pulse');
    }else if(id==='orbit'){
      await page.tap('#orbit-fire');
      await heard('launch');
    }else{
      await page.tap('#'+id+'-board');
      await heard(id==='ember' ? 'shot' : 'volley');
      if(id==='ember'){
        // The first bolt kills a slug. Only collecting its gem should make a sound.
        await heard('xp');
        const clips=await page.evaluate(()=>window.clips);
        assert.ok(!clips.some(([at])=>at===bank.hit[0]),'fatal hit played an impact');
      }
    }
    await page.tap('#pause');
    if(id==='ember') assert.ok((await board()).kills>0);
    assert.equal(await page.evaluate(()=>window.activeClips.size),0,id);
    await page.tap('#leave');
  }
  assert.deepEqual(loaded,Object.keys(gameCues));
  assert.deepEqual(errors,[]);
});

test('Action games switch to dedicated rotating background music and restore catalog music on exit',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  t.after(()=>page.close());
  page.setDefaultTimeout(7000);
  const bgmRequests=[];
  page.on('request',req=>{
    const match=new URL(req.url()).pathname.match(/\/audio\/(bgm-[^/]+\.mp3)$/);
    if(match) bgmRequests.push(match[1]);
  });
  await page.addInitScript(()=>{
    localStorage.setItem('free-vibe-clickers:settings:v1',JSON.stringify({music:true,musicVolume:80,sound:false}));
    const start=AudioBufferSourceNode.prototype.start;
    window.bgmDurations=[];
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer && this.buffer.duration>20){
        this.disconnect();
        window.bgmDurations.push(this.buffer.duration);
      }
      return start.apply(this,args);
    };
  });
  await page.goto(origin+'/index.html');
  for(const [id,tracks] of [['ember',gameMusic.ember],['skyfleet',gameMusic.skyfleet],['orbit',gameMusic.orbit]]){
    const before=await page.evaluate(()=>window.bgmDurations.length);
    bgmRequests.length=0;
    await page.tap('#play-'+id);
    await page.waitForFunction(n=>window.bgmDurations.length>n,before);
    assert.ok(bgmRequests.some(name=>tracks.includes(name)),id+' requested '+bgmRequests.join(','));
    const afterGame=await page.evaluate(()=>window.bgmDurations.length);
    bgmRequests.length=0;
    await page.tap('#launch [data-close]');
    await page.waitForFunction(n=>window.bgmDurations.length>n,afterGame);
    assert.ok(bgmRequests.some(name=>/^bgm-[123]\.mp3$/.test(name)),'catalog music restored after '+id);
  }
});

test('Bastion renders procedural effects and respects mute, background and reduced motion', async t => {
  const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  t.after(() => page.close());
  page.setDefaultTimeout(7000);
  await page.goto(origin + '/index.html');
  await page.evaluate(async () => {
    const {createAudio} = await import('/shared/audio.js');
    const settings = {music:false,sound:true,soundVolume:70};
    const audio = createAudio(settings);
    const start = AudioBufferSourceNode.prototype.start;
    const samples = [];
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (this.buffer?.sampleRate === 24000) {
        samples.push(this.buffer);
        // Keep the accelerated test sweep from playing all effects at once.
        this.disconnect();
      }
      return start.apply(this,args);
    };
    window.probe = {settings,audio,samples};
  });
  await page.tap('[data-game=color-bastion] button');
  await page.waitForFunction(() => window.probe.audio.generated('test', () => new Float32Array(240)));
  const result = await page.evaluate(async () => {
    const {createFeedback,cues,synthesize} = await import('/games/bastion/effects.js');
    const {audio,settings,samples} = window.probe;
    const ctx = document.createElement('canvas').getContext('2d');
    const reduced = {matches:false};
    const effects = createFeedback(audio,reduced);
    const point = {x:48,y:48};
    const pixels = () => ctx.getImageData(0,0,96,96).data.some(v => v !== 0);
    let time = 1000;
    for (const name of Object.keys(cues)) {
      const count = samples.length;
      effects.begin(time);
      effects.trigger(name,point);
      if (name === 'warp') {
        if (samples.length !== count) return 'Teleport played audio';
      } else {
        if (samples.length !== count+1) return 'Missing audio for ' + name;
        const data = samples.at(-1).getChannelData(0);
        if (!data.every(v => Math.abs(v) < 1) || !data.some(v => Math.abs(v) > 0.1)) return 'Invalid sound ' + name;
      }
      ctx.clearRect(0,0,96,96);
      effects.draw(ctx,time+100,1);
      if (!pixels()) return 'Missing animation for ' + name;
      effects.prune(time+1000);
      if (effects.active) return 'Stale effect ' + name;
      time += 1000;
    }
    reduced.matches = true;
    effects.begin(time);
    effects.trigger('laser',point);
    if (effects.active) return 'Reduced motion ignored';
    const render = () => synthesize('laser',24000);
    const plays = () => audio.generated('bastion/laser',render);
    if (!plays() || samples.at(-1) !== samples.at(-2)) return 'Cache miss';
    settings.sound = false;
    if (plays()) return 'Mute ignored';
    settings.sound = true;
    settings.soundVolume = 0;
    if (plays()) return 'Zero volume ignored';
    settings.soundVolume = 70;
    audio.setBackground(true);
    if (plays()) return 'Background ignored';
    return 'ok';
  });
  assert.equal(result,'ok');
});

test('Bastion switches towers by touch and reaches the final guardian', async t => {
  const page = await browser.newPage({locale:'en-US', isMobile:true, hasTouch:true, viewport:{width:390,height:844}});
  t.after(() => page.close());
  await page.goto(origin + '/index.html');
  for (const level of [23,100]) {
    await page.evaluate(n => localStorage.setItem('free-vibe-clickers:game:color-bastion:v1',
      JSON.stringify({completed:n-1,boards:{}})), level);
    await page.reload();
    await page.tap('[data-game=color-bastion] button');
    await page.tap('#start-mode');
    await page.waitForFunction(() => {
      const info = document.querySelector('#bastion-board').inspect();
      return info?.guardianReady && info.propsReady;
    });
    const info = await bastionInspect(page);
    assert.equal(info.chapter,Math.floor((level-1)/10));
    if (level === 23) {
      await page.touchscreen.tap(info.alternate.x,info.alternate.y);
      const next = await bastionInspect(page);
      assert.ok(Math.hypot(next.launcher.x-info.alternate.x,next.launcher.y-info.alternate.y)<1);
      assert.equal(next.projectiles.length,0);
      await page.tap('#pause');
      await page.tap('#leave');
    } else {
      assert.match(await page.innerText('#bastion-theme'), /Rift Mage/);
    }
  }
});

async function startChargedBastion(page, level) {
  await page.evaluate(async n => {
    const {campaignBoard, chargeGoal} = await import('/games/bastion/model.js');
    const board = campaignBoard(n);
    board.charge = chargeGoal(board);
    localStorage.setItem('free-vibe-clickers:game:color-bastion:v1', JSON.stringify({
      completed: n - 1, preferredMode: 'campaign', boards: {[n]: board}
    }));
  }, level);
  await page.reload();
  await page.tap('[data-game=color-bastion] button');
  await page.tap('#start-mode');
  await page.tap('#bastion-power');
}

test('Bastion keeps special ammo during long presses, cannon taps and cancelled aim', async t => {
  const page = await browser.newPage({isMobile: true, hasTouch: true, viewport: {width: 390, height: 844}});
  t.after(() => page.close());
  await page.goto(origin + '/index.html');
  await startChargedBastion(page, 3);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
  const launcher = async () => (await bastionInspect(page)).launcher;
  const {x, y, currentColor, nextColor} = await launcher();
  const target = {x: x + 95, y: y - 35, id: 1};
  // Headless Chrome doesn't consistently synthesize Android's long-press menu.
  const longPress = () => page.locator('#bastion-board').evaluate(canvas =>
    canvas.dispatchEvent(new PointerEvent('contextmenu', {bubbles: true, cancelable: true, pointerType: 'touch', button: 2})));

  await touch('touchStart', target);
  await page.waitForTimeout(1100);
  assert.equal(await longPress(), false);
  assert.equal((await launcher()).power, 'blast');
  await touch('touchMove', {x, y, id: 1});
  await touch('touchEnd');
  await page.touchscreen.tap(x, y);
  assert.equal((await launcher()).power, 'blast');
  assert.equal(await page.isDisabled('#bastion-swap'), true);

  await page.tap('#bastion-power');
  assert.equal((await launcher()).power, null);
  assert.notEqual(currentColor, nextColor);
  await touch('touchStart', target);
  await longPress();
  await touch('touchCancel');
  assert.equal((await launcher()).currentColor, currentColor);
  await page.mouse.click(x, y, {button: 'right'});
  assert.equal((await launcher()).currentColor, nextColor);

  await page.tap('#bastion-power');
  await touch('touchStart', {x, y, id: 1});
  await touch('touchMove', target);
  await longPress();
  await touch('touchEnd');
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('free-vibe-clickers:game:color-bastion:v1')).boards[3]);
  assert.equal(saved.shots, 1);
  assert.equal(saved.powersUsed, 1);
  assert.equal(saved.charge, 0);
});

test('Bastion scenes fill both orientations and special shots survive rotation and fire by touch', async t => {
  const page = await browser.newPage({
    locale: 'en-US', isMobile: true, hasTouch: true, reducedMotion: 'reduce',
    viewport: {width: 390, height: 844}, deviceScaleFactor: 2
  });
  t.after(() => page.close());
  page.setDefaultTimeout(7000);
  await page.goto(origin + '/index.html');
  for (const [level, power] of [[3, 'blast'], [6, 'prism']]) {
    await startChargedBastion(page, level);
    await page.tap('#hint');
    for (const [width, height] of [[1906, 901], [667, 320], [320, 568], [390, 844]]) {
      await page.setViewportSize({width, height});
      await page.waitForFunction(([w, h]) => {
        const canvas = document.querySelector('#bastion-board');
        const info = canvas.inspect();
        const bounds = canvas.getBoundingClientRect();
        return info.arenasLoaded && info.spritesLoaded && info.layout === (w > h ? 'landscape' : 'portrait') &&
          Math.abs(bounds.width - info.boardBounds.width) < 1 &&
          Math.abs(bounds.x + bounds.width / 2 - w / 2) < 16;
      }, [width, height]);
      const scene = await page.locator('#bastion-area').evaluate(area => {
        const {width, height} = area.getBoundingClientRect();
        return {width, height, background: getComputedStyle(area).backgroundImage};
      });
      assert.equal(scene.width, width);
      assert.equal(scene.height, height);
      const info = await bastionInspect(page);
      assert.ok(scene.background.includes(info.arenaId + (width > height ? '.webp' : '-tall.webp')));
      assert.equal(info.launcher.power, power);
      const bounds = info.boardBounds;
      assert.ok(bounds.x >= -1 && bounds.y >= -1 && bounds.x + bounds.width <= width + 1 && bounds.y + bounds.height <= height + 1);
    }
    const {hint} = await bastionInspect(page);
    await page.touchscreen.tap(hint.targetX, hint.targetY);
    await page.waitForFunction(() => document.querySelector('#shells-progress').value > 0);
    assert.equal(await page.isDisabled('#bastion-power'), true);
    await page.tap('#pause');
    await page.tap('#leave');
  }
});

async function tapReef(page,state,action){
  const {x,y,width,height}=await page.locator('#reef-board').boundingBox();
  const layout=reefLayout(state,width,height);
  const card=action==='draw' ? layout.stock : action==='pearl' ? layout.pearl : layout.stack(action);
  await page.touchscreen.tap(x+card.x+card.w/2,y+card.y+card.h/2);
}

function assertEmberStart(board,weapon){
  assert.equal(board.level,1);
  assert.equal(board.xp,0);
  assert.deepEqual(Object.entries(board.skills).filter(([,rank])=>rank),[[weapon,1]]);
  assert.deepEqual(board.fusions,[]);
  assert.deepEqual(board.relics,[]);
  assert.deepEqual(board.offer,[]);
  assert.ok(board.items.some(item=>item.kind==='chest'));
  assert.ok(board.items.every(item=>item.kind!=='skill'));
}

test('Ember Watch counts down to each campaign boss and counts up in free runs',async t=>{
  const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true});
  t.after(()=>page.close());
  await page.goto(origin+'/index.html');
  const timers=await page.evaluate(async()=>{
    const {painter}=await import('./games/ember/art.js');
    const game=await import('./games/ember/model.js');
    const {campaignBoard}=await import('./shared/campaign.js');
    const canvas=document.body.appendChild(document.createElement('canvas'));
    canvas.style.cssText='width:320px;height:568px';
    const ctx=canvas.getContext('2d'),original=ctx.fillText;
    const art=painter(canvas,()=>{},{matches:true}),times=[];
    ctx.fillText=function(value,...args){
      if(/^\d+:\d{2}$/.test(value)) times.push(value);
      original.call(this,value,...args);
    };
    function read(s,...ticks){
      game.start(s);
      art.reset(s);
      for(const tick of ticks){
        s.tick=tick;
        art.draw(s,[],null,false,'',0);
      }
    }
    read(campaignBoard(game,1),0);
    read(campaignBoard(game,2),0,59,60,3599,3600);
    read(campaignBoard(game,84),0);
    read(game.createFree(15),0,3600);
    art.dispose();
    return times;
  });
  assert.deepEqual(timers,['0:30','1:00','1:00','0:59','0:01','0:00','3:00','0:00','1:00']);
});

test('Ember Watch widens the world with Sniper and preserves HUD and damage text size',async t=>{
  const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,deviceScaleFactor:2});
  t.after(()=>page.close());
  await page.goto(origin+'/index.html');
  const result=await page.evaluate(async()=>{
    const {painter}=await import('./games/ember/art.js');
    const {create,start,choose}=await import('./games/ember/model.js');
    const canvas=document.body.appendChild(document.createElement('canvas'));
    canvas.style.cssText='width:360px;height:740px';
    const ctx=canvas.getContext('2d'),original=ctx.fillText;
    const motion={matches:false},art=painter(canvas,()=>{},motion);
    const s=create(3,123,1);
    start(s);
    art.reset(s);
    let world,hud,minFont=Infinity;
    // Read the actual transforms at an enemy hit and at the player's HP.
    ctx.fillText=function(value,...args){
      const scale=this.getTransform().a/devicePixelRatio;
      if(value==='777'){
        world=scale;
        minFont=Math.min(minFont,scale*parseFloat(this.font.match(/[\d.]+px/)[0]));
      }
      if(value==='100 / 100') hud=scale;
      original.call(this,value,...args);
    };
    function sample(){
      art.draw(s,[{kind:'hit',x:0,y:0,age:3,life:39,value:777}],null,false,'',0);
      if(hud!==1) throw Error('HUD scale changed');
      return Math.round(360/world);
    }
    const spans=[sample()];
    for(let rank=1;rank<=5;rank++){
      s.offer=['sniper','shield','life'];
      if(!choose(s,'sniper')) throw Error('Sniper selection failed');
      for(let i=0;i<35;i++) art.follow(s);
      spans.push(sample());
    }
    canvas.style.cssText='width:740px;height:360px';
    art.resize();
    const rotated=sample();
    art.reset(s);
    const restored=sample();
    motion.matches=true;
    s.skills.sniper=0;
    const still=sample();
    art.dispose();
    return {spans,rotated,restored,still,minFont};
  });
  assert.deepEqual(result.spans,[504,529,554,580,605,630]);
  assert.deepEqual([result.rotated,result.restored,result.still],[630,630,504]);
  assert.ok(result.minFont>=11.99);
});

test('Ember Watch loads transparent combat frames and keeps ground fire visible between casts',async t=>{
  const page=await browser.newPage({viewport:{width:360,height:680},isMobile:true});
  t.after(()=>page.close());
  await page.goto(origin+'/index.html');
  const result=await page.evaluate(async()=>{
    const {sprites,drawFrame,effectSheets}=await import('./games/ember/sprites.js');
    const {effectsPainter}=await import('./games/ember/effects.js');
    const {cache,dispose}=sprites(()=>{});
    const deadline=performance.now()+8000;
    const sheets=[...effectSheets,'batSheet'];
    while(!sheets.every(name=>cache[name])){
      if(performance.now()>deadline) throw Error('Missing '+sheets.filter(name=>!cache[name]));
      await new Promise(requestAnimationFrame);
    }
    const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    // Both facings need a full wing cycle, including the mirrored atlas row.
    for(let row=0;row<2;row++){
      const poses=new Set();
      for(let i=0;i<8;i++){
        ctx.clearRect(0,0,80,80);
        ctx.drawImage(cache.batSheet,i*128,row*128,128,128,0,0,80,80);
        if(ctx.getImageData(40,40,1,1).data[3]<60) throw Error('Missing bat body');
        poses.add(ctx.canvas.toDataURL());
      }
      if(poses.size<5) throw Error('Missing wing poses');
    }
    const frame=(...args)=>drawFrame(ctx,cache,...args);
    for(const name of effectSheets){
      for(let i=0;i<16;i++){
        ctx.clearRect(0,0,80,80);
        frame(name,Math.floor(i/4),i%4,40,40,80);
        const pixels=ctx.getImageData(0,0,80,80).data;
        let clear=0,paint=0;
        for(let j=3;j<pixels.length;j+=4){
          // A faint haze around luminous sprites survives downsampling.
          if(pixels[j]<10) clear++;
          const pixel=(j-3)/4;
          if((pixel<80 || pixel>=6320 || pixel%80===0 || pixel%80===79) && pixels[j]>20){
            throw Error('Clipped edge in '+name+' frame '+i);
          }
          if(pixels[j]>60) paint++;
        }
        if(clear<1000 || paint<30) throw Error('Missing artwork or alpha in '+name+' frame '+i);
      }
    }
    const reduced={matches:false};
    const effects=effectsPainter(()=>{},frame,null,reduced);
    function sample(age,visible=true){
      ctx.clearRect(0,0,144,144);
      effects.ground(ctx,{tick:age,fires:[{x:72,y:72,age,r:41}]},()=>visible);
      return ctx.canvas.toDataURL();
    }
    const hidden=sample(11,false),early=sample(21),late=sample(111);
    reduced.matches=true;
    const still=sample(21)===sample(111);
    dispose();
    return {still,animated:early!==late,visible:early!==hidden && late!==hidden};
  });
  assert.deepEqual(result,{still:true,animated:true,visible:true});
});

test('Ember Watch shows blood only on kills and keeps a still mark with reduced motion',async t=>{
  const page=await browser.newPage({viewport:{width:360,height:680},isMobile:true});
  t.after(()=>page.close());
  await page.goto(origin+'/index.html');
  // One nova hits two slugs. Only the weaker one dies.
  const board=emberModel.create(3,321,1),events=[];
  emberModel.start(board);
  board.enemies=[1,60].map((hp,i)=>({...board.enemies[0],id:i+1,x:i?-91:91,y:0,hp,max:60}));
  board.skills.nova=1;
  board.bolt=20;
  emberModel.step(board,0,0,events);
  const hits=events.filter(e=>e.kind==='hit');
  assert.equal(board.kills,1);
  assert.equal(hits.length,2);
  const result=await page.evaluate(async hits=>{
    const {effectsPainter,effectLife}=await import('./games/ember/effects.js');
    const {drawFrame}=await import('./games/ember/sprites.js');
    const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    const impacts=new Image(),reduced={matches:false};
    impacts.src='games/ember/impacts.webp';
    await impacts.decode();
    const draws=[];
    const painter=effectsPainter(()=>{},(...args)=>{
      draws.push(args);
      drawFrame(ctx,{impacts},...args);
    },null,reduced);
    function sample(fatal,progress=.25){
      const hit=hits.find(e=>e.fatal===fatal),life=effectLife(hit);
      ctx.clearRect(0,0,128,128);
      painter.spells(ctx,[{...hit,x:64,y:64,age:life*progress,life}],0,()=>true);
      const pixels=ctx.getImageData(0,0,128,128).data;
      let red=0;
      for(let i=0;i<pixels.length;i+=4){
        if(pixels[i+3]>35 && pixels[i]>100 && pixels[i]>2.3*pixels[i+1] && pixels[i]>pixels[i+2]*1.5) red++;
      }
      return {red,frames:draws.splice(0)};
    }
    const normal=sample(false),kill=sample(true),settled=sample(true,.65),expired=sample(true,1);
    reduced.matches=true;
    return {normal,kill,settled,expired,still:sample(true),later:sample(true,.4),survived:sample(false)};
  },hits);
  assert.equal(result.normal.red+result.expired.red+result.survived.red,0);
  assert.ok(result.kill.red>30 && result.settled.red>30 && result.still.red>30);
  assert.notDeepEqual(result.kill.frames,result.settled.frames);
  // Opacity can fade, but the frame and location should stay put.
  assert.deepEqual(result.still.frames,result.later.frames);
});

for (const locale of ['uk-UA','en-US']) {
  test('Ember Watch, Last Legion, Nectar and Jigsaw show illustrated controls in both orientations · '+locale,async t=>{
    const portrait={width:320,height:568}, landscape={width:568,height:320};
    const page=await browser.newPage({locale,viewport:portrait,isMobile:true,hasTouch:true,
      deviceScaleFactor:2,reducedMotion:'reduce'});
    t.after(()=>page.close());
    page.setDefaultTimeout(6000);
    const errors=[], uk=locale==='uk-UA';
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400) errors.push(r.url());});
    await page.goto(origin+'/index.html');
    for (const id of ['ember','skyfleet','nectar','jigsaw']) {
      const card=page.locator('[data-game='+id+']');
      await page.setViewportSize(portrait);
      if(id==='jigsaw') assert.equal(await card.locator('h2').innerText(),uk?'Пазли':'Jigsaw Puzzles');
      const cover=card.locator('img.game-cover');
      assert.ok(await cover.evaluate(async img=>{await img.decode();return img.naturalWidth>=320;}));
      assert.equal(/[а-яіїєґ]/i.test(await cover.getAttribute('alt')),uk,id);
      await card.locator('.primary').tap();
      assert.equal(/[а-яіїєґ]/i.test(await page.innerText('#game-description')),uk,id);
      await page.tap('#free-tab');
      if(id==='ember'){
        assert.equal(await page.locator('#ember-open-forge,#ember-forge,#ember-menu-forge').count(),0);
        assert.equal(await page.innerText('#free-tab'),uk?'Вільний забіг':'Free run');
        assert.ok(await page.isHidden('#free-size'));
        assert.match(await page.innerText('#free-description'),uk?/10 хвилин/:/10 minutes/);
        assert.equal(await page.innerText('#start-mode'),uk?'Новий забіг':'New run');
        const heroes=page.locator('#launch button[data-hero]');
        assert.deepEqual(await heroes.evaluateAll(nodes=>nodes.filter(b=>!b.disabled).map(b=>b.dataset.hero)),['hunter']);
        for(const [id,stage] of [['dancer',4],['monk',9],['storm',16],['smith',26],['queen',40]]){
          assert.match(await page.innerText('#launch button[data-hero='+id+']'),new RegExp('\\b'+stage+'\\b'));
        }
        const maps=page.locator('#launch button[data-map]:enabled');
        assert.deepEqual((await maps.evaluateAll(nodes=>nodes.map(b=>b.dataset.map))).sort(),
          ['crypt','dunes','fen','forge','frost','reef','ruins','wood']);
        for(const options of [heroes,maps]){
          const labels=(await options.allInnerTexts()).join(' ');
          assert.ok(/[a-zа-яіїєґ]/i.test(labels));
          assert.equal(/[а-яіїєґ]/i.test(labels),uk);
        }
        for(const viewport of [landscape,portrait]){
          await page.setViewportSize(viewport);
          assert.ok(await page.locator('#launch').evaluate(el=>
            ['.mode-tabs','.sheet-body','#free-options','#start-mode'].every(sel=>{
              const node=el.querySelector(sel);
              return node.scrollWidth<=node.clientWidth;
            })));
          assert.ok(await page.locator('#launch button:is([data-hero],[data-map])').evaluateAll(nodes=>
            nodes.every(b=>b.clientWidth>0 && b.clientHeight>0 && b.scrollWidth<=b.clientWidth &&
              b.scrollHeight<=b.clientHeight)));
        }
        for(const [map,boss] of [['dunes',uk?'Золотий скорпіон':'Golden scorpion'],['reef',uk?'Кракен':'Kraken']]){
          const location=page.locator('#launch button[data-map='+map+']');
          await location.tap();
          assert.equal(await location.getAttribute('aria-pressed'),'true');
          const route=await page.innerText('#ember-route');
          assert.ok(route.includes(boss));
          assert.equal(/[а-яіїєґ]/i.test(route),uk);
        }
      }
      await page.fill('#seed-input','0');
      await page.tap('#start-mode');
      const read=()=>page.evaluate(id=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:'+id+':v1')).free,id);
      const state=await read();
      assert.equal(state.seed,0);
      if(id==='ember'){
        assert.equal(state.endless,true);
        assert.equal(state.map,'reef');
        assertEmberStart(state,'bolt');
        assert.equal(await page.innerText('#level-label'),uk?'Вільний забіг':'Free run');
        assert.ok(await page.isHidden('.level-tasks'));
      }
      for(const viewport of [portrait,landscape]){
        await page.setViewportSize(viewport);
        if(id==='ember'){
          assert.ok(await page.locator('#level').evaluate(el=>{
            const box=el.getBoundingClientRect();
            return box.left>=0 && box.top>=0 && box.right<=innerWidth &&
              box.bottom<=innerHeight && el.scrollWidth<=el.clientWidth;
          }));
        }
        const playable=await page.locator('#'+id+'-board').evaluate(canvas=>{
          const r=canvas.getBoundingClientRect();
          return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===canvas;
        });
        assert.ok(playable,'The middle of the '+id+' board must accept touches');
        if(id==='jigsaw'){
          const toggle=page.locator('#jigsaw-difficulty');
          assert.ok(await toggle.isVisible());
          assert.equal(await toggle.getAttribute('aria-pressed'),'false');
          assert.equal(/[а-яіїєґ]/i.test(await toggle.innerText()),uk);
          const labels=await page.locator('.game-footer-actions button:visible').evaluateAll(buttons=>
            buttons.map(button=>{
              const caption=button.querySelector('span');
              const box=caption?.getBoundingClientRect();
              if(!box?.width || !box.height || box.left<0 || box.top<0 ||
                box.right>innerWidth || box.bottom>innerHeight) return '';
              return caption.innerText.trim();
            }));
          assert.equal(labels.length,6);
          assert.ok(labels.every(Boolean),'Every puzzle tool should have a visible caption');
          assert.equal(/[а-яіїєґ]/i.test(labels.join(' ')),uk);
        }
        await page.tap('#controls-help');
        const dialog=page.locator('#controls-dialog[open]');
        const tabs=dialog.getByRole('tab');
        const count=await tabs.count();
        assert.ok(count>=2,id);
        if(id==='ember'){
          assert.ok(await dialog.getByRole('tab',{name:uk?'Предмети':'Items',exact:true}).isVisible());
          assert.ok(await dialog.getByRole('tab',{name:uk?'Еволюція':'Evolution',exact:true}).isVisible());
          assert.doesNotMatch(await dialog.textContent(),/кузн[яі]|\bforge\b|undefined/i);
        }
        if(!uk) assert.doesNotMatch(await dialog.innerText(),/[а-яіїєґ]/i,id);
        const example=dialog.locator('#guide-panel-0 .guide-example');
        assert.ok(await example.locator(':scope > svg').isVisible(),id);
        assert.ok(await example.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight &&
          el.querySelector('figcaption').textContent.trim().length>0),id);
        for(let i=1;i<=count;i++){
          const index=i%count;
          await tabs.nth(index).tap();
          assert.equal(await tabs.nth(index).getAttribute('aria-selected'),'true');
          const panel=dialog.locator('#guide-panel-'+index);
          assert.ok(await panel.isVisible());
          assert.equal(/[а-яіїєґ]/i.test(await panel.innerText()),uk,id);
          if(id==='ember'){
            const tab=await tabs.nth(index).innerText();
            if(tab===(uk?'Зброя':'Weapons')) assert.equal(await panel.locator('li').count(),emberModel.weapons.length);
            if(tab===(uk?'Предмети':'Items')){
              assert.equal(await panel.locator('li').count(),emberModel.skills.length-emberModel.weapons.length);
              const sniper=panel.locator('li').filter({hasText:uk?'Снайпер':'Sniper'});
              assert.match(await sniper.innerText(),/5%/);
              assert.equal(await sniper.locator('image[href$="sniper.webp"]').count(),1);
            }
            if(tab===(uk?'Еволюція':'Evolution')){
              assert.match(await panel.locator('figcaption').innerText(),uk?/Арбалет\sV \+ Блискавка\sV/:/Crossbow\sV \+ Lightning\sV/);
              assert.match(await panel.innerText(),uk?/скрин/i:/chest/i);
            }
            if(tab===(uk?'Здобич':'Loot')){
              const loot=await panel.innerText();
              assert.match(loot,uk?/суперскрин/i:/super chest/i);
              assert.match(loot,uk?/релікві/i:/relic/i);
            }
          }
          assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth &&
            el.parentElement.scrollWidth<=el.parentElement.clientWidth &&
            [...el.querySelectorAll('li')].every(row=>row.querySelector('.guide-icon svg, .guide-sprite') &&
              parseFloat(getComputedStyle(row.querySelector('p')).fontSize)>=14)),id);
          await panel.locator('li').last().scrollIntoViewIfNeeded();
        }
        await dialog.locator('.close-button').tap();
      }
      assert.deepEqual(await read(),state,id);
      await page.tap('#pause');
      await page.tap('#leave');
    }
    assert.deepEqual(errors,[]);
  });

  for(const [id,ukPair,enPair] of [
    ['bolt+spirit','Арбалет V + Лисиця-дух V','Crossbow V + Spirit fox V'],
    ['bolt+ruby','Арбалет V + Рубін V','Crossbow V + Ruby V'],
    ['haste+sniper','Перо вітру V + Снайпер V','Wind feather V + Sniper V'],
    ['boots+magnet','Крилаті чоботи V + Магніт V','Winged boots V + Magnet V']
  ]) test('Ember Watch resumes, rotates and selects '+id+' · '+locale,async t=>{
    const portrait={width:320,height:568},landscape={width:568,height:320},uk=locale==='uk-UA';
    const page=await browser.newPage({locale,viewport:portrait,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    t.after(()=>page.close());
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400) errors.push(r.url());});
    await page.goto(origin+'/index.html');
    const key='free-vibe-clickers:game:ember:v1';
    const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).boards[1],key);
    const open=async()=>{
      await page.tap('#play-ember');
      await page.tap('#start-mode');
      await page.waitForSelector('#ember-board[data-phase="offer"]');
    };
    // Seed 180 gives three picks. Upgrading the fox on the first pick
    // makes the pair eligible on the second. Seed 3 gives just one pick.
    const multi=id==='bolt+spirit';
    const board=emberModel.create(3,multi?180:3,1);
    const collection={version:3,progress:multi?{fang:6}:{}};
    emberModel.start(board,collection);
    board.level=10;
    for(const skill of id.split('+')) board.skills[skill]=5;
    if(multi) board.skills.spirit=4;
    board.items=[{kind:'chest',x:0,y:0}];
    assert.ok(emberModel.canResume(board));
    await page.evaluate(([k,s,collection])=>localStorage.setItem(k,JSON.stringify({completed:0,boards:{1:s},collection})),[key,board,collection]);
    await open();
    const pane=page.locator('#ember-pane');
    const card=pane.locator('[data-evolution=true]');
    const first=await read();
    assert.equal(first.reward,'chest');
    assert.equal(first.chestSize,multi?3:1);
    if(multi){
      assert.equal(first.chestLeft,3);
      assert.deepEqual(first.relics,['fang'],'The super chest awards a relic before the first pick');
      assert.ok(first.offer.every(id=>!id.startsWith('relic:')));
      assert.equal(await pane.locator('button[data-relic=true]').count(),0);
      assert.equal(await page.innerText('#ember-title'),uk?'Суперскриня':'Super chest');
      assert.equal(await pane.locator('.ember-bonus').innerText(),uk?'+ Вовче ікло':'+ Wolf fang');
      assert.equal(await pane.locator('header b').innerText(),'1 / 3');
      assert.equal(first.skills.spirit,4);
      assert.equal(await card.count(),0);
      assert.ok(first.offer.includes('spirit'));
      const upgrade=pane.locator('#ember-choice-'+first.offer.indexOf('spirit'));
      assert.match(await upgrade.locator('strong').innerText(),/\sV$/);
      await upgrade.tap();
      const second=await read();
      assert.equal(second.chestLeft,2);
      assert.equal(second.tick,first.tick);
      assert.equal(second.skills.spirit,5);
      assert.equal(second.fusions.length,0);
      assert.equal(new Set(second.offer).size,3);
      assert.ok(second.offer.includes(id) && emberModel.canResume(second));
      await page.reload();
      await open();
      const resumed=await read();
      assert.deepEqual(resumed.offer,second.offer,'A reload keeps the unresolved chest draw');
      assert.deepEqual(resumed.relics,['fang'],'Reopening a chest keeps the original bonus');
      assert.equal(await pane.locator('header b').innerText(),'2 / 3');
    }
    assert.equal(await card.count(),1);
    assert.equal(await card.locator('.ember-art:visible').count(),2);
    assert.equal(await card.locator('.ember-fusion').textContent(),uk?'Еволюція':'Evolution');
    assert.equal((await card.locator('em').innerText()).replace(/\s+/g,' '),uk?ukPair:enPair);
    assert.doesNotMatch(await pane.innerText(),/undefined|NaN/);
    if(!uk) assert.doesNotMatch(await pane.innerText(),/[а-яіїєґ]/i);
    for(const selector of ['strong','small']){
      const text=await card.locator(selector).innerText();
      assert.match(text,uk?/[а-яіїєґ]/i:/[a-z]/i);
    }
    for(const viewport of [portrait,landscape]){
      await page.setViewportSize(viewport);
      assert.ok(await pane.locator('button').evaluateAll(nodes=>nodes.length===3 && nodes.every(el=>{
        const rect=el.getBoundingClientRect();
        return rect.left>=0 && rect.right<=innerWidth && rect.top>=0 && rect.bottom<=innerHeight &&
          el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight &&
          el.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
      })),id+' '+locale+' '+viewport.width);
    }
    const beforePick=await read();
    assert.deepEqual(beforePick.fusions,[]);
    await card.tap();
    if(multi){
      const last=await read();
      assert.equal(last.chestLeft,1);
      assert.equal(await pane.locator('header b').innerText(),'3 / 3');
      assert.equal(last.tick,beforePick.tick);
      assert.equal(new Set(last.offer).size,3);
      assert.equal(await card.count(),0);
      await page.tap('#ember-choice-1');
    }
    await page.waitForSelector('#ember-board[data-phase="run"]');
    await page.tap('#pause');
    const saved=await read();
    assert.deepEqual(saved.relics,multi?['fang']:[]);
    assert.deepEqual(saved.fusions.map(f=>f.id),[id]);
    for(const skill of id.split('+')) assert.equal(saved.skills[skill],5);
    assert.deepEqual(saved.offer,[]);
    assert.ok(emberModel.canResume(saved));
    assert.deepEqual(errors,[]);
  });
}

test('Ember Watch collects a ground relic alongside a legacy chest and keeps it only for this run',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const key='free-vibe-clickers:game:ember:v1';
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).boards[1],key);
  const board=emberModel.create(3,3,1);
  emberModel.start(board);
  delete board.relicPool;
  delete board.chestSize;
  delete board.chestLeft;
  board.items=[{kind:'relic',id:'fang',x:0,y:0},{kind:'skill',skill:'chain',x:0,y:0}];
  await page.goto(origin+'/index.html');
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({
    completed:0,boards:{1:s},collection:{version:2,progress:{fang:6},equipped:[]}
  })),[key,board]);
  const open=async()=>{
    await page.tap('#play-ember');
    await page.tap('#start-mode');
    await page.waitForSelector('#ember-board[data-phase=offer]');
  };
  await open();
  const draft=await read();
  assert.equal(draft.reward,'chest');
  assert.equal(draft.skills.chain,0);
  assert.deepEqual(draft.relics,['fang']);
  assert.deepEqual(draft.items,[]);
  assert.equal(draft.offer.length,3);
  assert.ok(draft.offer.every(id=>!id.startsWith('relic:')));
  assert.equal(await page.locator('#ember-pane button[data-relic=true]').count(),0);
  await page.reload();
  await open();
  const resumed=await read();
  assert.deepEqual(resumed.offer,draft.offer);
  assert.deepEqual(resumed.relics,['fang']);
  assert.deepEqual(resumed.items,[]);
  await page.tap('#ember-choice-0');
  await page.waitForSelector('#ember-board[data-phase=run]');
  await page.tap('#pause');
  assert.deepEqual((await read()).relics,['fang']);
  await page.tap('#ember-menu-collection');
  const vault=page.locator('#ember-vault[open]');
  assert.equal(await vault.locator('[data-held=true]').getAttribute('data-relic'),'fang');
  await vault.locator('[data-relic=heart]').tap();
  await vault.locator('[data-close]').tap();
  assert.deepEqual((await read()).relics,['fang']);
  await page.tap('#restart');
  await page.tap('#confirm-replace');
  assertEmberStart(await read(),'bolt');
  assert.deepEqual(errors,[]);
});

test('Ember Watch unlocks campaign heroes and keeps free run equipment and terrain',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:320,height:568},
    isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const key='free-vibe-clickers:game:ember:v1';
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const tap=selector=>page.tap(selector);
  await page.goto(origin+'/index.html');
  // Defeat the boss on level 3. Ruta becomes available immediately,
  // before starting level 4 or earning anything in free mode.
  const last=emberModel.create(3,321,3);
  emberModel.start(last);
  const lich={...last.enemies[0],kind:'boss',form:'lich',x:100,y:0,hp:1,max:1100,cast:100};
  Object.assign(last,{tick:emberModel.bossTime(last)+1,enemies:[lich],boss:true,next:600});
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({completed:2,boards:{3:s}})),[key,last]);
  await tap('#play-ember');
  assert.equal(await page.innerText('.ember-next small'),'Далі · Рута');
  await tap('#free-tab');
  assert.ok(await page.isDisabled('#launch button[data-hero=dancer]'));
  await tap('#campaign-tab');
  await tap('#start-mode');
  await page.waitForSelector('#overlay.is-victory:not([hidden])');
  assert.match(await page.innerText('#game-result'),/Рута · Серпи/);
  assert.equal((await read()).completed,3);
  await page.reload();
  await tap('#play-ember');
  assert.equal(await page.innerText('.ember-next small'),'Далі · Ярко');
  await tap('#free-tab');
  assert.deepEqual(await page.locator('#launch button[data-hero]:enabled').evaluateAll(nodes=>
    nodes.map(b=>b.dataset.hero).sort()),['dancer','hunter']);
  await tap('#campaign-tab');
  await tap('#start-mode');
  const stage=(await read()).boards[4];
  assert.equal(stage.hero,'dancer');
  assertEmberStart(stage,'sickle');
  await tap('#pause');
  await tap('#leave');

  await page.setViewportSize({width:568,height:320});
  await tap('#play-ember');
  await tap('#free-tab');
  for(const selector of ['#launch button[data-hero=dancer]','#launch button[data-map=crypt]']){
    await tap(selector);
    assert.equal(await page.getAttribute(selector,'aria-pressed'),'true');
  }
  await page.fill('#seed-input','504');
  await tap('#start-mode');
  const fresh=(await read()).free;
  assert.equal(fresh.seed,504);
  assert.equal(fresh.hero,'dancer');
  assert.equal(fresh.map,'crypt');
  assertEmberStart(fresh,'sickle');
  await tap('#ember-board');
  await tap('#pause');
  await tap('#leave');
  await page.reload();
  await tap('#play-ember');
  // Changes for the next run must not affect a saved run or its restart.
  await tap('#launch button[data-hero=hunter]');
  await tap('#launch button[data-map=wood]');
  await tap('#resume-free');
  await tap('#pause');
  const resumed=(await read()).free;
  assert.equal(resumed.hero,'dancer');
  assert.equal(resumed.map,'crypt');
  assert.ok(resumed.moves);
  await tap('#restart');
  await tap('#confirm-replace');
  assert.deepEqual((await read()).free,fresh);
  await tap('#pause');
  await tap('#new-free');
  const next=(await read()).free;
  assert.notEqual(next.seed,fresh.seed);
  assert.equal(next.hero,'dancer');
  assert.equal(next.map,'crypt');
  assert.equal((await read()).completed,3);
  assert.deepEqual(errors,[]);
});

test('Campaign actions persist across exit and a completed Nectar garden awards a win',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:360,height:720},
    isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/index.html');
  const open=async id=>{
    await page.tap('#play-'+id);
    await page.tap('#start-mode');
    await page.waitForSelector('#'+id+'-board');
  };
  const read=id=>page.evaluate(id=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:'+id+':v1')),id);
  await open('ember');
  const arena=page.locator('#ember-board');
  const {x,y,width,height}=await arena.boundingBox();
  await page.touchscreen.tap(x+width/2,y+height/2);
  await page.waitForSelector('#ember-board[data-phase="offer"]',{timeout:20000});
  const draft=(await read('ember')).boards[1];
  assert.ok(draft.kills>0 && draft.level>1);
  const choices=draft.offer;
  assert.equal(new Set(choices).size,3);
  await page.tap('#pause');
  await page.tap('#ember-menu-collection');
  await page.waitForSelector('#ember-vault[open] [data-relic=fang][data-unlocked=true]');
  assert.equal((await read('ember')).collection.progress.fang,6);
  await page.evaluate(()=>window.handleGameBack());
  assert.ok(await page.isVisible('#tools[open]'));
  await page.tap('#leave');
  await open('ember');
  assert.deepEqual((await read('ember')).boards[1].offer,choices);
  assert.deepEqual((await read('ember')).boards[1].relics,[],'An unlock does not grant an automatic bonus');
  await page.tap('#ember-choice-1');
  await page.waitForSelector('#ember-board[data-phase="run"]');
  const client=await page.context().newCDPSession(page);
  const touch=(type,dx=0)=>client.send('Input.dispatchTouchEvent',{
    type,touchPoints:type==='touchEnd'?[]:[{x:x+width*.35+dx,y:y+height*.68,id:1}]
  });
  await touch('touchStart');
  await touch('touchMove',80);
  await page.waitForSelector('#ember-board[data-stick="true"]');
  await page.waitForTimeout(230);
  await touch('touchEnd');
  await page.waitForSelector('#ember-board[data-stick="false"]');
  await client.detach();
  await page.tap('#pause');
  const hunter=(await read('ember')).boards[1];
  assert.equal(hunter.skills[choices[1]],draft.skills[choices[1]]+1);
  assert.ok(hunter.x>draft.x && hunter.tick>draft.tick);
  await page.tap('#leave');

  await open('skyfleet');
  const sky=page.locator('#skyfleet-board');
  assert.equal(await sky.getAttribute('data-phase'),'ready');
  assert.equal(await sky.getAttribute('data-archers'),'1');
  const skyBox=await sky.boundingBox();
  await page.touchscreen.tap(skyBox.x+skyBox.width*.276,skyBox.y+skyBox.height*.65);
  await page.waitForSelector('#skyfleet-board[data-phase="battle"]');
  await page.waitForSelector('#skyfleet-board[data-archers="28"]',{timeout:10000});
  assert.ok(Number(await sky.getAttribute('data-aim'))<30);
  await page.tap('#pause');
  const legion=(await read('skyfleet')).boards[1];
  assert.ok(legion.tick>0 && legion.x<.3 && legion.archers===28);
  await page.tap('#leave');
  await open('skyfleet');
  assert.ok((await read('skyfleet')).boards[1].tick>=legion.tick);
  await page.tap('#pause');
  await page.tap('#leave');

  await open('nectar');
  const original=(await read('nectar')).boards[1];
  const board=page.locator('#nectar-board');
  const box=await board.boundingBox();
  const bottles=nectarLayout(box.width,box.height,original.bottles.length);
  const tapBottle=i=>page.touchscreen.tap(box.x+bottles[i].x,box.y+bottles[i].y);
  await page.tap('#hint');
  await page.waitForSelector('#nectar-board[data-target]');
  await tapBottle(Number(await board.getAttribute('data-target')));
  assert.equal((await read('nectar')).boards[1].moves,1);
  await page.tap('#nectar-undo');
  assert.deepEqual((await read('nectar')).boards[1].bottles,original.bottles);
  for(const [from,to] of nectarSolution(original)){
    await tapBottle(from);
    await tapBottle(to);
  }
  await page.waitForSelector('#victory-stars:visible');
  const garden=await read('nectar');
  assert.equal(garden.completed,1);
  assert.equal(garden.stars[1],3);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:profile:v1')).wins.nectar),1);
  await page.tap('#resume');
  assert.equal(await page.innerText('#level-count'),'2 / 100');
  assert.deepEqual(errors,[]);
});

for(const locale of ['uk-UA','en-US']){
  test('Ember Watch keeps unlocked relics without pre-equipping them and Legion keeps upgrades · '+locale,async t=>{
    const portrait={width:320,height:568},landscape={width:568,height:320};
    const page=await browser.newPage({locale,viewport:portrait,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    t.after(()=>page.close());
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400) errors.push(r.url());});
    const key=id=>'free-vibe-clickers:game:'+id+':v1';
    const read=id=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key(id));
    const localized=async sheet=>{
      assert.equal(/[а-яіїєґ]/i.test(await sheet.innerText()),locale==='uk-UA');
      assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1 &&
        el.getBoundingClientRect().width<=innerWidth+1 && el.getBoundingClientRect().height<=innerHeight+1));
    };
    await page.goto(origin+'/index.html');
    const s=legionModel.create(8,31,1);
    // Save while the last ranks are still marching, shortly before wave 2.
    while(s.tick<s.duration-100 && s.archers){
      if(!s.tick) legionModel.steer(s,.105);
      if(s.archers===28) legionModel.steer(s,.5);
      legionModel.step(s,[]);
    }
    assert.ok(s.units.length && !s.passed && s.archers===28 && legionModel.canResume(s));
    await page.evaluate(([ember,legion,board])=>{
      localStorage.setItem(ember,JSON.stringify({completed:0,boards:{},
        collection:{progress:{fang:6,spur:12,heart:1},equipped:['fang','heart']}}));
      localStorage.setItem(legion,JSON.stringify({completed:0,boards:{1:board}}));
    },[key('ember'),key('skyfleet'),s]);
    await page.tap('#play-ember');
    await page.tap('#ember-collection');
    const vault=page.locator('#ember-vault[open]');
    assert.equal(await vault.locator('[data-relic]').count(),16);
    assert.equal(await vault.locator('[data-unlocked=true]').count(),3);
    assert.equal(await page.locator('#ember-equip').count(),0);
    for(const [id,viewport] of [['fang',portrait],['heart',landscape]]){
      await page.setViewportSize(viewport);
      await vault.locator('[data-relic='+id+']').tap();
      await localized(vault);
      assert.equal(await vault.locator('[aria-pressed=true]').getAttribute('data-relic'),id);
    }
    await vault.locator('[data-relic=compass]').tap();
    assert.equal(await vault.locator('[data-relic=compass]').getAttribute('data-unlocked'),'false');
    await vault.locator('[data-close]').tap();
    await page.tap('#start-mode');
    await page.tap('#ember-board');
    assertEmberStart((await read('ember')).boards[1],'bolt');
    await page.tap('#pause');
    await page.tap('#leave');
    const start=new Date('2026-04-10T12:00:00Z');
    await page.clock.install({time:start});
    await page.clock.pauseAt(new Date(+start+1000));
    const viewport=locale==='uk-UA' ? portrait : landscape;
    await page.setViewportSize(viewport);
    await page.tap('#play-skyfleet');
    await page.tap('#start-mode');
    const field=page.locator('#skyfleet-board');
    const client=await page.context().newCDPSession(page);
    const side=locale==='uk-UA' ? .28 : .72;
    const touch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,
      touchPoints:type==='touchEnd' ? [] : [{x:x*viewport.width,y:viewport.height*.65,id:1}]});
    // Chrome can defer a continuous pointermove to its next real frame even after
    // CDP acknowledges the touch. Start the simulated hold when the board receives it.
    await field.evaluate(el=>{
      el.addEventListener('pointermove',e=>{window.legionTouchX=e.clientX;});
    });
    const move=async x=>{
      await touch('touchMove',x);
      await page.waitForFunction(px=>Math.abs(window.legionTouchX-px)<1,x*viewport.width,{polling:10});
    };
    // Keep one finger down across the wave boundary, steer to one barrel and back.
    await touch('touchStart',.5);
    await page.clock.runFor(1850);
    assert.equal(await field.getAttribute('data-phase'),'battle');
    assert.equal(await field.getAttribute('data-wave'),'2');
    assert.equal(await page.locator('#legion-upgrade').count(),0);
    await move(side);
    await page.clock.runFor(2100);
    assert.equal(await field.getAttribute('data-lane'),side<.5 ? '-1' : '1');
    assert.equal(await field.getAttribute('data-armament'),side<.5 ? 'power' : 'speed');
    await move(.5);
    await page.clock.runFor(320);
    assert.equal(await field.getAttribute('data-lane'),'0');
    assert.equal(await field.getAttribute('data-aim'),'50');
    await touch('touchEnd');
    await client.detach();
    await page.tap('#pause');
    const next=(await read('skyfleet')).boards[1];
    assert.ok(next.tick>s.tick+110);
    assert.deepEqual(next.weapon,{power:Number(side<.5),speed:Number(side>.5),pierce:0});
    await page.tap('#leave');
    await page.setViewportSize(viewport===landscape ? portrait : landscape);
    await page.tap('#play-skyfleet');
    await page.tap('#start-mode');
    await page.clock.runFor(250);
    await page.tap('#pause');
    const resumed=(await read('skyfleet')).boards[1];
    assert.deepEqual(resumed.weapon,next.weapon);
    assert.equal(resumed.armament,next.armament);
    assert.ok(resumed.tick>next.tick);
    assert.deepEqual(errors,[]);
  });
}

test('Last Legion completes a fresh campaign battle on one uninterrupted touch',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:360,height:740},isMobile:true,hasTouch:true});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-04-10T12:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+1000));
  await page.goto(origin+'/index.html');
  await page.tap('#play-skyfleet');
  await page.tap('#start-mode');
  const field=page.locator('#skyfleet-board');
  await field.waitFor();
  await page.clock.runFor(90);
  await field.evaluate(el=>el.addEventListener('pointermove',e=>{window.legionTouchX=e.clientX;}));
  const client=await page.context().newCDPSession(page);
  const touch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,
    touchPoints:type==='touchEnd' ? [] : [{x,y:450,id:1}]});
  // One 180 ms slide each way. Pick up troops, alternate the Scorpion
  // and Ballista, then aim at the right shield ahead of the warlord.
  const left=81,center=180,right=279;
  let finger=left,elapsed=0;
  await touch('touchStart',left);
  await page.clock.runFor(830);
  const partial=Number(await field.getAttribute('data-archers'));
  assert.ok(partial>1 && partial<28);
  elapsed=830;
  for(const [ms,target] of [[3100,center],[5600,left],[7850,center],[11200,left],[13150,center],
    [16300,left],[18500,center],[21500,left],[23400,center],[26700,left],[29100,center],
    [31900,right],[34000,center]]){
    await page.clock.runFor(ms-elapsed);
    assert.equal(await field.getAttribute('data-phase'),'battle');
    if(ms===3100) assert.equal(await field.getAttribute('data-archers'),'28');
    if(ms===7850) assert.equal(await field.getAttribute('data-armament'),'power');
    if(ms===18500) assert.equal(await field.getAttribute('data-armament'),'pierce');
    for(let step=1;step<=5;step++){
      const x=finger+(target-finger)*step/5;
      await touch('touchMove',x);
      await page.waitForFunction(px=>Math.abs(window.legionTouchX-px)<1,x,{polling:10});
      await page.clock.runFor(36);
    }
    finger=target;
    elapsed=ms+180;
  }
  await page.clock.runFor(37000-elapsed);
  assert.equal(await field.getAttribute('data-phase'),'boss');
  await page.clock.runFor(6500);
  await touch('touchEnd');
  await client.detach();
  const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:skyfleet:v1')));
  assert.equal(save.completed,1);
  assert.equal(save.stars[1],3);
  assert.deepEqual(errors,[]);
});

test('Ember Watch rolls XP over and deals queued levels and a chest without resuming combat',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  t.after(()=>page.close());
  page.setDefaultTimeout(7000);
  const key='free-vibe-clickers:game:ember:v1';
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).boards[1],key);
  const open=async()=>{
    await page.tap('#play-ember');
    await page.tap('#start-mode');
    await page.waitForSelector('#ember-board[data-phase="offer"]');
  };
  await page.goto(origin+'/index.html');
  const board=emberModel.create(3,123,1);
  emberModel.start(board);
  board.items=[{kind:'chest',x:0,y:0}];
  board.gems=[1,2,3].map(n=>({x:0,y:0,value:emberModel.experience(n)}));
  board.xp=5;
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({completed:0,boards:{1:s}})),[key,board]);
  await open();
  for(const level of [2,3,4]){
    const draft=await read();
    assert.equal(draft.level,4);
    assert.equal(draft.xp,5);
    assert.equal(draft.tick,1);
    assert.equal(draft.reward,'level');
    assert.equal(draft.pendingLevels,4-level);
    assert.equal(draft.banked,1);
    if(level===3){
      await page.setViewportSize({width:568,height:320});
      await page.reload();
      await open();
      assert.deepEqual((await read()).offer,draft.offer);
    }
    assert.equal(await page.innerText('#ember-title'),'Рівень '+level+' · Обери підсилення');
    assert.equal(await page.innerText('#ember-pane header b'),'У черзі · '+(5-level));
    await page.tap('#ember-choice-0');
  }
  const chest=await read();
  assert.equal(chest.reward,'chest');
  assert.equal(chest.banked,0);
  for(let left=chest.chestSize;left>0;left--){
    const draft=await read();
    assert.equal(draft.tick,1);
    assert.equal(draft.chestLeft,left);
    await page.tap('#ember-choice-0');
  }
  await page.waitForSelector('#ember-board[data-phase="run"]');
  assert.ok(await page.isHidden('#ember-pane'));
});

test('Ember Watch keeps a held stick through a draft and accepts a second finger for the dash',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:360,height:740},isMobile:true,hasTouch:true});
  t.after(()=>page.close());
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const key='free-vibe-clickers:game:ember:v1';
  const start=new Date('2026-04-10T12:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+1000));
  await page.goto(origin+'/index.html');
  const board=emberModel.create(3,123,1);
  emberModel.start(board);
  // Even with a ready pair, a level-up is an ordinary skill draft.
  board.skills.bolt=board.skills.ruby=5;
  board.xp=emberModel.experience(board.level);
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({completed:0,boards:{1:s}})),[key,board]);
  await page.tap('#play-ember');
  await page.tap('#start-mode');
  const field=page.locator('#ember-board'),dash=page.locator('#ember-dash');
  await field.waitFor();
  const client=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  const stick={x:155,y:510,id:1};
  await touch('touchStart',{...stick,x:90});
  await touch('touchMove',stick);
  await page.clock.runFor(100);
  assert.equal(await field.getAttribute('data-phase'),'offer');
  assert.equal(await page.locator('#ember-pane [data-evolution=true]').count(),0);
  assert.ok(await dash.isHidden());
  assert.equal(await field.getAttribute('data-stick'),'true');
  await page.keyboard.press('1');
  await page.clock.runFor(110);
  assert.equal(await field.getAttribute('data-phase'),'run');
  assert.equal(await field.getAttribute('data-stick'),'true');
  const b=await dash.boundingBox();
  assert.ok(b.width>=44 && b.height>=44);
  await touch('touchStart',stick,{x:b.x+b.width/2,y:b.y+b.height/2,id:2});
  await page.clock.runFor(250);
  assert.equal(await field.getAttribute('data-stick'),'true');
  assert.equal(await dash.getAttribute('data-ready'),'false');
  await touch('touchEnd');
  await client.detach();
  await page.tap('#pause');
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).boards[1],key);
  assert.ok(saved.dashCooldown>0 && saved.x-board.x>=100);
  assert.deepEqual(errors,[]);
});

test('Ember Watch accepts overlapping thumbs in either order and runs from the regripped stick',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:360,height:740},isMobile:true,hasTouch:true});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const key='free-vibe-clickers:game:ember:v1';
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).boards[1],key);
  const start=new Date('2026-04-10T12:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+1000));
  await page.goto(origin+'/index.html');
  const board=emberModel.create(3,51,1);
  emberModel.start(board);
  board.items=[{kind:'chest',x:0,y:0}];
  emberModel.step(board,0,0);
  assert.equal(board.chestLeft,2);
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({completed:0,boards:{1:s}})),[key,board]);
  await page.tap('#play-ember');
  await page.tap('#start-mode');
  const field=page.locator('#ember-board');
  const client=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  const card=async id=>{
    const b=await page.locator('#ember-choice-0').boundingBox();
    return {x:b.x+b.width/2,y:b.y+b.height/2,id};
  };
  // Start on a card, then take the joystick with the other thumb before
  // lifting the first. Chrome suppresses its usual click in this sequence.
  const first=await card(1),stick={id:2,x:145,y:630};
  await touch('touchStart',first);
  await touch('touchStart',{...stick,x:70});
  await touch('touchMove',stick);
  await page.clock.runFor(3000);
  await touch('touchEnd',first);
  const bonus=await read();
  assert.equal(bonus.skills[board.offer[0]],board.skills[board.offer[0]]+1);
  assert.equal(bonus.offer.length,3,'The bonus choice needs a separate tap');
  assert.equal(bonus.tick,board.tick);
  assert.equal(await field.getAttribute('data-stick'),'true');
  const second=await card(3);
  await touch('touchStart',stick,second);
  await touch('touchEnd',second);
  assert.equal(await field.getAttribute('data-phase'),'run');
  // Keep holding still. No pointermove should be needed to resume running.
  await page.clock.runFor(17);
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  assert.ok((await read()).x>board.x,'The first frame already moves the hunter');
  await page.clock.runFor(333);
  await page.evaluate(()=>window.handleGameBack());
  await page.waitForSelector('#tools[open]');
  const saved=await read();
  assert.deepEqual(saved.offer,[]);
  assert.equal(saved.skills[bonus.offer[0]],bonus.skills[bonus.offer[0]]+1);
  assert.ok(saved.tick>board.tick && saved.tick<=board.tick+22);
  assert.ok(saved.x>board.x+30 && saved.y===board.y);
  assert.equal(await field.getAttribute('data-stick'),'false','A real pause releases the stick');
  await touch('touchEnd');
  await client.detach();
  assert.deepEqual(errors,[]);
});

test('Ember Watch resumes a free run through ten minutes and keeps its own best score',async t=>{
  const page=await browser.newPage({locale:'en-US',viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const start=new Date('2026-04-10T12:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+1000));
  await page.goto(origin+'/index.html');
  const key='free-vibe-clickers:game:ember:v1';
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const write=save=>page.evaluate(([key,save])=>localStorage.setItem(key,JSON.stringify(save)),[key,save]);
  const free=emberModel.createFree(42,{map:'reef'});
  emberModel.start(free);
  Object.assign(free,{enemies:[],tick:10*60*60-6,points:1230});
  await write({completed:0,boards:{},preferredMode:'free',free,records:{'free-3':15},recordBest:2});
  await page.tap('#play-ember');
  assert.equal(await page.innerText('#resume-free-label'),'Continue · Seed: 42');
  await page.tap('#resume-free');
  await page.clock.runFor(250);
  await page.tap('#pause');
  const saved=await read();
  assert.ok(saved.free.boss && !saved.free.won);
  assert.equal(saved.free.enemies.find(e=>e.kind==='boss').form,'kraken');
  assert.equal(saved.records.endless,1230);
  assert.equal(saved.records['free-3'],15);
  assert.equal(saved.recordBest,2);
  assert.equal(await page.innerText('#level-count'),'Best 1230');
  assert.ok(await page.isHidden('#menu-choose-level'));
  assert.equal(await page.innerText('#restart'),'Restart');
  assert.equal(await page.innerText('#new-free'),'New run');
  await page.tap('#restart');
  assert.doesNotMatch(await page.innerText('#replace-board'),/level|board/i);
  await page.tap('#confirm-replace');
  const restarted=(await read()).free;
  assert.equal(restarted.seed,42);
  assert.equal(restarted.map,'reef');
  assertEmberStart(restarted,'bolt');
  assert.equal(restarted.tick,0);
  assert.equal(restarted.endless,true);
  assert.equal(restarted.boss,false);
  await page.tap('#pause');
  await page.tap('#new-free');
  const next=await read();
  assert.equal(next.free.endless,true);
  assert.notEqual(next.free.seed,42);
  assert.equal(next.records.endless,1230);
  await page.tap('#pause');
  await page.tap('#leave');
  // Losing in endless mode must allow another attempt rather than advancing a level.
  const fresh=structuredClone(next.free);
  emberModel.start(next.free);
  next.free.hp=1;
  next.free.hazards=[{kind:'mark',caster:0,x:0,y:0,r:60,life:1,duration:60}];
  await write(next);
  await page.reload();
  await page.tap('#play-ember');
  await page.tap('#resume-free');
  await page.clock.runFor(100);
  assert.ok(await page.isVisible('#loss-exit'));
  assert.equal(await page.innerText('#resume'),'Restart');
  assert.match(await page.innerText('#game-result'),/Best 1230/);
  assert.equal((await read()).completed,0);
  await page.tap('#resume');
  assert.deepEqual((await read()).free,fresh);
  assert.deepEqual(errors,[]);
});

test('Ember Watch keeps one scored record run through a boss, a reload and defeat',async t=>{
  const page=await browser.newPage({locale:'en-US',viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const start=new Date('2026-04-10T12:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+1000));
  await page.goto(origin+'/index.html');
  const key='free-vibe-clickers:game:ember:v1';
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const write=save=>page.evaluate(([key,save])=>localStorage.setItem(key,JSON.stringify(save)),[key,save]);
  const resume=async()=>{
    await page.tap('#start-mode');
    assert.ok(await page.isVisible('#record-ready'));
    await page.clock.runFor(3800);
    assert.ok(await page.isHidden('#record-ready'));
  };
  // A save from the old round mode was in the final phase of its boss.
  const board=emberModel.create(4,123);
  emberModel.start(board);
  const boss={...board.enemies[0],kind:'boss',form:'demon',x:100,y:0,hp:1,max:1100,cast:100};
  Object.assign(board,{tick:4*emberModel.waveTime+1,level:12,points:1230,enemies:[boss],boss:true,items:[],next:600});
  board.skills.bolt=3;
  await write({completed:3,boards:{},preferredMode:'record',recordBest:5,
    recordRun:{size:4,streak:3,seed:123,series:48,board}});
  await page.tap('#play-ember');
  assert.equal(await page.innerText('#record-best'),'1230 pts');
  assert.equal(await page.innerText('#start-mode'),'Continue · 1230 pts');
  assert.doesNotMatch(await page.innerText('#record-description'),/round|level/i);
  await resume();
  assert.equal(await page.innerText('#level-label'),'Record run');
  assert.equal(await page.innerText('#run-score'),'Score 1730');
  assert.equal(await page.innerText('#level-count'),'Best 1730 pts');
  for(const selector of ['.level-tasks','#record-countdown','#overlay']) assert.ok(await page.isHidden(selector));
  await page.tap('#pause');
  await page.tap('#leave');
  await page.tap('#confirm-exit');
  const saved=await read();
  const run=saved.recordRun;
  assert.equal(run.streak,0);
  assert.ok(run.board.endless && run.board.tick>board.tick+30 && !run.board.won);
  assert.equal(run.board.stats.bosses,1);
  assert.ok(run.board.items.some(i=>i.kind==='chest'));
  assert.equal(run.board.skills.bolt,3);
  assert.equal(saved.recordPoints,1730);
  assert.equal(saved.recordBest,5);
  assert.equal(saved.records,undefined,'record mode must not depend on a prior free run');
  assert.equal(saved.completed,3);
  run.board.hp=1;
  run.board.hazards=[{kind:'mark',caster:0,x:0,y:0,r:60,life:2,duration:60}];
  await write(saved);
  await page.reload();
  await page.tap('#play-ember');
  assert.equal(await page.innerText('#start-mode'),'Continue · 1730 pts');
  await resume();
  assert.equal(await page.innerText('#game-result'),'Score 1730');
  assert.equal(await page.innerText('#record-result'),'Best 1730 pts');
  assert.equal((await read()).recordRun,undefined);
  await page.tap('#resume');
  const next=await read();
  assert.equal(next.recordPoints,1730);
  assert.equal(next.recordRun.board.points,0);
  assert.ok(next.recordRun.board.endless);
  assert.equal(next.free,undefined);
  assert.deepEqual(errors,[]);
});

test('All games start record runs without configuration or builder saves',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/index.html');
  const games=await page.locator('.game-card').evaluateAll(nodes=>nodes.map(el=>el.dataset.game));
  for(const id of games){
    await page.tap('#play-'+id);
    await page.waitForSelector('#launch[open]');
    assert.deepEqual(await page.locator('#launch').getByRole('tab').allInnerTexts(),['Кампанія','Рекордна гра',id==='ember'?'Вільний забіг':'Конструктор']);
    await page.tap('#record-tab');
    assert.equal(await page.innerText('#start-mode'),'Грати');
    assert.equal(await page.locator('#launch .sheet-body :is(input,select,button):not(#ember-collection):visible').count(),0);
    if(id==='ember') assert.ok(await page.isVisible('#ember-collection'));
    assert.ok(await page.locator('#launch .mode-tabs').evaluate(el=>el.scrollWidth<=el.clientWidth));
    await page.tap('#start-mode');
    assert.equal(await page.innerText('#level-label'),['starpaws','ember'].includes(id) ? 'Рекордна гра' : 'Раунд 1');
    await page.tap('#pause');
    assert.ok(await page.isHidden('#menu-choose-level'));
    assert.ok(await page.isHidden('#new-free'));
    await page.tap('#leave');
    await page.waitForSelector('#record-exit[open]');
    assert.match(await page.innerText('#exit-note'),/втратити прогрес і рекорд/);
    await page.evaluate(()=>window.handleGameBack());
    assert.ok(await page.isVisible('#tools'));
    await page.tap('#leave');
    await page.tap('#confirm-exit');
    const saved=await page.evaluate(id=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:'+id+':v1')),id);
    assert.equal(saved.preferredMode,'record');
    assert.equal(saved.free,undefined);
    assert.deepEqual(saved.boards ?? {},{});
    assert.ok(saved.recordRun.board,id);
    if(id==='ember'){
      assert.ok(saved.recordRun.board.endless);
      assertEmberStart(saved.recordRun.board,'bolt');
    }
    await page.tap('#play-'+id);
    assert.match(await page.innerText('#start-mode'),/^Продовжити ·/);
    await page.tap('#start-mode');
    const moving=['starpaws','color-bastion','orbit','ember','skyfleet','prism','tide'].includes(id);
    assert.equal(await page.isVisible('#record-ready'),moving,id);
    await page.tap('#pause');
    await page.tap('#leave');
    await page.tap('#confirm-exit');
    const resumed=await page.evaluate(id=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:'+id+':v1')).recordRun,id);
    assert.equal(resumed.seed,saved.recordRun.seed,id);
    assert.equal(resumed.streak,0);
    if(id==='color-bastion') assert.deepEqual(resumed.board.quest,saved.recordRun.board.quest);
    else if(id!=='sweet-shop') assert.deepEqual(resumed.board,saved.recordRun.board,id);
  }
  assert.deepEqual(errors,[]);
});

test('Record streak rolls to the next deal automatically and preserves both saves',async t=>{
  const page=await browser.newPage({locale:'en-US',viewport:{width:375,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  await page.clock.install();
  await page.goto(origin+'/index.html');
  const key='free-vibe-clickers:game:reef:v1';
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const saved={completed:1,stars:{1:3},boards:{2:reefModel.create(12,23)},free:reefModel.create(16,17)};
  await page.evaluate(({key,saved})=>{
    localStorage.setItem(key,JSON.stringify(saved));
    let nextSeed=102;
    crypto.getRandomValues=words=>{words[0]=nextSeed++;return words;};
  },{key,saved});
  await page.tap('#play-reef');
  await page.tap('#record-tab');
  await page.tap('#start-mode');
  const state=(await read()).recordRun.board;
  assert.equal(state.seed,102);
  while(reefModel.progress(state)[0]<state.size){
    const move=reefModel.hint(state);
    await tapReef(page,state,move);
    assert.ok(reefModel.play(state,move));
  }
  await page.waitForSelector('#record-result');
  assert.equal(await page.innerText('#record-result'),'Streak 1 · New best!');
  assert.ok(await page.isHidden('#replay-level'));
  assert.equal(await page.innerText('#record-countdown'),'Next round in 5s');
  await page.clock.fastForward(2100);
  assert.match(await page.innerText('#record-countdown'),/Next round in [23]s/);
  await page.tap('#loss-exit');
  await page.clock.fastForward(6500);
  assert.ok(await page.isVisible('#record-exit'));
  assert.equal(await page.innerText('#level-label'),'Round 1');
  await page.tap('#record-exit [data-close]');
  await page.waitForSelector('#record-exit',{state:'hidden'});
  await page.clock.fastForward(3500);
  await page.waitForFunction(()=>document.getElementById('level-label').textContent==='Round 2');
  const second=(await read()).recordRun.board;
  assert.notEqual(second.seed,state.seed);
  assert.notEqual(second.size,state.size);
  const move=reefModel.hint(second);
  await tapReef(page,second,move);
  assert.ok(reefModel.play(second,move));
  await page.tap('#pause');
  await page.tap('#leave');
  await page.tap('#confirm-exit');
  const {recordRun,...after}=await read();
  assert.deepEqual(recordRun.board,second);
  assert.equal(recordRun.streak,1);
  assert.deepEqual(after,{...saved,preferredMode:'record',recordBest:1});
  await page.reload();
  await page.tap('#play-reef');
  assert.equal(await page.innerText('#record-best'),'Rounds won in a row · 1');
  assert.equal(await page.innerText('#start-mode'),'Continue · round 2');
  await page.tap('#start-mode');
  assert.equal(await page.innerText('#level-label'),'Round 2');
  assert.deepEqual((await read()).recordRun.board,second);
  while(reefModel.progress(second)[0]<second.size){
    const action=reefModel.hint(second);
    await tapReef(page,second,action);
    assert.ok(reefModel.play(second,action));
  }
  await page.waitForSelector('#record-result');
  await page.evaluate(()=>window.handleGameBack());
  await page.tap('#confirm-exit');
  const pending=(await read()).recordRun;
  assert.equal(pending.streak,2);
  assert.equal(pending.board,undefined);
  await page.reload();
  await page.tap('#play-reef');
  assert.equal(await page.innerText('#start-mode'),'Continue · round 3');
  await page.tap('#start-mode');
  assert.equal((await read()).recordRun.board.seed,pending.seed);
  assert.equal((await read()).recordBest,2);
});

async function finalePage(t,locale='uk-UA',viewport={width:360,height:640}){
  const page=await browser.newPage({locale,viewport,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  t.after(()=>page.close());
  page.setDefaultTimeout(5000);
  await page.clock.install({time:new Date('2025-01-01T00:00:00Z')});
  await page.goto(origin+'/index.html');
  await page.clock.pauseAt(new Date('2025-01-01T00:01:00Z'));
  return page;
}

test('Starpaws saves on crossing, finishes its jump in visible time and resets on advance',async t=>{
  const page=await finalePage(t,'uk-UA',{width:320,height:568});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const key='free-vibe-clickers:game:starpaws:v1';
  const frame=()=>page.locator('#starpaws-board').evaluate(el=>el.toDataURL());
  const hide=hidden=>page.evaluate(hidden=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
    document.dispatchEvent(new Event('visibilitychange'));
  },hidden);
  const first=paws.campaignBoard(1);
  first.x=12;
  first.peak=first.y=first.size*10-1;
  const second=paws.campaignBoard(2);
  second.y=paws.bottom(second)-25;
  second.vy=-100;
  await page.evaluate(({key,first,second})=>localStorage.setItem(key,JSON.stringify({completed:0,boards:{1:first,2:second}})),{key,first,second});
  await page.tap('#play-starpaws');
  await page.tap('#start-mode');
  await page.clock.runFor(200);
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  assert.equal(saved.completed,1);
  assert.equal(saved.stars[1],3);
  assert.equal(saved.boards[1],undefined);
  assert.ok(await page.isDisabled('#hint'));
  assert.ok(await page.isHidden('#overlay'));
  const takeoff=await frame();
  await page.clock.runFor(520);
  assert.ok(await frame()!==takeoff);
  await hide(true);
  const paused=await frame();
  await page.clock.runFor(3000);
  assert.ok(await frame()===paused);
  await hide(false);
  await page.setViewportSize({width:667,height:320});
  await page.clock.runFor(800);
  assert.ok(await page.isHidden('#overlay'));
  await page.clock.runFor(500);
  assert.equal(await page.locator('#victory-stars .earned').count(),3);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:profile:v1')).wins.starpaws),1);
  assert.match(await page.innerText('#win-reward'),/\+50[\s\S]*\+3[\s\S]*\+25 XP/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:studio:v1')).coins),170);
  await page.tap('#resume');
  await page.clock.runFor(150);
  assert.ok(await page.isHidden('#overlay'));
  assert.equal(await page.locator('.victory-confetti').count(),0);
  await page.clock.runFor(500);
  assert.ok(await page.isVisible('#loss-exit'));
  assert.equal(await page.innerText('#overlay-title'),'Кіт упав');
  assert.ok(await page.isHidden('#win-reward'));
  assert.deepEqual(errors,[]);
});

test('Record win pauses the final card for exit confirmation before the five-second countdown',async t=>{
  const page=await finalePage(t,'en-US');
  const key='free-vibe-clickers:game:reef:v1';
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const board=reefModel.create(12,23);
  while(reefModel.progress(board)[0]<board.size-1) assert.ok(reefModel.play(board,reefModel.hint(board)));
  const run={seed:board.seed,size:board.size,streak:2,series:12,board};
  await page.evaluate(({key,run})=>localStorage.setItem(key,JSON.stringify({completed:0,boards:{},recordRun:run})),{key,run});
  await page.tap('#play-reef');
  await page.tap('#record-tab');
  await page.tap('#start-mode');
  await tapReef(page,board,reefModel.hint(board));
  await page.clock.runFor(240);
  assert.equal((await read()).recordRun.streak,3);
  assert.ok(await page.isHidden('#overlay'));
  assert.ok(await page.isDisabled('#reef-undo'));
  await page.evaluate(()=>window.handleGameBack());
  await page.clock.runFor(7000);
  assert.ok(await page.isVisible('#record-exit'));
  assert.equal((await read()).recordRun.board,undefined);
  assert.ok(await page.isVisible('.board.ending-paused'));
  await page.tap('#record-exit [data-close]');
  // The dialog hides synchronously, but its queued close event resumes the clock.
  await page.waitForSelector('.board[data-ending=win]:not(.ending-paused)');
  await page.clock.runFor(400);
  assert.ok(await page.isHidden('#record-countdown'));
  await page.clock.runFor(600);
  assert.equal(await page.innerText('#record-countdown'),'Next round in 5s');
  await page.clock.runFor(5300);
  assert.equal(await page.innerText('#level-label'),'Round 4');
  assert.ok(await page.isHidden('#overlay'));
  assert.equal((await read()).recordRun.streak,3);
});

test('Starpaws trampoline, upward pulse and Ukrainian guide survive screen rotation',async t=>{
  const page=await finalePage(t,'uk-UA',{width:320,height:568});
  const key='free-vibe-clickers:game:starpaws:v1';
  const free=paws.create(200,66,['trampoline'],0,6);
  const pad=free.platforms.find(p=>p.boost==='trampoline');
  free.x=pad.x;
  free.y=free.peak=pad.y+paws.pads.trampoline.height+.1;
  free.vy=-120;
  free.moves=4;
  await page.evaluate(({key,free})=>localStorage.setItem(key,JSON.stringify({completed:0,boards:{},free})),{key,free});
  await page.tap('#play-starpaws');
  await page.tap('#free-tab');
  assert.equal(await page.inputValue('#paws-sector'),'6');
  await page.tap('#resume-free');
  await page.clock.runFor(160);
  assert.equal(await page.innerText('#paws-zone'),'Туманний риф');
  await page.keyboard.press('Space');
  await page.clock.runFor(120);
  assert.ok(await page.isDisabled('#paws-pulse'));
  await page.tap('#controls-help');
  for(const [width,height] of [[320,568],[640,360]]){
    await page.setViewportSize({width,height});
    for(const [tab,text] of [['Стрибки','Кіт стрибає сам'],['Острови','Стінки'],['Політ','у межах конуса']]){
      await page.getByRole('tab',{name:tab,exact:true}).tap();
      const body=page.locator('#controls-dialog .sheet-body');
      assert.ok((await body.innerText()).includes(text));
      assert.ok(await body.evaluate(el=>el.clientWidth>=el.scrollWidth && el.clientHeight>100));
    }
  }
  const saved=await page.evaluate(key=>{
    window.dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(key)).free;
  },key);
  assert.ok(saved.spin>0 && saved.spin<paws.spinTime);
  assert.ok(saved.shot.age>0 && saved.shot.y>pad.y);
});

test('Starpaws has 100 levels, configurable elements, live controls and an independent height record',async t=>{
  const page=await browser.newPage({locale:'en-US',viewport:{width:360,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const key='free-vibe-clickers:game:starpaws:v1';
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.goto(origin+'/index.html');
  const final=paws.campaignBoard(100);
  final.y=final.peak=final.size*10-1;
  await page.evaluate(({key,final})=>localStorage.setItem(key,JSON.stringify({completed:99,boards:{100:final}})),{key,final});
  await page.tap('#play-starpaws');
  assert.equal(await page.innerText('.campaign-info span'),'Winter Fair');
  await page.tap('#choose-level');
  assert.equal(await page.innerText('#map-title'),'Winter Fair');
  assert.equal(await page.locator('#level-map.winter .map-scene').count(),10);
  assert.match(await page.locator('.map-scene').nth(2).evaluate(el=>getComputedStyle(el).backgroundImage),/bridge\.webp/);
  assert.equal(await page.locator('.level-trail button').count(),100);
  await page.tap('.level-trail [value="100"]');
  await page.waitForSelector('#victory-stars');
  assert.equal(await page.innerText('#paws-zone'),'Star Core');
  assert.equal(await page.innerText('#overlay-title'),'Campaign complete!');
  assert.ok(await page.isHidden('#victory-lock'));
  assert.equal((await read()).stars[100],3);
  await page.tap('#resume');
  await page.tap('#play-starpaws');
  await page.tap('#free-tab');
  assert.doesNotMatch(await page.innerText('#free-options'),/[а-яіїєґ]/i);
  assert.equal(await page.locator('#paws-sector option').count(),11);
  await page.selectOption('#paws-sector',{label:'Asteroid Belt'});
  await page.tap('#free-size');
  await page.tap('#size-grid [value="200"]');
  for(const key of paws.elements.filter(k=>k!=='spring')) await page.tap('#paws-elements [value='+key+']');
  await page.fill('#seed-input','0');
  await page.tap('#start-mode');
  await page.tap('#paws-pulse');
  assert.ok(await page.isDisabled('#paws-pulse'));
  await page.keyboard.down('ArrowRight');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.keyboard.up('ArrowRight');
  await page.tap('#pause');
  const original=(await read()).free;
  assert.ok(original.x>180);
  assert.deepEqual(original.enabled,['spring']);
  assert.equal(original.sector,1);
  assert.equal(original.size,200);
  assert.equal(original.seed,0);
  await page.setViewportSize({width:640,height:360});
  await page.tap('#leave');
  assert.deepEqual((await read()).free,original);
  await page.tap('#play-starpaws');
  await page.tap('#record-tab');
  await page.evaluate(()=>{
    let seed=555;
    crypto.getRandomValues=words=>{words[0]=seed++;return words;};
  });
  await page.tap('#start-mode');
  await page.keyboard.down('ArrowRight');
  await page.waitForSelector('#loss-exit');
  await page.keyboard.up('ArrowRight');
  assert.equal(await page.innerText('#record-result'),'New best!');
  const firstBest=(await read()).recordBest;
  assert.equal((await read()).recordRun,undefined);
  assert.equal(await page.innerText('#game-result'),'Height '+firstBest+' m');
  await page.tap('#resume');
  await page.waitForSelector('#overlay',{state:'hidden'});
  assert.equal(await page.innerText('#level-count'),'Best '+firstBest+' m');
  await page.tap('#pause');
  await page.tap('#leave');
  await page.tap('#confirm-exit');
  const saved=await read();
  assert.ok(saved.recordBest>0);
  assert.deepEqual(saved.free,original);
  assert.equal(saved.completed,100);
  await page.reload();
  await page.tap('#play-starpaws');
  assert.equal(await page.innerText('#record-best'),saved.recordBest+' m');
  assert.equal(await page.innerText('#start-mode'),'Continue · '+paws.height(saved.recordRun.board)+' m');
  await page.tap('#start-mode');
  await page.waitForSelector('#record-ready');
  assert.equal(await page.innerText('#record-digit'),'3');
  await page.waitForFunction(()=>document.getElementById('record-digit').textContent==='2');
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  assert.deepEqual((await read()).recordRun.board,saved.recordRun.board);
  await page.waitForSelector('#record-ready',{state:'hidden'});
  await page.waitForTimeout(150);
  await page.tap('#pause');
  await page.tap('#leave');
  await page.tap('#confirm-exit');
  assert.ok((await read()).recordRun.board.time>saved.recordRun.board.time);
  await page.tap('#play-starpaws');
  await page.tap('#free-tab');
  await page.tap('#resume-free');
  assert.equal(await page.innerText('#level-count'),'200 m');
  assert.equal(await page.innerText('#paws-zone'),'Asteroid Belt');
  await page.tap('#controls-help');
  for(const [width,height] of [[640,360],[320,568]]){
    await page.setViewportSize({width,height});
    for(const tab of ['Jumping','Islands','Flight']){
      await page.getByRole('tab',{name:tab,exact:true}).tap();
      const body=page.locator('#controls-dialog .sheet-body');
      assert.doesNotMatch(await body.innerText(),/[а-яіїєґ]/i);
      assert.ok(await body.evaluate(el=>el.clientWidth>=el.scrollWidth && el.clientHeight>100));
    }
  }
});

test('Leaving during the final hop in Grove preserves the win and cancels the old result', async t=>{
  const page=await finalePage(t);
  const key='free-vibe-clickers:game:grove:v1';
  const maze=groveModel.create(6,45);
  for(const cell of groveModel.route(maze).slice(0,-1)) groveModel.step(maze,cell);
  await page.evaluate(({key,maze})=>localStorage.setItem(key,JSON.stringify({completed:0,boards:{1:maze}})),{key,maze});
  await page.tap('#play-grove');
  await page.tap('#start-mode');
  await page.keyboard.press(maze.pos+1===maze.exit ? 'ArrowRight' : 'ArrowDown');
  await page.clock.runFor(300);
  assert.ok(await page.isHidden('#overlay'));
  assert.ok(await page.isDisabled('#hint'));
  await page.evaluate(()=>window.handleGameBack());
  await page.tap('#play-grove');
  await page.tap('#start-mode');
  await page.clock.runFor(2000);
  assert.equal(await page.innerText('#level-count'),'2 / 100');
  assert.ok(await page.isHidden('#overlay'));
  assert.ok(await page.isEnabled('#hint'));
  assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).stars[1],key),3);
});

test('Reef, Grove and Orbit save independent seeded boards through pause and rotation', async t => {
  const context=await browser.newContext({locale:'en-US',viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  t.after(()=>context.close());
  const page=await context.newPage();
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/index.html');
  for(const id of ['reef','grove','orbit']) {
    const key='free-vibe-clickers:game:'+id+':v1';
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).free,key);
    const launch=()=>page.tap('[data-game='+id+'] button');
    const canvas=page.locator('#'+id+'-board');
    await launch();
    await page.tap('#free-tab');
    await page.fill('#seed-input','0');
    await page.tap('#start-mode');
    await canvas.waitFor();
    assert.doesNotMatch(await page.innerText('#game'),/[а-яіїєґ]/i);
    assert.equal((await read()).seed,0);
    const {x,y,width,height}=await canvas.boundingBox();
    if(id==='reef') {
      const state=await read(), col=reefModel.hint(state);
      await tapReef(page,state,col);
      assert.equal((await read()).top,state.piles[col].at(-1));
    } else if(id==='grove') {
      const {paths,size}=await read();
      const step=paths[0][0], unit=Math.min(width,height)/size;
      await page.touchscreen.tap(x+width/2+unit*(step%size+.5-size/2),y+height/2+unit*(Math.floor(step/size)+.5-size/2));
    } else {
      await page.mouse.move(x+width/2,y+height/2);
      await page.mouse.down();
      await page.mouse.move(x+width*.75,y+height/2);
      assert.equal((await read()).dy,0);
      await page.mouse.up();
      assert.equal((await read()).dy,0);
      await page.keyboard.press('Space');
      assert.ok((await read()).dy<0);
      assert.ok((await read()).paddle>180);
      await page.tap('#hint');
    }
    await page.tap('#pause');
    const saved=await read();
    assert.equal(saved.moves,1,id);
    await page.setViewportSize({width:667,height:320});
    await page.tap('#leave');
    await launch();
    await page.tap('#resume-free');
    await canvas.waitFor();
    if(id==='orbit'){
      assert.ok(saved.height>400);
      orbitModel.resizeField(saved,400);
    }
    assert.deepEqual(await read(),saved);
    await page.tap('#pause');
    await page.tap('#restart');
    await page.tap('#confirm-replace');
    assert.equal((await read()).moves,0);
    assert.equal((await read()).seed,0);
    await page.tap('#pause');
    await page.tap('#leave');
    await page.setViewportSize({width:320,height:568});
  }
  assert.deepEqual(errors,[]);
});

for(const locale of ['uk-UA','en-US']){
  test('Reef Solitaire controls, hints and rotation in '+locale,async t=>{
    const context=await browser.newContext({locale,viewport:{width:320,height:568},isMobile:true,
      hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'});
    t.after(()=>context.close());
    const page=await context.newPage();
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const uk=locale==='uk-UA';
    await page.goto(origin+'/index.html');
    assert.equal(await page.innerText('[data-game=reef] h2'),uk ? 'Пасьянс «Риф»' : 'Reef Solitaire');
    await page.tap('[data-game=reef] button');
    await page.tap('#free-tab');
    await page.tap('#free-size');
    await page.tap('#size-grid [value="30"]');
    await page.fill('#seed-input','13');
    await page.tap('#start-mode');
    const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:reef:v1')).free);
    const state=await read();
    for(const viewport of [{width:320,height:568},{width:568,height:320}]){
      await page.setViewportSize(viewport);
      await page.tap('#controls-help');
      const example=page.locator('.guide-example');
      assert.equal(await example.locator('figcaption').innerText(),uk ? 'На 5 поклади 4 або 6.' : 'Play a 4 or a 6 on a 5.');
      assert.ok(await example.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
      for(const tab of [1,0]){
        await page.tap('#guide-tab-'+tab);
        const panel=page.locator('#guide-panel-'+tab);
        assert.ok(await panel.isVisible());
        assert.equal(/[а-яіїєґ]/i.test(await panel.innerText()),uk);
        assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth &&
          [...el.querySelectorAll('li')].every(row=>row.querySelector('.guide-icon svg') &&
            parseFloat(getComputedStyle(row.querySelector('p')).fontSize)>=14)));
        await panel.locator('li').last().scrollIntoViewIfNeeded();
      }
      await page.tap('#controls-dialog .close-button');
      assert.equal(await page.textContent('#game-announcement'),'');
      const board=page.locator('#reef-board');
      const {width,height}=await board.boundingBox();
      const {statusY}=reefLayout(state,width,height);
      const alpha=await board.evaluate((canvas,y)=>canvas.getContext('2d')
        .getImageData(canvas.width/2,y*canvas.height/canvas.clientHeight,1,1).data[3],statusY);
      assert.equal(alpha,0,'No automatic rank hint or empty badge between the cards');
      await page.tap('#hint');
      state.hints++;
      assert.deepEqual(await read(),state);
      const col=reefModel.hint(state);
      await tapReef(page,state,col);
      assert.equal(reefModel.play(state,col),'match');
      assert.deepEqual(await read(),state);
      await tapReef(page,state,'draw');
      assert.equal(reefModel.play(state,'draw'),'place');
      assert.deepEqual(await read(),state);
      for(let i=0;i<2;i++){
        await page.tap('#reef-undo');
        reefModel.undo(state);
        assert.deepEqual(await read(),state);
      }
    }
    assert.deepEqual(errors,[]);
  });
}

for(const locale of ['uk-UA','en-US']){
  test('Classic solitaire touch, guides, rotation, resume and wins in '+locale,async t=>{
    const page=await browser.newPage({locale,isMobile:true,hasTouch:true,viewport:{width:320,height:568},
      deviceScaleFactor:2,reducedMotion:'reduce'});
    t.after(()=>page.close());
    const uk=locale==='uk-UA';
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(6000);
    const tap=id=>page.tap('#'+id);
    const results=()=>page.locator('.game-card:visible').evaluateAll(nodes=>nodes.map(el=>el.dataset.game));
    await page.goto(origin+'/index.html');
    await tap('filter');
    await page.tap('#filters [value=cards]');
    await page.tap('#filters .primary');
    assert.deepEqual(await results(),['reef','klondike','spider','freecell']);
    for(const word of ['пасіанс','солітер','Solitaire']){
      await page.fill('#search',word);
      assert.deepEqual((await results()).slice(-3),['klondike','spider','freecell']);
    }
    await page.fill('#search','');
    for(const id of ['klondike','spider','freecell']){
      const model=cards.rules(id);
      const key='free-vibe-clickers:game:'+id+':v1';
      const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
      const board=page.locator('#'+id+'-board');
      const open=async()=>{
        await tap('play-'+id);
        await tap('start-mode');
        await board.waitFor();
      };
      const leave=async()=>{await tap('pause');await tap('leave');};
      await open();
      const state=(await read()).boards[1];
      const move=cards.hint(state);
      assert.notEqual(move[0],cards.STOCK);
      for(const [width,height] of [[320,568],[568,320]]){
        await page.setViewportSize({width,height});
        await tap('controls-help');
        assert.ok(await page.locator('.guide-example').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
        for(const tab of [1,0]){
          await tap('guide-tab-'+tab);
          const panel=page.locator('#guide-panel-'+tab);
          assert.ok(await panel.isVisible());
          assert.equal(/[а-яіїєґ]/i.test(await panel.innerText()),uk);
          assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth &&
            [...el.querySelectorAll('li')].every(row=>row.querySelector('.guide-icon svg') &&
            parseFloat(getComputedStyle(row.querySelector('p')).fontSize)>=14)));
          await panel.locator('li').last().scrollIntoViewIfNeeded();
        }
        await page.tap('#controls-dialog [data-close]');
        const bounds=await board.boundingBox();
        const layout=cardLayout(state,bounds.width,bounds.height);
        const center=(i,n=1)=>{
          const r=layout.rect(i,state.piles[i].length-n);
          return [bounds.x+r.x+r.w/2,bounds.y+r.y+(n===1 ? r.h : r.step)/2];
        };
        const start=center(move[0],move[2]),end=center(move[1]);
        if(width===320){
          await page.touchscreen.tap(...start);
          await page.touchscreen.tap(...end);
        }else{
          await page.mouse.move(...start);
          await page.mouse.down();
          await page.mouse.move(...end,{steps:5});
          await page.mouse.up();
        }
        assert.ok(cards.play(state,move));
        assert.deepEqual((await read()).boards[1],state);
        await tap('cards-undo');
        cards.undo(state);
        assert.deepEqual((await read()).boards[1],state);
        if(id!=='freecell'){
          await page.touchscreen.tap(...center(cards.STOCK));
          cards.play(state,[cards.STOCK]);
          assert.deepEqual((await read()).boards[1],state);
          await tap('cards-undo');
          cards.undo(state);
        }
      }
      await tap('hint');
      state.hints++;
      const bounds=await board.boundingBox();
      const target=cardLayout(state,bounds.width,bounds.height).rect(move[1]);
      await page.touchscreen.tap(bounds.x+target.x+target.w/2,bounds.y+target.y+target.h/2);
      cards.play(state,move);
      await leave();
      await open();
      assert.deepEqual((await read()).boards[1],state);
      await leave();
      // Restore a real late-game position and win through the game UI.
      while(id==='spider' ? cards.progress(state)[0]<7 : !cards.finishMoves(state)){
        assert.ok(state.moves<350 && cards.play(state,cards.hint(state)));
      }
      await page.evaluate(({key,state})=>{
        const saved=JSON.parse(localStorage.getItem(key));
        saved.boards[1]=state;
        localStorage.setItem(key,JSON.stringify(saved));
      },{key,state});
      await page.reload();
      await open();
      if(id==='spider'){
        const next=cards.hint(state);
        await tap('hint');
        const goal=cardLayout(state,bounds.width,bounds.height).rect(next[1]);
        await page.touchscreen.tap(bounds.x+goal.x+goal.w/2,bounds.y+goal.y+goal.h/2);
      }else if(id==='freecell') await tap('cards-finish');
      else assert.ok(await page.isHidden('#cards-finish'));
      await page.waitForSelector('#overlay.is-victory');
      assert.equal((await read()).completed,1);
      assert.equal((await read()).stars[1],3);
      await tap('resume');
      await leave();
      await page.setViewportSize({width:320,height:568});
      await tap('play-'+id);
      await tap('free-tab');
      await tap('free-size');
      const size=model.range.open.at(-1);
      await page.tap('#size-grid [value="'+size+'"]');
      await page.fill('#seed-input','73');
      await tap('start-mode');
      assert.deepEqual((await read()).free,model.create(size,73));
      await leave();
    }
    assert.deepEqual(errors,[]);
  });
}

test('Solitaire touch drags move whole runs without breaking single-card moves',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,
    viewport:{width:360,height:720},deviceScaleFactor:2});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const client=await page.context().newCDPSession(page);
  await page.goto(origin+'/index.html');
  const drag=async ([x,y],[endX,endY])=>{
    const send=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',[{x,y}]);
    await send('touchMove',[{x:(x+endX)/2,y:(y+endY)/2}]);
    await send('touchMove',[{x:endX,y:endY}]);
    await send('touchEnd',[]);
  };
  for(const [id,size,seed,from,stack,dest,single] of [
    ['klondike',3,3,0,6,0], // Q♣ on K♥, only the king-led run fits an empty column
    ['klondike',3,6,4,0,4,cards.HOME+3], // A♦ alone to foundation or on 2♣ to 3♥
    ['spider',2,0,3,9,4,3],
    ['freecell',4,8,0,6,1,cards.CELL]
  ]){
    const key='free-vibe-clickers:game:'+id+':v1';
    const s=cards.create(id,size,seed);
    assert.ok(cards.play(s,[from,stack,1]));
    await page.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({
      preferredMode:'free',free:s,completed:0,boards:{}
    })),{key,s});
    await page.reload();
    await page.tap('#play-'+id);
    await page.tap('#resume-free');
    const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).free,key);
    const check=async (to,n)=>{
      const after=structuredClone(s);
      assert.ok(cards.play(after,[stack,to,n]));
      assert.deepEqual((await read()).history,after.history,id+' seed '+seed+' to '+to);
      assert.deepEqual(await read(),after);
      // Chrome can suppress the next synthetic tap after a fast touch fling.
      await page.click('#cards-undo');
      assert.deepEqual(await read(),s);
    };
    for(const [width,height] of [[360,720],[640,320]]){
      await page.setViewportSize({width,height});
      const canvas=page.locator('#'+id+'-board');
      await page.waitForFunction(sel=>{
        const c=document.querySelector(sel);
        return c.width===2*c.clientWidth && c.height===2*c.clientHeight;
      },'#'+id+'-board');
      const bounds=await canvas.boundingBox();
      const table=cardLayout(s,bounds.width,bounds.height);
      const point=(i,n=1)=>{
        const r=table.rect(i,s.piles[i].length-n);
        return [bounds.x+r.x+r.w/2,bounds.y+r.y+(n===1 ? r.h : r.step)/2];
      };
      await drag(point(stack),point(dest));
      await check(dest,2);
      await page.touchscreen.tap(...point(stack));
      await page.touchscreen.tap(...point(dest));
      await check(dest,2);
      await page.touchscreen.tap(...point(stack,2));
      await drag(point(stack),point(dest));
      await check(dest,2);
      if(single!=null){
        await drag(point(stack),point(single));
        await check(single,1);
      }
    }
    await page.click('#pause');
    await page.click('#leave');
  }
  assert.deepEqual(errors,[]);
});

test('FreeCell accepts single cards and runs anywhere down a legal lane and just below a cell',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,
    viewport:{width:360,height:720},deviceScaleFactor:2});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const key='free-vibe-clickers:game:freecell:v1';
  const s=cards.rules('freecell').create(4,0,1);
  // Level one has an empty column, a parked card and a two-card run here.
  for(let j=0;j<46;j++) assert.ok(cards.play(s,cards.hint(s)));
  assert.ok(cards.legal(s,[0,5,2]) && cards.legal(s,[cards.CELL,5,1]));
  await page.addInitScript(({key,s})=>localStorage.setItem(key,JSON.stringify({
    completed:0,boards:{1:s}
  })),{key,s});
  await page.goto(origin+'/index.html');
  await page.tap('#play-freecell');
  await page.tap('#start-mode');
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).boards[1],key);
  const board=page.locator('#freecell-board');
  for(const [width,height] of [[360,720],[640,320]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>{
      const c=document.querySelector('#freecell-board');
      return c.width===2*c.clientWidth && c.height===2*c.clientHeight;
    });
    const b=await board.boundingBox(), table=cardLayout(s,b.width,b.height);
    const point=(i,n=1)=>{
      const r=table.rect(i,s.piles[i].length-n);
      return [b.x+r.x+r.w/2,b.y+r.y+(n===1 ? r.h : r.step)/2];
    };
    const empty=[point(5)[0],b.y+b.height-45];
    const cell=[point(cards.CELL+1)[0],b.y+table.top+table.h+7];
    for(const [move,end] of [[[0,5,2],empty],[[cards.CELL,5,1],empty],[[0,cards.CELL+1,1],cell]]){
      await page.mouse.move(...point(move[0],move[2]));
      await page.mouse.down();
      await page.mouse.move(...end,{steps:4});
      await page.mouse.up();
      assert.deepEqual((await read()).history.at(-1),move);
      await page.click('#cards-undo');
      assert.deepEqual(await read(),s);
    }
    await page.touchscreen.tap(...point(0,2));
    await page.touchscreen.tap(...empty);
    assert.deepEqual((await read()).history.at(-1),[0,5,2]);
    await page.tap('#cards-undo');
  }
});

test('All four card games animate the deal, a move and undo, then stop on the original board',async t=>{
  const page=await browser.newPage({locale:'en-US',isMobile:true,hasTouch:true,viewport:{width:360,height:720},
    reducedMotion:'no-preference'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/index.html');
  const start=new Date('2026-04-06T13:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+2000));
  for(const id of ['freecell','spider','klondike','reef']){
    await page.tap('#play-'+id);
    await page.tap('#start-mode');
    const canvas=page.locator('#'+id+'-board');
    const sample=async ms=>{
      await page.clock.runFor(ms);
      return canvas.evaluateHandle(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data);
    };
    // Ignore small antialiasing differences when Chrome switches rasterizers.
    const difference=async (before,ms)=>{
      await page.clock.runFor(ms);
      const delta=await canvas.evaluate((el,previous)=>{
        const pixels=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
        let changed=0;
        for(let i=0;i<pixels.length;i++){
          if(Math.abs(previous[i]-pixels[i])>32) changed++;
        }
        return changed;
      },before);
      await before.dispose();
      return delta;
    };
    const changing=async action=>{
      assert.ok(await difference(await sample(80),96)>200,id+' '+action);
    };
    await changing('deal');
    const initial=await sample(1050);
    const key='free-vibe-clickers:game:'+id+':v1';
    const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).boards[1],key);
    const s=await read();
    if(id==='reef') await tapReef(page,s,'draw');
    else{
      const b=await canvas.boundingBox(), board=cardLayout(s,b.width,b.height);
      for(const i of id==='freecell' ? [6,cards.CELL] : [cards.STOCK]){
        const r=board.rect(i);
        await page.touchscreen.tap(b.x+r.x+r.w/2,b.y+r.y+r.h/2);
      }
    }
    assert.equal((await read()).moves,1);
    await changing('move');
    await page.clock.runFor(600);
    await page.tap(id==='reef' ? '#reef-undo' : '#cards-undo');
    assert.deepEqual(await read(),s);
    await changing('undo');
    assert.ok(await difference(initial,600)<200,id+' returns to its initial layout');
    await page.tap('#pause');
    await page.tap('#leave');
  }
  assert.deepEqual(errors,[]);
});

test('Klondike automatically finishes after the last flip, including a stock draw, without spending hints',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,
    viewport:{width:360,height:720},reducedMotion:'no-preference'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const key='free-vibe-clickers:game:klondike:v1';
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).free,key);
  const free=cards.create('klondike',3,42);
  // Moving the top card of column seven to its foundation reveals the last face-down card.
  for(let i=0;i<78;i++) assert.ok(cards.play(free,cards.hint(free)));
  assert.equal(cards.finishMoves(free),null);
  await page.addInitScript(({key,free})=>localStorage.setItem(key,JSON.stringify({
    completed:0,boards:{},preferredMode:'free',free
  })),{key,free});
  await page.goto(origin+'/index.html');
  await page.tap('#play-klondike');
  await page.tap('#resume-free');
  assert.deepEqual(await read(),free);
  const canvas=page.locator('#klondike-board');
  const b=await canvas.boundingBox(), table=cardLayout(free,b.width,b.height);
  for(const i of [6,cards.HOME]){
    const r=table.rect(i);
    await page.touchscreen.tap(b.x+r.x+r.w/2,b.y+r.y+r.h/2);
  }
  assert.ok(cards.play(free,[6,cards.HOME,1]));
  const finish=cards.finishMoves(free);
  assert.ok(finish?.some(([from])=>from===cards.STOCK));
  for(const move of finish) assert.ok(cards.play(free,move));
  await page.waitForSelector('#overlay.is-victory');
  assert.deepEqual(cards.progress(free),[52,52]);
  assert.deepEqual(await read(),free);
  assert.deepEqual(errors,[]);
});

test('Klondike shows three waste cards from level one, in records and by default in the builder',async t=>{
  const page=await browser.newPage({locale:'uk-UA',isMobile:true,hasTouch:true,
    viewport:{width:360,height:720},deviceScaleFactor:2,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const key='free-vibe-clickers:game:klondike:v1';
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const canvas=page.locator('#klondike-board');
  const tap=id=>page.tap('#'+id);
  const draw=async (board,expectedStock)=>{
    const before=await board();
    const {x,y,width,height}=await canvas.boundingBox();
    const {slots,w,h}=cardLayout(before,width,height);
    const stock=slots[cards.STOCK];
    await page.touchscreen.tap(x+stock.x+w/2,y+stock.y+h/2);
    const after=await board();
    assert.equal(after.piles[cards.STOCK].length,expectedStock);
    assert.equal(after.wasteCount,3);
    // Sample the uncovered strip of each physical card, including the
    // two underneath the playable card. An empty well is translucent.
    const visible=await canvas.evaluate((el,{x,y,w,h})=>{
      const ctx=el.getContext('2d');
      return [.2,.64,1.08].map(offset=>ctx.getImageData(
        (x+w*offset)*el.width/el.clientWidth,(y+h/2)*el.height/el.clientHeight,1,1).data[3]);
    },slots[cards.WASTE]);
    assert.deepEqual(visible,[255,255,255]);
  };
  await page.goto(origin+'/index.html');
  for(const mode of ['campaign','record','free']){
    await tap('play-klondike');
    await tap(mode+'-tab');
    if(mode==='free') assert.equal(await page.innerText('#size-value'),'3');
    await tap('start-mode');
    await canvas.waitFor();
    const board=async()=>{
      const save=await read();
      return mode==='campaign' ? save.boards[1] : mode==='record' ? save.recordRun.board : save.free;
    };
    await draw(board,21);
    await draw(board,18);
    await tap('pause');
    await tap('leave');
    if(mode==='record') await tap('confirm-exit');
  }
  const old=cards.create('klondike',1,4,1);
  cards.play(old,[cards.STOCK]);
  cards.play(old,[cards.WASTE,cards.HOME+3,1]);
  await page.evaluate(({key,old})=>localStorage.setItem(key,JSON.stringify({
    completed:0,boards:{1:old},preferredMode:'campaign'
  })),{key,old});
  await page.reload();
  await tap('play-klondike');
  await tap('start-mode');
  const board=async()=>(await read()).boards[1];
  assert.deepEqual((await board()).piles,old.piles);
  await draw(board,20);
  await tap('cards-undo');
  assert.deepEqual((await board()).piles,old.piles);
});

test('Klondike never plays a different card when a covered waste card is tapped',async t=>{
  const page=await browser.newPage({locale:'en-US',isMobile:true,hasTouch:true,
    viewport:{width:320,height:568},reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  await page.goto(origin+'/index.html');
  await page.tap('#play-klondike');
  await page.tap('#free-tab');
  await page.tap('#free-size');
  await page.tap('#size-grid [value="3"]');
  await page.fill('#seed-input','5');
  await page.tap('#start-mode');
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:klondike:v1')).free);
  const bounds=await page.locator('#klondike-board').boundingBox();
  const expected=cards.create('klondike',3,5);
  const table=()=>cardLayout(expected,bounds.width,bounds.height);
  const touch=r=>page.touchscreen.tap(bounds.x+r.x+r.w*.2,bounds.y+r.y+r.h*.5);
  await touch(table().rect(cards.STOCK));
  cards.play(expected,[cards.STOCK]);
  assert.deepEqual(await read(),expected);
  await touch(table().rect(cards.WASTE,0));
  await touch(table().rect(4));
  assert.deepEqual(await read(),expected);
  await touch(table().rect(cards.WASTE));
  await touch(table().rect(4));
  assert.ok(cards.play(expected,[cards.WASTE,4,1]));
  assert.deepEqual(await read(),expected);
});

test('Reef ends a stranded one-card deal on the last draw or play',async t=>{
  const draw='draw';
  for(const free of [false,true]){
    const context=await browser.newContext({locale:free?'en-US':'uk-UA',
      viewport:free?{width:568,height:320}:{width:320,height:568},isMobile:true,hasTouch:true});
    t.after(()=>context.close());
    const page=await context.newPage();
    page.setDefaultTimeout(5000);
    const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:reef:v1')));
    const board=async()=>free ? (await read()).free : (await read()).boards[1];
    await page.goto(origin+'/index.html');
    await page.tap('[data-game=reef] button');
    if(free){
      await page.tap('#free-tab');
      await page.fill('#seed-input','0');
    }
    await page.tap('#start-mode');
    const initial=await board();
    // Actual deals: campaign level 1 strands a 10 on a 2 after drawing.
    // Free seed 0 strands a 1 on a 3 after playing with an empty stock.
    const route=free ? [1,0,draw,1,0,2,0,2,'pearl',1,2,draw,draw,draw,draw,3,3]
      : [1,1,draw,1,0,2,2,3,'pearl',0,draw,0,2,draw,draw,3,draw];
    for(const action of route){
      assert.ok(await page.isHidden('#overlay'));
      await tapReef(page,await board(),action);
    }
    await page.waitForSelector('#loss-exit');
    assert.equal(await page.innerText('#overlay-title'),free?'You lost! No moves left':'Поразка! Ходів немає');
    assert.equal(await page.textContent('#goal-count'),'11 / 12');
    assert.ok(await page.isDisabled('#reef-undo'));
    assert.ok(await page.isDisabled('#hint'));
    const saved=await read();
    assert.equal(saved.completed,0);
    assert.deepEqual(saved.stars,{});
    if(free){
      assert.ok(reefModel.lost(saved.free));
      await page.tap('#loss-exit');
      await page.tap('[data-game=reef] button');
      assert.ok(await page.isHidden('#resume-free'));
    }else{
      assert.equal(saved.boards[1],undefined);
      await page.tap('#resume');
      assert.ok(await page.isHidden('#overlay'));
      assert.deepEqual(await board(),initial);
    }
  }
});

test('Reef campaign awards stars, replays the same cards and advances',async t=>{
  const context=await browser.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
  t.after(()=>context.close());
  const page=await context.newPage();
  page.setDefaultTimeout(5000);
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  await page.goto(origin+'/index.html');
  await page.tap('[data-game=reef] button');
  await page.tap('#start-mode');
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:reef:v1')));
  const initial=(await read()).boards[1];
  async function clear(){
    for(let n=1;n<=initial.size+reefModel.limit(initial);n++){
      const state=(await read()).boards[1];
      const action=reefModel.hint(state);
      await tapReef(page,state,action);
      assert.ok(reefModel.play(state,action));
      if(reefModel.progress(state)[0]<initial.size){
        assert.deepEqual((await read()).boards[1],state);
      }
      if(n===5){
        await tapReef(page,state,'pearl');
        await tapReef(page,state,1);
        assert.equal((await read()).boards[1].charge,0);
        await page.tap('#reef-undo');
        assert.deepEqual((await read()).boards[1],state);
      }
    }
    await page.waitForSelector('#replay-level');
    assert.equal((await read()).stars[1],3);
  }
  await clear();
  assert.match(await page.innerText('#win-reward'),/\+25 XP/);
  await page.tap('#replay-level');
  assert.deepEqual((await read()).boards[1],initial);
  await clear();
  assert.match(await page.innerText('#win-reward'),/\+10 XP/);
  const account=await page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:studio:v1')));
  assert.equal(account.coins,220);
  assert.equal(account.winter.flakes,3);
  await page.tap('#resume');
  assert.ok((await read()).boards[2]);
  await page.tap('#pause');
  await page.tap('#leave');
  await page.reload();
  assert.equal(await page.getAttribute('#level-meter','value'), '1');
  assert.equal(await page.getAttribute('#level-meter','max'), '5');
  await page.tap('#filter');
  await page.tap('#filters [value=wins]');
  await page.tap('#filters .primary');
  assert.equal(await page.locator('.game-card').first().getAttribute('data-game'), 'reef');
});

test('Orbit lasers fire while balls stay docked, and touch steering supports re-gripping',async t=>{
  const key='free-vibe-clickers:game:orbit:v1';
  for(const touch of [false,true]){
    const context=await browser.newContext({locale:'en-US',viewport:touch?{width:360,height:640}:{width:1100,height:800},
      isMobile:touch,hasTouch:touch});
    t.after(()=>context.close());
    const page=await context.newPage();
    page.setDefaultTimeout(5000);
    const board=orbitModel.create(8,42);
    Object.assign(board,{moves:1,hold:true,aim:.2,dx:.2,timers:{magnet:12,guns:10}});
    orbitModel.collect(board,'split');
    board.blocks=[{x:126,y:280,hp:1,color:6,kind:'prism'},{x:7,y:46,hp:1,color:5,kind:'plain'}];
    board.total=2;
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).boards[1],key);
    await page.goto(origin+'/index.html');
    await page.evaluate(({key,board})=>localStorage.setItem(key,JSON.stringify({completed:0,boards:{1:board}})),{key,board});
    await page.click('[data-game=orbit] button');
    await page.click('#start-mode');
    const canvas=page.locator('#orbit-board');
    await canvas.waitFor();
    const bounds=await canvas.boundingBox();
    assert.equal(await page.isVisible('#orbit-fire'),touch);
    assert.equal(await page.isVisible('#orbit-pad'),touch);
    await page.waitForFunction(()=>document.querySelector('#goal-progress').value===1);
    await page.click('#pause');
    const caught=await read();
    assert.equal(caught.points,300);
    assert.ok(caught.hold && caught.extras.every(b=>b.hold));
    await page.keyboard.press('Escape');
    await page.waitForSelector('#hint:enabled');
    if(touch){
      const cdp=await context.newCDPSession(page);
      const press=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      const pad=await page.locator('#orbit-pad').boundingBox();
      assert.equal(pad.height,48);
      assert.ok(caught.height>400 && caught.y===orbitModel.shipY(caught)-orbitModel.ballRadius(caught));
      assert.ok(bounds.height>=440 && bounds.y+bounds.height<=pad.y);
      const finger={x:pad.x+12,y:pad.y+20,id:1};
      await press('touchStart',finger);
      finger.x+=36;
      finger.y+=14;
      await press('touchMove',finger);
      await press('touchEnd');
      await page.click('#pause');
      await page.waitForSelector('#tools[open]');
      const moved=await read();
      assert.ok(moved.hold && moved.paddle>180 && moved.paddle<270);
      assert.equal(moved.aim,.2,'A sideways swipe must not change the launch angle');
      await page.keyboard.press('Escape');
      await page.waitForSelector('#hint:enabled');
      finger.x=bounds.x+24;
      finger.y=bounds.y+bounds.height/2;
      await press('touchStart',finger);
      finger.y+=30;
      await press('touchMove',finger);
      const button=await page.locator('#orbit-fire').boundingBox();
      const trigger={id:2,x:button.x+button.width/2,y:button.y+button.height/2};
      await press('touchStart',finger,trigger);
      await press('touchEnd');
    }else{
      await canvas.click();
      await page.keyboard.press('KeyD');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('KeyS');
      await page.keyboard.press('ArrowDown');
      await page.click('#pause');
      const held=await read();
      assert.ok(held.hold && held.extras.every(b=>b.hold));
      assert.ok(held.paddle>180 && held.aim>.2);
      await page.keyboard.press('Escape');
      await page.waitForSelector('#hint:enabled');
      await page.keyboard.press('Space');
    }
    const fired=await read();
    assert.ok(fired.paddle>180 && fired.aim>.2);
    assert.ok([fired,...fired.extras].every(b=>!b.hold && b.dy<0));
    assert.equal(fired.points,300);
    assert.equal(await page.innerText('#game-announcement'),'Lasers fire automatically');
    assert.equal(fired.moves,1);
  }
});

test('Orbit touch pad launches with one tap in landscape and the game pauses mid-volley',async t=>{
  const context=await browser.newContext({locale:'uk-UA',viewport:{width:667,height:320},
    isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>context.close());
  const page=await context.newPage();
  page.setDefaultTimeout(5000);
  const key='free-vibe-clickers:game:orbit:v1';
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).boards[1],key);
  const board=orbitModel.create(8,42);
  Object.assign(board,{moves:1,hold:true,timers:{guns:10,magnet:12}});
  orbitModel.collect(board,'split');
  await page.goto(origin+'/index.html');
  await page.evaluate(({key,board})=>localStorage.setItem(key,JSON.stringify({completed:0,boards:{1:board}})),{key,board});
  await page.tap('[data-game=orbit] button');
  await page.tap('#start-mode');
  const pad=await page.locator('#orbit-pad').boundingBox();
  const canvas=await page.locator('#orbit-board').boundingBox();
  assert.ok(pad.height>=48 && pad.x+pad.width<=canvas.x);
  await page.tap('#orbit-pad');
  const launched=await read();
  assert.ok([launched,...launched.extras].every(b=>!b.hold && b.dy<0));
  await page.tap('#pause');
  const paused=await read();
  assert.ok(paused.timers.guns<10);
  await page.waitForTimeout(500);
  assert.deepEqual(await read(),paused);
});

test('Orbit reports the score and preserves the best result on replay',async t=>{
  const context=await browser.newContext({locale:'en-US',viewport:{width:360,height:640},isMobile:true,hasTouch:true});
  t.after(()=>context.close());
  const page=await context.newPage();
  page.setDefaultTimeout(6000);
  const key='free-vibe-clickers:game:orbit:v1';
  await page.goto(origin+'/index.html');
  const launch=async()=>{
    await page.tap('[data-game=orbit] button');
    await page.tap('#start-mode');
  };
  await launch();
  await page.tap('#pause');
  await page.tap('#leave');
  await page.evaluate(key=>{
    const saved=JSON.parse(localStorage.getItem(key));
    const s=saved.boards[1];
    s.blocks=[{x:160,y:300,color:5,hp:1,kind:'plain'}];
    s.walls=[{x:160,y:255,kind:'steel'}];
    s.total=1;
    s.dx=.1;
    s.points=1200;
    localStorage.setItem(key,JSON.stringify(saved));
  },key);
  await page.reload();
  await launch();
  await page.tap('#orbit-board');
  await page.waitForSelector('#game-result');
  assert.equal(await page.innerText('#game-result'),'Score 1300 · Best 1300');
  await page.tap('#replay-level');
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  assert.equal(saved.records['level-1'],1300);
  assert.equal(saved.boards[1].points,0);
});

test('Prism Flight turns on release, pauses on rotation and retries after a crash',async t=>{
  const key='free-vibe-clickers:game:prism:v1';
  for(const locale of ['uk-UA','en-US']){
    const page=await browser.newPage({locale,viewport:{width:320,height:568},isMobile:true,
      hasTouch:true,reducedMotion:'reduce'});
    t.after(()=>page.close());
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.install({time:0});
    await page.goto(origin+'/index.html');
    await page.tap('#play-prism');
    await page.tap('#start-mode');
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).boards[1],key);
    const uk=locale==='uk-UA';
    assert.equal(await page.innerText('#title-prism'),uk?'Політ призми':'Prism Flight');
    for(const viewport of [{width:320,height:568},{width:568,height:320}]){
      await page.setViewportSize(viewport);
      await page.tap('#controls-help');
      const dialog=page.locator('#controls-dialog');
      const tabs=dialog.getByRole('tab');
      assert.equal(await tabs.count(),3);
      for(const tab of await tabs.all()){
        await tab.tap();
        const panel=dialog.getByRole('tabpanel');
        assert.equal(/[а-яіїєґ]/i.test(await panel.innerText()),uk);
        assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth));
      }
      await dialog.locator('[data-close]').tap();
    }
    await page.clock.pauseAt(60000);
    const input=await page.context().newCDPSession(page);
    const touch=(type,touchPoints=[])=>input.send('Input.dispatchTouchEvent',{type,touchPoints});
    await touch('touchStart',[{x:200,y:180}]);
    await page.clock.runFor(400);
    await touch('touchEnd');
    await page.clock.runFor(250);
    await page.tap('#pause');
    const saved=await read();
    assert.ok(saved.x>80 && saved.y<180 && !saved.up && saved.coins===1);
    await page.setViewportSize({width:320,height:568});
    await page.clock.runFor(500);
    assert.deepEqual(await read(),saved);
    await page.tap('#back');
    await page.tap('#hint');
    assert.equal((await read()).hints,1);
    await page.keyboard.down('Space');
    await page.clock.runFor(2600);
    await page.keyboard.up('Space');
    const retry=await read();
    assert.equal(retry.crashes,1);
    assert.equal(retry.x,0);
    assert.equal(retry.coins,0);
    assert.deepEqual(errors,[]);
  }
});

test('Tidebound starts once on a high-DPI desktop and accepts the first order',async t=>{
  const viewport={width:2560,height:1440};
  const page=await browser.newPage({locale:'uk-UA',viewport,deviceScaleFactor:2});
  t.after(()=>page.close());
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/index.html');
  const key='free-vibe-clickers:game:tide:v1';
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({completed:83,boards:{}})),key);
  await page.click('#play-tide');
  await page.waitForSelector('#start-mode');
  // Count the full-board blits before any order. An initial ResizeObserver
  // delivery must not allocate and rasterize a second copy of the sea.
  const result=await page.evaluate(async()=>{
    const board=document.querySelector('#tide-board');
    const c=board.getContext('2d'),original=c.drawImage,backgrounds=[];
    c.drawImage=function(image,...args){
      if(args.length===4 && args[0]===0 && args[1]===0){
        backgrounds.push(image.width*image.height);
      }
      return original.call(this,image,...args);
    };
    document.querySelector('#start-mode').click();
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
    delete c.drawImage;
    return {pixels:board.width*board.height,backgrounds};
  });
  assert.ok(result.pixels>0 && result.pixels<=2100000);
  assert.equal(result.backgrounds.length,1);
  assert.ok(result.backgrounds[0]>0 && result.backgrounds[0]<=700000);
  // A fresh level has no animation frames to restore a cleared surface.
  assert.ok(await page.locator('#tide-board').evaluate(board=>{
    const c=board.getContext('2d');
    board.dispatchEvent(new Event('contextlost'));
    c.clearRect(0,0,board.width,board.height);
    board.dispatchEvent(new Event('contextrestored'));
    return c.getImageData(5,5,1,1).data[2]>0;
  }));
  await page.click('#pause');
  await page.waitForSelector('#tools[open]');
  await page.click('#back');
  await page.waitForSelector('#tide-send:enabled');
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).boards[84],key);
  const start=await read(), {from,to}=tideModel.suggestion(start);
  const ports=tideLayout(viewport.width,viewport.height,start.islands).ports;
  for(const i of [from,to])await page.mouse.click(ports[i].x,ports[i].y);
  assert.equal((await read()).moves,1);
  assert.deepEqual(errors,[]);
});

test('Tidebound runs at half speed across a pause, rotation and touch orders',async t=>{
  const portrait={width:320,height:568},landscape={width:568,height:320};
  for(const locale of ['uk-UA','en-US']){
    const page=await browser.newPage({locale,viewport:portrait,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    t.after(()=>page.close());
    page.setDefaultTimeout(6000);
    const errors=[],uk=locale==='uk-UA';
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.install({time:0});
    await page.goto(origin+'/index.html');
    await page.tap('#play-tide');
    await page.tap('#start-mode');
    assert.equal(await page.innerText('#title-tide'),uk?'Острови припливу':'Tidebound');
    for(const viewport of [portrait,landscape]){
      await page.setViewportSize(viewport);
      await page.tap('#controls-help');
      const dialog=page.locator('#controls-dialog');
      const tabs=await dialog.getByRole('tab').all();
      assert.ok(tabs.length>=2);
      for(const tab of tabs){
        await tab.tap();
        const panel=dialog.getByRole('tabpanel');
        assert.equal(/[а-яіїєґ]/i.test(await panel.innerText()),uk);
        assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth));
      }
      await dialog.locator('[data-close]').tap();
    }

    await page.clock.pauseAt(60000);
    const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:tide:v1')).boards[1]);
    const ports=async islands=>{
      const box=await page.locator('#tide-board').boundingBox();
      return tideLayout(box.width,box.height,islands).ports.map(({x,y})=>({x:x+box.x,y:y+box.y}));
    };
    const send=page.locator('#tide-send');
    assert.match(await send.textContent(),/100%/);
    await send.tap();
    assert.match(await send.textContent(),/50%/);
    await send.tap();
    assert.match(await send.textContent(),/100%/);
    const start=await read();
    assert.equal(start.moves,0);
    const points=await ports(start.islands);
    const from=start.islands.findIndex(i=>i.owner===1);
    const distant=start.islands.findIndex(i=>i.owner===2);
    assert.ok(!tideModel.neighbors(start,from).includes(distant));
    for(const i of [from,distant])await page.touchscreen.tap(points[i].x,points[i].y);
    await page.clock.runFor(600);
    assert.equal(await page.innerText('#tide-info'),uk?'Немає прямого шляху':'No direct route');
    assert.deepEqual(await read(),start);
    // A blocked order keeps the source selected. Tap it to cancel.
    await page.touchscreen.tap(points[from].x,points[from].y);
    const distance=i=>Math.hypot(points[i].x-points[from].x,points[i].y-points[from].y);
    const [to]=tideModel.neighbors(start,from).filter(i=>!start.islands[i].owner).sort((a,b)=>distance(a)-distance(b));
    const input=await page.context().newCDPSession(page);
    // Instantaneous CDP swipes can trigger Chrome's fling suppression of
    // the next tap. Give the drag and release distinct input timestamps.
    const end=Date.now()/1000;
    const touch=(type,timestamp,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,timestamp,touchPoints});
    await touch('touchStart',end-.6,points[from]);
    await touch('touchMove',end-.3,points[to]);
    await touch('touchEnd',end);
    await page.clock.runFor(160);
    const pauseBattle=async()=>{
      await page.click('#pause');
      await page.waitForSelector('#tools[open]');
    };
    const resumeBattle=async()=>{
      await page.click('#back');
      // The dialog's asynchronous close event restarts the simulation.
      // Wait for it before advancing the mocked animation clock.
      await page.waitForSelector('#tide-send:enabled');
    };
    await pauseBattle();
    const saved=await read();
    assert.equal(saved.moves,1);
    assert.ok(Math.abs(saved.time-.08)<.01);
    const convoy=saved.fleets.find(f=>f.owner===1 && f.from===from && f.to===to);
    assert.equal(convoy.units,start.islands[from].units);
    assert.equal(convoy.age,saved.time);
    await page.setViewportSize(portrait);
    await page.clock.runFor(3000);
    assert.deepEqual(await read(),saved);
    await resumeBattle();
    await page.clock.runFor(6000);
    await pauseBattle();
    const captured=await read();
    // Six real seconds advance three game seconds, within one idle tick.
    assert.ok(Math.abs(captured.time-saved.time-3)<.11);
    assert.ok(Math.abs(start.orders[0]-captured.orders[0]-captured.time)<1e-6);
    assert.equal(captured.islands[from].units,Math.floor(captured.time*2));
    assert.equal(captured.islands[to].owner,1);
    await resumeBattle();
    await send.click();
    assert.match(await send.textContent(),/50%/);
    const p=await ports(captured.islands);
    await page.touchscreen.tap(p[to].x,p[to].y);
    await page.touchscreen.tap(p[from].x,p[from].y);
    await pauseBattle();
    const reinforced=await read();
    assert.equal(reinforced.moves,2);
    const support=reinforced.fleets.find(f=>f.owner===1 && f.from===to && f.to===from);
    assert.equal(support.units,Math.floor(captured.islands[to].units/2));
    assert.deepEqual(errors,[]);
  }
});

test('Tidebound pauses a head-on battle, then lands only the surviving fleet',async t=>{
  const viewport={width:360,height:740};
  const page=await browser.newPage({locale:'uk-UA',viewport,isMobile:true,hasTouch:true});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:0});
  await page.clock.pauseAt(1000);
  await page.goto(origin+'/index.html');
  const key='free-vibe-clickers:game:tide:v1';
  const s=campaignLevel(tideModel,1);
  // Stage the duel on a real lane, leaving just the vacated blue port
  // as an attractive target for the actual AI.
  const from=s.islands.findIndex(p=>p.owner===1), [to]=tideModel.neighbors(s,from);
  for(const p of s.islands)if(p.owner!==1)Object.assign(p,{owner:0,units:50});
  Object.assign(s.islands[to],{owner:2,units:8});
  s.moves=1;
  s.orders[0]=.1;
  await page.evaluate(({key,s})=>localStorage.setItem(key,JSON.stringify({completed:0,boards:{1:s}})),{key,s});
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.tap('#play-tide');
  await page.tap('#start-mode');
  const ports=tideLayout(viewport.width,viewport.height,s.islands).ports;
  for(const i of [from,to])await page.touchscreen.tap(ports[i].x,ports[i].y);
  await page.clock.runFor(2100);
  await page.click('#pause');
  const locked=(await read()).boards[1];
  assert.deepEqual(locked.fleets.map(f=>f.units),[22,8]);
  assert.ok(locked.fleets.every(f=>f.battleUntil>locked.time));
  await page.clock.runFor(1200);
  assert.deepEqual((await read()).boards[1],locked);
  await page.click('#back');
  await page.waitForSelector('#tide-send:enabled');
  await page.clock.runFor(1500);
  await page.click('#pause');
  const after=(await read()).boards[1];
  assert.deepEqual(after.fleets.map(f=>[f.owner,f.units,f.to]),[[1,14,to]]);
  assert.equal(after.islands[to].owner,2);
  await page.click('#back');
  await page.waitForSelector('#tide-send:enabled');
  await page.clock.runFor(5000);
  assert.equal((await read()).completed,1);
  assert.deepEqual(errors,[]);
});

test('Desktop Play opens every game when an older victory module is cached',async t=>{
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:1366,height:768}});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  // An older cached victory.js only exports bindVictory. A new game shell
  // importing bindFinale from that URL would silently fail on every card.
  await page.route(origin+'/shared/victory.js',route=>route.fulfill({
    contentType:'text/javascript',body:'export function bindVictory() {}'
  }));
  const scripts=[],errors=[];
  page.on('request',request=>{
    if(request.resourceType()==='script') scripts.push(new URL(request.url()));
  });
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/index.html');
  const cards=page.locator('#catalog .primary');
  assert.equal(await cards.count(),19);
  for(const button of await cards.all()){
    await button.click();
    await page.waitForSelector('#launch[open]');
    await page.click('#start-mode');
    await page.waitForSelector('#game canvas');
    await page.click('#pause');
    await page.click('#leave');
    await page.waitForSelector('#menu');
  }
  const revision=scripts.find(url=>url.pathname==='/app.js').searchParams.get('v');
  assert.ok(revision);
  for(const url of scripts) assert.equal(url.searchParams.get('v'),revision,url.pathname);
  assert.deepEqual(errors,[]);
});

test('A dropped catalog module retries once and never leaves an empty game screen',async t=>{
  const page=await browser.newPage({locale:'uk-UA'});
  t.after(()=>page.close());
  page.setDefaultTimeout(7000);
  const key='free-vibe-clickers:game:tide:v1';
  const progress={completed:5,boards:{}};
  await page.addInitScript(({key,progress})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(progress));
  },{key,progress});
  let attempts=0;
  await page.route(url=>url.pathname==='/games/tide/catalog.js',route=>{
    attempts++;
    return [1,3,4].includes(attempts) ? route.abort('connectionrefused') : route.continue();
  });
  await page.goto(origin+'/index.html');
  await page.waitForSelector('#play-tide');
  assert.equal(attempts,2);
  await page.reload();
  await page.waitForSelector('#launch-error[open]');
  assert.equal(attempts,4);
  await page.click('#reload-game');
  await page.click('#play-tide');
  await page.click('#start-mode');
  assert.equal(await page.innerText('#level-count'),'6 / 100');
  assert.equal(attempts,5);
});

test('A failed game download offers a working reload and keeps progress',async t=>{
  const page=await browser.newPage({locale:'en-US',viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  await page.route(url=>url.pathname==='/games/starpaws/session.js',route=>route.abort(),{times:1});
  await page.goto(origin+'/index.html');
  const key='free-vibe-clickers:game:starpaws:v1';
  const progress={completed:5,boards:{},recordBest:174};
  await page.evaluate(({key,progress})=>localStorage.setItem(key,JSON.stringify(progress)),{key,progress});
  await page.tap('#play-starpaws');
  await page.waitForSelector('#launch-error[open]');
  assert.equal(await page.innerText('#reload-game'),'Reload page');
  assert.ok(await page.isEnabled('#play-starpaws'));
  await Promise.all([page.waitForEvent('load'),page.tap('#reload-game')]);
  await page.tap('#play-starpaws');
  await page.waitForSelector('#launch[open]');
  assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key),progress);
  await page.tap('#start-mode');
  assert.equal(await page.innerText('#level-count'),'6 / 100');
});

test('WebView update isolates old modules and recovers incomplete Orbit and Reef saves',async t=>{
  const context=await browser.newContext({locale:'uk-UA',viewport:{width:384,height:824},
    deviceScaleFactor:2.8125,isMobile:true,hasTouch:true});
  t.after(()=>context.close());
  const page=await context.newPage();
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const host='https://appassets.androidplatform.net';
  const prefix='/apk-123/';
  await page.route(host+'/**',async route=>{
    const path=new URL(route.request().url()).pathname;
    if(!path.startsWith(prefix)){
      errors.push('Unversioned asset '+path);
      return route.abort();
    }
    const file=new URL(path.slice(prefix.length),assets);
    await route.fulfill({body:await readFile(file),contentType:types[extname(path)]});
  });
  await page.addInitScript(()=>{
    CanvasRenderingContext2D.prototype.roundRect=undefined;
    for(const [id,generator,size] of [['orbit',2,2],['reef',3,8]]){
      const board={generator,size,seed:13,moves:1,blocks:[{hp:1,color:0}],cards:[0,0],found:[]};
      localStorage.setItem('free-vibe-clickers:game:'+id+':v1',
        JSON.stringify({completed:1,stars:{1:3},boards:{2:board}}));
    }
  });
  await page.goto(host+prefix+'index.html?lang=uk-UA');
  for(const id of ['klondike','spider','freecell']){
    await page.tap('#play-'+id);
    await page.tap('#start-mode');
    await page.tap('#hint');
    assert.equal(await page.innerText('#rating-count'),'1 / 3');
    await page.tap('#pause');
    await page.tap('#leave');
  }
  for(const id of ['orbit','reef']){
    await page.tap('[data-game='+id+'] button');
    await page.tap('#start-mode');
    const key='free-vibe-clickers:game:'+id+':v1';
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    const canvas=page.locator('#'+id+'-board');
    await canvas.waitFor();
    assert.equal((await read()).stars[1],3);
    if(id==='orbit'){
      await canvas.tap();
      assert.ok((await read()).boards[2].dy<0);
    }else{
      const state=(await read()).boards[2];
      assert.equal(state.generator,reefModel.generator);
      await tapReef(page,state,reefModel.hint(state));
      assert.equal((await read()).boards[2].moves,1);
    }
    await page.tap('#pause');
    await page.tap('#leave');
    await page.waitForSelector('#menu');
  }
  assert.deepEqual(errors,[]);
});

async function jigsawGame(t,locale='uk-UA',viewport={width:360,height:720},mobile=true){
  const {layout}=await import('../../app/src/main/assets/games/jigsaw/art.js');
  const page=await browser.newPage({locale,viewport,
    isMobile:mobile,hasTouch:mobile,deviceScaleFactor:2,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  t.after(()=>assert.deepEqual(errors,[]));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:jigsaw:v1')));
  const ready=()=>page.waitForSelector('#jigsaw-board[aria-busy=false]');
  const launch=async(tab='#campaign-tab')=>{
    const activate=selector=>mobile ? page.tap(selector) : page.click(selector);
    await activate('#play-jigsaw');
    await activate(tab);
    await activate('#start-mode');
    await ready();
  };
  await page.goto(origin+'/index.html');
  const client=await page.context().newCDPSession(page);
  const touch=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  const camera=()=>page.locator('#jigsaw-board').evaluate(async canvas=>{
    await new Promise(requestAnimationFrame);
    const {zoom,panX,panY}=canvas.dataset;
    return {zoom:+zoom,x:+panX,y:+panY};
  });
  const board=async size=>{
    await page.waitForFunction(()=>{
      const c=document.querySelector('#jigsaw-board');
      return c.width===2*c.clientWidth && c.height===2*c.clientHeight;
    });
    const {x,y,width,height}=await page.locator('#jigsaw-board').boundingBox();
    const {slots,cells,arrows,board:origin,dim,step,side}=layout(width,height,size);
    const point=p=>({x:x+p.x,y:y+p.y});
    const tap=p=>page.touchscreen.tap(x+p.x,y+p.y);
    const center=point({x:origin.x+dim/2,y:origin.y+dim/2});
    const target=(id,view)=>view ? {
      x:view.x+(cells[id].x-origin.x)*view.zoom,
      y:view.y+(cells[id].y-origin.y)*view.zoom
    } : cells[id];
    const dragTo=async to=>{
      const from=point(slots[0]);
      await touch('touchStart',[from]);
      await touch('touchMove',[{x:(from.x+to.x)/2,y:(from.y+to.y)/2}]);
      await touch('touchMove',[to]);
      await touch('touchEnd',[]);
    };
    return {
      capacity:slots.length,dragTo,center,dim,step,side,
      swipe:()=>dragTo(point(slots[2])),
      firstSlot:point(slots[0]),cell:id=>point(cells[id]),
      nextPage:()=>tap(arrows[1]),
      select:()=>tap(slots[0]),
      drop:(id,view)=>tap(target(id,view)),
      async pinch(){
        const fingers=r=>[-1,1].map((side,id)=>({id,x:center.x+side*r*dim,y:center.y}));
        await touch('touchStart',fingers(.12));
        await touch('touchMove',fingers(.18));
        await touch('touchMove',fingers(.27));
        await touch('touchEnd',[]);
      },
      async pan(){
        await touch('touchStart',[center]);
        await touch('touchMove',[{x:center.x+16,y:center.y+14}]);
        await touch('touchMove',[{x:center.x+38,y:center.y+30}]);
        await touch('touchEnd',[]);
      },
      drag(id,view){
        // Hold the lifted piece from the tray side, easing off near that edge.
        const to=point(target(id,view)),axis=side?'x':'y';
        const space=center[axis]+dim/2-to[axis];
        to[axis]+=Math.min(step*(view?.zoom??1)*.75+18,space*.6);
        return dragTo(to);
      }
    };
  };
  return {page,read,launch,ready,board,camera};
}

test('Jigsaw draws all 42 vector scenes directly at full size and at 20×',async t=>{
  const page=await browser.newPage();
  t.after(()=>page.close());
  await page.goto(origin+'/index.html');
  const scenes=await page.evaluate(async()=>{
    const {vector}=await import('./games/jigsaw/vector.js');
    const {pictures}=await import('./games/jigsaw/art.js');
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=160;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    // Only the final on-screen cache may blit a bitmap, never the artwork.
    ctx.drawImage=()=>{throw Error('Unexpected raster source in vector artwork');};
    const results=[];
    for(let i=0;i<pictures.length;i++){
      const scene=vector(i,50);
      function crop(x,y,span){
        ctx.resetTransform();
        ctx.clearRect(0,0,160,160);
        ctx.scale(160/span,160/span);
        ctx.translate(-x,-y);
        scene.draw(ctx,x,y,span);
        const pixels=ctx.getImageData(0,0,160,160).data;
        const colors=new Set();
        for(let j=0;j<pixels.length;j+=4){
          if(pixels[j+3]===0) throw Error('Unpainted region in scene '+i);
          colors.add(pixels[j]*65536+pixels[j+1]*256+pixels[j+2]);
        }
        return colors.size;
      }
      results.push([crop(0,0,50),crop(23.75,23.75,2.5)]);
      scene.dispose();
    }
    return results;
  });
  assert.equal(scenes.length,42);
  for(const [colors,closeUp] of scenes) assert.ok(colors>100 && closeUp>0);
});

test('Jigsaw keeps painted strokes aligned between a loose piece and the 20× view in all 42 pictures',async t=>{
  const page=await browser.newPage();
  t.after(()=>page.close());
  await page.goto(origin+'/index.html');
  const errors=await page.evaluate(async()=>{
    const {painting}=await import('./games/jigsaw/painting.js');
    const {pictures}=await import('./games/jigsaw/art.js');
    const image=new Image(),canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const errors=[];
    for(const {url,columns,col,row} of pictures){
      if(image.getAttribute('src')!==url){
        image.src=url;
        await image.decode();
      }
      const w=image.naturalWidth/columns,h=image.naturalHeight/2;
      const scene=painting(image,col*w+4,row*h+4,w-8,h-8,50);
      function crop(left,top,span){
        canvas.width=canvas.height=span*100;
        ctx.setTransform(100,0,0,100,-left*100,-top*100);
        scene.draw(ctx,left,top,span);
        return ctx.getImageData((24-left)*100,(24-top)*100,100,100).data;
      }
      const board=crop(23,23,2.5);
      crop(47.5,0,2.5); // Reuse the buffers at a distant edge before cutting the piece.
      const piece=crop(23.75,23.75,1.5);
      let error=0;
      for(let i=0;i<board.length;i++){
        if(i%4===3 && (!piece[i] || !board[i])) throw Error('Unpainted region in '+url);
        error+=Math.abs(board[i]-piece[i]);
      }
      errors.push(error/board.length);
      scene.dispose();
    }
    return errors;
  });
  assert.equal(errors.length,42);
  assert.ok(Math.max(...errors)<2,'Painted details should line up within antialiasing tolerance');
});

test('Jigsaw rotates selected and mouse-dragged pieces with R only in rotation mode on desktop',async t=>{
  const {page,read,launch,board}=await jigsawGame(t,'uk-UA',{width:1280,height:800},false);
  await launch();
  const current=async()=>(await read()).boards[1];
  const start=await current();
  assert.equal(start.rotation,false);
  assert.ok(start.turns.every(turn=>turn===0));
  const difficulty=page.locator('#jigsaw-difficulty');
  assert.ok(await difficulty.isVisible());
  assert.equal(await difficulty.getAttribute('aria-pressed'),'false');
  const id=start.tray[0];
  const {firstSlot}=await board(start.size);
  await page.mouse.click(firstSlot.x,firstSlot.y);
  assert.ok(await page.isDisabled('#jigsaw-rotate'));
  await page.keyboard.press('KeyR');
  assert.deepEqual(await current(),start);
  await page.mouse.click(firstSlot.x,firstSlot.y);

  await difficulty.click();
  const mixed=await current();
  assert.equal(mixed.rotation,true);
  assert.deepEqual(mixed.tray,start.tray);
  assert.equal(await difficulty.getAttribute('aria-pressed'),'true');
  assert.ok(await page.isVisible('#jigsaw-rotate'));
  await page.keyboard.press('KeyR');
  assert.deepEqual(await current(),mixed);
  const {firstSlot:slot,cell}=await board(start.size);
  await page.mouse.click(slot.x,slot.y);
  await page.keyboard.down('KeyR');
  await page.keyboard.down('KeyR'); // Auto-repeat should still be a single turn.
  await page.keyboard.up('KeyR');
  const angle=(mixed.turns[id]+1)%4;
  assert.equal((await current()).turns[id],angle);
  await page.dispatchEvent('#jigsaw-board','keydown',{code:'KeyR',ctrlKey:true});
  await page.click('#jigsaw-preview');
  await page.keyboard.press('KeyR');
  assert.equal((await current()).turns[id],angle);
  await page.click('#jigsaw-preview');
  // Leave the final quarter turn for the drag, whatever angle was dealt.
  for(let turn=angle;turn<3;turn++) await page.keyboard.press('KeyR');
  assert.equal((await current()).turns[id],3);
  await page.mouse.move(slot.x,slot.y);
  await page.mouse.down();
  const to=cell(id);
  await page.mouse.move(to.x,to.y,{steps:3});
  await page.dispatchEvent('#jigsaw-board','keydown',{key:'к',code:'KeyR'});
  assert.equal((await current()).turns[id],0);
  assert.deepEqual((await current()).tray,start.tray);
  await page.mouse.up();
  const saved=await current();
  assert.deepEqual(saved.tray,start.tray.slice(1));
  assert.equal(saved.turns[id],0);
  assert.equal(saved.moves,1);
});

for(const viewport of [{width:360,height:720},{width:640,height:320}]){
  test('Jigsaw lifts a piece clear of the finger and reaches all four corners · '+viewport.width,async t=>{
    const {recordBoard}=await import('../../app/src/main/assets/games/jigsaw/model.js');
    const {page,read,launch,board}=await jigsawGame(t,'uk-UA',viewport);
    const run={size:7,seed:42,series:42,streak:0};
    run.board=recordBoard(run);
    const order=[24,0,6,42,48];
    run.board.tray=[...order,...run.board.tray.filter(id=>!order.includes(id))];
    await page.evaluate(recordRun=>localStorage.setItem('free-vibe-clickers:game:jigsaw:v1',
      JSON.stringify({recordRun,completed:0,boards:{}})),run);
    await launch('#record-tab');
    const {swipe,nextPage,dragTo,center,dim,step,side}=await board(run.size);
    await swipe();
    assert.deepEqual((await read()).recordRun.board,run.board);
    await nextPage(); // Swipe went back one page, so the centre piece is first again.

    // The finger is over a different cell from the one receiving the piece.
    const finger={...center};
    finger[side?'x':'y']+=step+8;
    await dragTo(finger);
    assert.deepEqual((await read()).recordRun.board.tray,run.board.tray.slice(1));
    const inset=dim/2-4;
    for(const dy of [-inset,inset]) for(const dx of [-inset,inset]){
      await dragTo({x:center.x+dx,y:center.y+dy});
    }
    const saved=(await read()).recordRun.board;
    assert.deepEqual(saved.tray,run.board.tray.slice(order.length));
    assert.equal(saved.mistakes,0);
  });
}

test('Jigsaw saves a touch drag, resumes in landscape and awards stars after tap placement',async t=>{
  const {page,read,launch,ready,board,camera}=await jigsawGame(t);
  await launch();
  const start=(await read()).boards[1];
  assert.equal(start.tray.length,9);
  await page.tap('#jigsaw-preview');
  assert.equal(await page.getAttribute('#jigsaw-preview','aria-pressed'),'true');
  assert.equal(await page.getAttribute('#jigsaw-original','aria-pressed'),'true');
  await page.tap('#jigsaw-preview');
  assert.equal(await page.getAttribute('#jigsaw-preview','aria-pressed'),'false');
  assert.deepEqual((await read()).boards[1],start);
  const portrait=await board(start.size);
  await portrait.nextPage();
  const piece=start.tray[portrait.capacity];
  await portrait.drag(piece);
  const saved=(await read()).boards[1];
  assert.deepEqual(saved.tray,start.tray.filter(id=>id!==piece));
  assert.equal(await page.innerText('#goal-count'),'1 / 9');
  await page.click('#pause');
  await page.tap('#leave');
  await page.reload();
  await launch();
  await page.setViewportSize({width:640,height:320});
  assert.deepEqual((await read()).boards[1],saved);
  const landscape=await board(saved.size);
  await page.tap('#hint');
  assert.equal((await read()).boards[1].hints,1);
  await landscape.drop(saved.tray[0]);
  assert.equal(await page.innerText('#goal-count'),'2 / 9');
  for(const id of saved.tray.slice(1)){
    await landscape.select();
    await landscape.drop(id);
  }
  const finish=page.getByRole('button',{name:'Закінчити рівень'});
  await finish.waitFor();
  assert.ok(await page.isHidden('#overlay'));
  assert.ok(await page.isHidden('#jigsaw-play'));
  const won=await read();
  assert.equal(won.stars[1],2);
  assert.equal(won.completed,1);
  assert.equal(won.boards[1],undefined);
  for(const [width,height] of [[640,320],[320,568]]){
    await page.setViewportSize({width,height});
    const button=await finish.boundingBox();
    const picture=await page.locator('#jigsaw-board').boundingBox();
    assert.ok(button.y>=picture.y+picture.height && button.y+button.height<=height);
    assert.ok(button.x>=0 && button.x+button.width<=width);
    await page.tap('#jigsaw-in');
    assert.ok((await camera()).zoom>1);
    await page.tap('#jigsaw-fit');
    assert.equal((await camera()).zoom,1);
    assert.ok(await page.isHidden('#overlay'));
  }
  await finish.tap();
  await page.waitForSelector('#victory-stars');
  assert.equal(await page.locator('#victory-stars .earned').count(),2);
  assert.deepEqual(await read(),won);
  await page.tap('#resume');
  await ready();
  assert.ok(await page.isHidden('#jigsaw-finish'));
  assert.ok(await page.isVisible('#jigsaw-preview'));
  assert.notEqual((await read()).boards[2].picture,start.picture);
  assert.equal(await page.innerText('#goal-count'),'0 / 16');
});

test('Jigsaw shows the original after a vector win and holds the next record round until Finish',async t=>{
  const {recordBoard}=await import('../../app/src/main/assets/games/jigsaw/model.js');
  const {page,read,launch,board,ready,camera}=await jigsawGame(t,'en-US');
  const run={size:3,seed:42,series:42,streak:0};
  run.board=recordBoard(run);
  Object.assign(run.board,{style:'vector',tray:[4],moves:8});
  await page.evaluate(recordRun=>localStorage.setItem('free-vibe-clickers:game:jigsaw:v1',
    JSON.stringify({recordRun,completed:0,boards:{}})),run);
  await launch('#record-tab');
  const game=await board(3);
  await game.drag(4);
  const finish=page.getByRole('button',{name:'Finish level'});
  await finish.waitFor();
  await ready();
  assert.equal((await read()).recordRun.streak,1);
  assert.ok(await page.isHidden('#overlay'));
  assert.ok(await page.locator('#record-countdown').evaluate(node=>node.hidden));
  // Compare the displayed image with the unstyled atlas, including the seams.
  const original=await page.locator('#jigsaw-board').evaluate(async (canvas,index)=>{
    const {pictures}=await import('./games/jigsaw/art.js');
    const {url,columns,col,row}=pictures[index];
    const image=new Image();
    image.src=url;
    await image.decode();
    const w=image.width/columns,h=image.height/2;
    const ref=document.createElement('canvas');
    const scale=canvas.width/canvas.clientWidth;
    const x=Number(canvas.dataset.panX)*scale,y=Number(canvas.dataset.panY)*scale;
    const size=ref.width=ref.height=canvas.width-2*x;
    const ctx=ref.getContext('2d');
    ctx.drawImage(image,col*w+4,row*h+4,w-8,h-8,0,0,size,size);
    const expected=ctx.getImageData(0,0,size,size).data;
    const actual=canvas.getContext('2d').getImageData(x,y,size,size).data;
    return expected.reduce((sum,v,i)=>sum+Math.abs(v-actual[i]),0)/expected.length<1;
  },run.board.picture);
  assert.ok(original);
  await game.pinch();
  const enlarged=await camera();
  assert.ok(enlarged.zoom>1);
  await game.pan();
  assert.ok((await camera()).x>enlarged.x);
  await finish.tap();
  await page.waitForSelector('#record-countdown');
  assert.equal((await read()).recordRun.streak,1);
});

test('Jigsaw record mode returns misplaced pieces and ends the run at the mistake limit',async t=>{
  const {page,read,launch,ready,board}=await jigsawGame(t,'en-US');
  await launch('#record-tab');
  const {size,tray,rotation,turns}=(await read()).recordRun.board;
  assert.equal(rotation,false);
  assert.ok(turns.every(turn=>turn===0));
  const game=await board(size);
  const wrongCorner=tray[0]<size*size/2 ? size*size-1 : 0;
  assert.ok(await page.isDisabled('#hint'));
  for(let i=1;i<=size;i++){
    await game.drag(wrongCorner);
    if(i<size){
      const next=(await read()).recordRun.board;
      assert.equal(next.mistakes,i);
      assert.deepEqual(next.tray,tray);
    }
  }
  await page.waitForSelector('#loss-exit');
  assert.ok(await page.isHidden('#jigsaw-finish'));
  assert.equal((await read()).recordRun,undefined);
  await page.click('#resume');
  await ready();
  assert.equal((await read()).recordRun.board.mistakes,0);
});

test('Jigsaw builder preserves a chosen picture and a zero seed through resume and restart',async t=>{
  const {page,read,ready,board}=await jigsawGame(t,'en-US',{width:320,height:568});
  // Older WebViews must still draw the frame and tray after reopening a save.
  await page.addInitScript(()=>{CanvasRenderingContext2D.prototype.roundRect=undefined;});
  await page.tap('#play-jigsaw');
  await page.tap('#free-tab');
  await page.tap('#free-size');
  await page.tap('#size-grid [value="8"]');
  await page.tap('#jigsaw-format [value="original"] + span');
  await page.tap('#jigsaw-image-13 + span');
  assert.ok(await page.isChecked('#jigsaw-image-13'));
  assert.ok(await page.locator('#free-options').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.fill('#seed-input','0');
  await page.tap('#start-mode');
  await ready();
  const initial=(await read()).free;
  assert.equal(initial.size,8);
  assert.equal(initial.picture,13);
  assert.equal(initial.rotation,false);
  assert.ok(initial.turns.every(turn=>turn===0));
  assert.equal(initial.options.style,'original');
  assert.equal(initial.seed,0);
  const game=await board(initial.size);
  await game.select();
  await game.drop(initial.tray[0]);
  const saved=(await read()).free;
  assert.deepEqual(saved.tray,initial.tray.slice(1));
  await page.tap('#pause');
  await page.tap('#leave');
  await page.reload();
  await page.tap('#play-jigsaw');
  await page.tap('#resume-free');
  await ready();
  assert.deepEqual((await read()).free,saved);
  await page.tap('#pause');
  await page.tap('#restart');
  await page.tap('#confirm-replace');
  await ready();
  assert.deepEqual((await read()).free,initial);
});

test('Jigsaw lets a phone zoom, pan and confirm reopening occupied areas of a 2500-piece picture',async t=>{
  const {pool}=await import('../../app/src/main/assets/games/jigsaw/model.js');
  const {page,read,ready,board,camera}=await jigsawGame(t);
  const free=async()=>(await read()).free;
  await page.tap('#play-jigsaw');
  await page.tap('#free-tab');
  await page.tap('#free-size');
  assert.deepEqual(await page.locator('#size-grid button').evaluateAll(nodes=>nodes.map(n=>+n.value)),
    Array.from({length:48},(_,i)=>i+3));
  await page.tap('#size-grid [value="50"]');
  assert.equal(await page.locator('#jigsaw-pictures [id^="jigsaw-image-"]').count(),42);
  await page.tap('#jigsaw-image-41 + span');
  await page.fill('#seed-input','0');
  await page.tap('#start-mode');
  await ready();
  const start=await free();
  assert.equal(start.picture,41);
  assert.equal(start.options.style,'painting');
  assert.equal(start.size,50);
  assert.equal(start.tray.length,2500);
  assert.equal(start.rotation,false);
  assert.ok(start.turns.every(turn=>turn===0));
  const difficulty=page.locator('#jigsaw-difficulty');
  assert.equal(await difficulty.getAttribute('aria-pressed'),'false');
  const rotate=async steps=>{
    for(let i=0;i<steps;i++) await page.tap('#jigsaw-rotate');
  };
  const portrait=await board(start.size);
  const fitted=await camera();
  assert.equal(fitted.zoom,1);
  await page.tap('#jigsaw-in');
  const enlarged=await camera();
  assert.ok(enlarged.zoom>1);
  await page.tap('#jigsaw-out');
  assert.ok((await camera()).zoom<enlarged.zoom);
  await portrait.pinch();
  const pinched=await camera();
  assert.ok(pinched.zoom>1.25);
  await portrait.pan();
  const panned=await camera();
  assert.equal(panned.zoom,pinched.zoom);
  assert.ok(panned.x>pinched.x && panned.y>pinched.y);
  await page.click('#jigsaw-fit');
  assert.deepEqual(await camera(),fitted);
  assert.deepEqual(await free(),start);

  const editSquare=async()=>{
    await page.tap('#jigsaw-zone');
    for(let i=0;i<4 && await page.isEnabled('#jigsaw-smaller');i++) await page.tap('#jigsaw-smaller');
    assert.ok(await page.isDisabled('#jigsaw-smaller'));
    return board(start.size);
  };
  const edit=await editSquare();
  await page.tap('#jigsaw-bigger');
  await page.tap('#jigsaw-smaller');
  await edit.drop(0);
  await page.tap('#jigsaw-apply');
  const corner=await free();
  assert.deepEqual(corner.zone,{x:0,y:0,size:2});
  assert.deepEqual(pool(corner).sort((a,b)=>a-b),[0,1,50,51]);
  const [first]=pool(corner);
  await difficulty.tap();
  const mixed=await free();
  assert.equal(mixed.rotation,true);
  assert.ok(mixed.turns.some(turn=>turn!==0));
  assert.deepEqual(mixed.zone,corner.zone);
  assert.deepEqual(mixed.tray,corner.tray);
  const focused=await camera();
  assert.ok(focused.zoom>1);
  const closeUp=await board(start.size);
  await closeUp.select();
  const steps=mixed.turns[first]===3 ? 2 : 1;
  await rotate(steps);
  const turned=await free();
  assert.equal(turned.turns[first],(mixed.turns[first]+steps)%4);
  assert.equal(turned.moves,0);
  // The correct spot with the wrong orientation neither fits nor costs a mistake.
  await closeUp.drop(first,focused);
  assert.deepEqual(await free(),turned);
  await rotate(4-turned.turns[first]);
  const aligned=await free();
  assert.equal(aligned.turns[first],0);
  assert.deepEqual(aligned.tray,start.tray);
  await closeUp.drop(first,focused);
  const partial=await free();
  assert.equal(partial.turns[first],0);
  assert.deepEqual(partial.tray,start.tray.filter(id=>id!==first));

  const preview=async (style,expected)=>{
    await ready();
    assert.deepEqual(await camera(),focused);
    assert.deepEqual(await free(),expected);
    for(const name of ['painting','vector','original','glass']){
      assert.equal(await page.getAttribute('#jigsaw-'+name,'aria-pressed'),String(name===style));
    }
    // Measure fine edges inside the same magnified crop. Antialiasing can
    // vary by a few pixels when Chrome recreates the canvas backing store.
    return page.locator('#jigsaw-board').evaluate(canvas=>{
      const {width,height}=canvas;
      const {data}=canvas.getContext('2d').getImageData(width/4,height/6,width/2,height/3);
      let contrast=0;
      for(let i=4;i<data.length-4;i+=4){
        contrast+=Math.abs(2*data[i+1]-data[i-3]-data[i+5]);
      }
      return contrast;
    });
  };
  await page.tap('#jigsaw-preview');
  const painted=await preview('painting',partial);
  await page.tap('#jigsaw-original');
  const original=await preview('original',{...partial,style:'original'});
  assert.ok(painted>original,'Painted should sharpen the fine edges in the original scene');
  await page.tap('#jigsaw-glass');
  const glass=await preview('glass',{...partial,style:'glass'});
  assert.ok(glass>original*2,'Zoomed glass should have sharper edges than the original');
  await page.tap('#jigsaw-vector');
  await preview('vector',{...partial,style:'vector'});
  await page.tap('#jigsaw-painting');
  const restored={...partial,style:'painting'};
  assert.ok(Math.abs(await preview('painting',restored)-painted)<painted*.05);
  await page.tap('#jigsaw-preview');
  assert.deepEqual(await camera(),focused);
  await page.tap('#jigsaw-fit');
  assert.equal((await camera()).zoom,1);
  assert.deepEqual((await free()).zone,corner.zone);
  await page.tap('#pause');
  await page.tap('#leave');
  await page.setViewportSize({width:640,height:320});
  await page.tap('#play-jigsaw');
  await page.tap('#resume-free');
  await ready();
  assert.deepEqual(await free(),restored);
  assert.equal(await difficulty.getAttribute('aria-pressed'),'true');
  await difficulty.tap();
  assert.equal(await difficulty.getAttribute('aria-pressed'),'false');
  assert.deepEqual(await free(),{...restored,rotation:false,turns:start.turns});
  await page.tap('#jigsaw-all');
  assert.equal((await free()).zone,null);
  if((await camera()).zoom>1) await page.tap('#jigsaw-fit');
  const landscape=await board(start.size);
  await landscape.select();
  await landscape.drop(partial.tray[0],await camera());
  assert.deepEqual((await free()).tray,partial.tray.slice(1));

  // A selected piece must stay put even if a shortcut is pressed in the dialog.
  await difficulty.tap();
  const beforeEdit=await free();
  assert.equal(beforeEdit.rotation,true);
  assert.equal(beforeEdit.turns[first],0);
  assert.equal(beforeEdit.turns[partial.tray[0]],0);
  assert.ok(beforeEdit.tray.some(id=>beforeEdit.turns[id]!==0));
  await landscape.select();
  const reposition=await editSquare();
  await reposition.drop(first);
  assert.ok(await page.isEnabled('#jigsaw-apply'));
  assert.match(await page.innerText('#jigsaw-note'),/\b1\b/);
  await page.tap('#jigsaw-apply');
  const confirm=page.locator('#jigsaw-confirm[open]');
  assert.ok(await confirm.isVisible());
  assert.match(await confirm.locator('#jigsaw-confirm-title').innerText(),/\b1\b/);
  assert.match(await confirm.innerText(),/[а-яіїєґ]/i);
  await page.keyboard.press('KeyR');
  assert.deepEqual(await free(),beforeEdit);
  await confirm.locator('[data-close][autofocus]').tap();
  assert.ok(await confirm.isHidden());
  assert.ok(await page.isVisible('#jigsaw-picker'));
  assert.deepEqual(await free(),beforeEdit);
  const interior=20*start.size+31;
  await reposition.drop(interior);
  await page.tap('#jigsaw-apply');
  const interiorBoard=await free();
  const square=pool(interiorBoard);
  assert.equal(square.length,4);
  assert.ok(square.includes(interior));
  const solveArea=async state=>{
    const region=await board(state.size);
    for(const id of pool(state)){
      if(state.turns[id]){
        await region.select();
        await rotate(4-state.turns[id]);
      }
      await region.drag(id,await camera());
    }
  };
  await solveArea(interiorBoard);
  const done=await free();
  assert.equal(done.zone,null);
  assert.equal(done.mistakes,0);
  assert.equal(done.tray.length,2494);
  assert.ok(square.every(id=>!done.tray.includes(id) && done.turns[id]===0));
  assert.equal(await page.innerText('#goal-count'),'6 / 2500');

  // Reopen the same, now full square. Only its four pieces should come back.
  const reopen=await editSquare();
  await reopen.drop(interior);
  assert.match(await page.innerText('#jigsaw-note'),/\b4\b/);
  await page.tap('#jigsaw-apply');
  assert.match(await confirm.locator('#jigsaw-confirm-title').innerText(),/\b4\b/);
  assert.deepEqual(await free(),done);
  await confirm.locator('#jigsaw-return').tap();
  assert.ok(await confirm.isHidden());
  const cleared=await free();
  assert.equal(await page.innerText('#goal-count'),'2 / 2500');
  assert.deepEqual(new Set(pool(cleared)),new Set(square));
  assert.deepEqual(cleared.tray.filter(id=>!square.includes(id)),done.tray);
  assert.equal(cleared.mistakes,done.mistakes);
  assert.equal(cleared.hints,done.hints);

  await page.reload();
  await page.tap('#play-jigsaw');
  await page.tap('#resume-free');
  await ready();
  assert.deepEqual(await free(),cleared);
  assert.equal(await difficulty.getAttribute('aria-pressed'),'true');
  await solveArea(cleared);
  assert.deepEqual(await free(),done);
  assert.equal(await page.innerText('#goal-count'),'6 / 2500');
});

test('Mosaic guides red gems to the tray, orange gems to the head and red gems back to the heart',async t=>{
  const {play,progress}=await import('../../app/src/main/assets/games/mosaic/model.js');
  const {layout}=await import('../../app/src/main/assets/games/mosaic/art.js');
  const page=await browser.newPage({locale:'uk-UA',viewport:{width:320,height:568},
    isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:mosaic:v1')));
  await page.goto(origin+'/index.html');
  await page.tap('#play-mosaic');
  await page.tap('#start-mode');
  const board=page.locator('#mosaic-board');
  await page.waitForSelector('#mosaic-board[data-guide-index]');
  const state=(await read()).boards[1];
  const [,total]=progress(state);
  assert.equal(await page.innerText('#goal-count'),'0 / '+total);
  assert.match(await page.textContent('#game-announcement'),/[а-яіїєґ]/i);
  await page.tap('#mosaic-zoom');
  await page.tap('#mosaic-fit');
  await page.waitForSelector('#mosaic-fit',{state:'hidden'});

  const {x,y,width,height}=await board.boundingBox();
  const {slots}=layout(width,height,state);
  const tray=state.target.length;
  const touch=i=>page.touchscreen.tap(x+slots[i].x,y+slots[i].y);
  async function follow(){
    const i=Number.parseInt(await board.getAttribute('data-guide-index'),10);
    assert.ok(slots[i] && slots[i].x>0 && slots[i].x<width && slots[i].y>0 && slots[i].y<height,
      'The guide must point to a visible slot');
    await touch(i);
    return i;
  }
  // Choosing a different group and a different tray slot is always allowed.
  const first=Number.parseInt(await board.getAttribute('data-guide-index'),10);
  assert.equal(state.cells[first],'R');
  assert.equal(state.target[first],'O');
  const other=state.cells.findIndex((c,i)=>c && c!==state.target[i] && c!==state.cells[first]);
  assert.ok(other>=0 && other<tray);
  await touch(other);
  await touch(tray+state.trayCols);
  const parked=(await read()).boards[1];
  assert.equal(parked.cells[tray+state.trayCols],state.cells[other]);
  assert.equal(await page.innerText('#goal-count'),'0 / '+total);
  await page.tap('#mosaic-undo');
  assert.deepEqual((await read()).boards[1],state);
  assert.equal(Number(await board.getAttribute('data-guide-index')),first);

  const expected=structuredClone(state);
  for(const [color,fromTray,toTray] of [['R',false,true],['O',false,false],['R',true,false]]){
    const from=await follow();
    assert.equal(from>=tray,fromTray);
    assert.equal(expected.cells[from],color);
    // Selecting a group alone must not paint the picture or spend a move.
    assert.deepEqual((await read()).boards[1],expected);
    const to=await follow();
    assert.equal(to>=tray,toTray);
    if(!toTray) assert.equal(expected.target[to],color);
    const move=play(expected,from,to);
    assert.ok(move.from.length>1,'Matching neighbors should move together');
    const [placed]=progress(expected);
    assert.equal(await page.innerText('#goal-count'),placed+' / '+total);
    if(placed<total) assert.deepEqual((await read()).boards[1],expected);
  }
  assert.deepEqual(progress(expected),[total,total]);
  const won=await read();
  assert.equal(won.boards[1],undefined);
  assert.equal(won.stars[1],3);
  const finish=page.getByRole('button',{name:'Закінчити рівень'});
  await finish.waitFor();
  assert.ok(await page.isHidden('.game-topbar'));
  assert.ok(await page.isHidden('#controls-help'));
  // Inspect the completed picture in either orientation without dismissing it.
  for(const [w,h] of [[320,568],[568,320]]){
    await page.setViewportSize({width:w,height:h});
    await board.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const picture=await board.boundingBox(),button=await finish.boundingBox();
    const [out,fit,zoom]=await Promise.all(['out','fit','zoom'].map(id=>page.locator('#mosaic-'+id).boundingBox()));
    assert.ok(Math.abs(picture.x+picture.width/2-w/2)<1 && picture.width>=w-2 && picture.height>h*.65);
    assert.ok(picture.y+picture.height<=out.y && out.x+out.width<=fit.x && fit.x+fit.width<=zoom.x);
    assert.ok(button.x>=0 && button.x+button.width<=w && button.y+button.height<=h);
    if(w<h){
      assert.ok(button.y>=zoom.y+zoom.height && Math.abs(button.x-out.x)<1);
      assert.ok(Math.abs(button.x+button.width-zoom.x-zoom.width)<1);
    }else{
      assert.ok(button.x>=zoom.x+zoom.width && Math.abs(button.y-zoom.y)<1);
    }
    const image=()=>board.evaluate(canvas=>canvas.toDataURL());
    await board.tap();
    const fitted=await image();
    await page.tap('#mosaic-zoom');
    const enlarged=await image();
    assert.ok(enlarged!==fitted);
    await page.tap('#mosaic-out');
    assert.ok((await image())!==enlarged);
    await page.tap('#mosaic-zoom');
    await page.tap('#mosaic-fit');
    assert.ok((await image())===fitted);
    assert.ok(await page.isHidden('#overlay'));
  }
  await finish.tap();
  await page.waitForSelector('#victory-stars:visible');
  assert.deepEqual(await read(),won);
});

test('Mosaic offers free hints, resumes after rotation and supports pinch and drag',async t=>{
  const {hint,play}=await import('../../app/src/main/assets/games/mosaic/model.js');
  const {layout}=await import('../../app/src/main/assets/games/mosaic/art.js');
  const page=await browser.newPage({locale:'en-US',viewport:{width:360,height:640},
    isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'});
  t.after(()=>page.close());
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const board=page.locator('#mosaic-board');
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('free-vibe-clickers:game:mosaic:v1')));
  async function launch(){
    await page.tap('#play-mosaic');
    await page.tap('#start-mode');
    await board.waitFor();
    return (await read()).boards[1];
  }
  async function positions(s){
    const {x,y,width,height}=await board.boundingBox();
    const {slots}=layout(width,height,s);
    return i=>({x:x+slots[i].x,y:y+slots[i].y});
  }
  await page.goto(origin+'/index.html');
  const initial=await launch(),point=await positions(initial);
  const [from,tray]=hint(initial);
  assert.ok(from<initial.target.length && tray>=initial.target.length);
  const expected=structuredClone(initial);
  play(expected,from,tray);
  assert.ok(expected.cells[tray]);
  await page.tap('#hint');
  await page.waitForSelector('#mosaic-board[data-target]');
  assert.equal(await board.getAttribute('data-target'),String(tray));
  assert.deepEqual((await read()).boards[1],initial);
  const tap=({x,y})=>page.touchscreen.tap(x,y);
  await tap(point(tray));
  await page.waitForSelector('#mosaic-undo:enabled');
  assert.deepEqual((await read()).boards[1],expected);
  await page.tap('#mosaic-undo');
  await page.waitForSelector('#mosaic-undo:disabled');
  assert.deepEqual((await read()).boards[1],initial);
  await tap(point(from));
  await tap(point(tray));
  await page.waitForSelector('#mosaic-undo:enabled');
  const saved=(await read()).boards[1];
  assert.deepEqual(saved,expected);
  assert.equal(saved.moves,1);
  await page.reload();
  let state=await launch();
  assert.deepEqual(state,saved);
  await page.setViewportSize({width:640,height:360});
  await board.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const rotated=await positions(state);
  for(let step=1;step<saved.par;step++){
    const [a,b]=hint(state);
    await tap(rotated(a));
    await tap(rotated(b));
    state=(await read()).boards[1];
    if(step+1<saved.par) assert.equal(state.moves,step+1);
  }
  assert.ok(await page.isHidden('#overlay'));
  await page.getByRole('button',{name:'Finish level'}).tap();
  await page.waitForSelector('#victory-stars:visible');
  const won=await read();
  assert.equal(won.completed,1);
  assert.equal(won.stars[1],3);
  assert.equal(won.boards[1],undefined);
  await page.tap('#resume');
  await page.waitForFunction(()=>document.querySelector('#level-count').textContent==='2 / 100');
  assert.ok(await page.isHidden('#mosaic-finish'));
  assert.ok(await page.isVisible('#mosaic-preview'));
  await page.tap('#pause');
  await page.tap('#leave');
  await page.tap('#play-mosaic');
  await page.tap('#free-tab');
  assert.doesNotMatch(await page.innerText('#mosaic-picker'),/[а-яіїєґ]/i);
  await page.locator('#mosaic-picker label').last().tap();
  await page.fill('#seed-input','61');
  await page.tap('#start-mode');
  await board.waitFor();
  const {free}=await read();
  assert.equal(free.pattern,24);
  assert.equal(free.seed,61);
  await page.tap('#mosaic-preview');
  await page.waitForSelector('#mosaic-preview[aria-pressed=true]');
  assert.match(await page.textContent('#game-announcement'),/Macaw/);
  await page.touchscreen.tap(320,155);
  await page.waitForSelector('#mosaic-preview[aria-pressed=false]');
  // Keep native gestures together. Chrome can consume the first tap
  // immediately following a fast synthetic swipe to stop its momentum.
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await touch('touchStart',{id:1,x:290,y:155},{id:2,x:350,y:155});
  await touch('touchMove',{id:1,x:230,y:155},{id:2,x:410,y:155});
  await touch('touchEnd');
  await page.click('#mosaic-fit');
  await page.waitForSelector('#mosaic-fit',{state:'hidden'});
  assert.deepEqual((await read()).free,free);
  const spot=await positions(free);
  const [source,destination]=hint(free);
  await touch('touchStart',spot(source));
  await touch('touchMove',spot(destination));
  await touch('touchEnd');
  await cdp.detach();
  await page.waitForSelector('#mosaic-undo:enabled');
  play(free,source,destination);
  assert.deepEqual((await read()).free,free);
  assert.deepEqual(errors,[]);
});
