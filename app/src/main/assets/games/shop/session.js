import {translator} from '../../shared/locale.js';
import {showDialog} from '../../shared/dialogs.js';
import {showLevelMap} from '../../shared/level-map.js';
import {campaignStars} from '../../shared/campaign-stars.js';
import {bindVictory} from '../../shared/victory.js';
import {product} from './art.js';
import {names,shopEnglish} from './locales.js';
import {deal,lastLevel,move,score,target} from './model.js';

const t = translator(shopEnglish);
const scenes = [
  {art:'market', x:[200,245,238,180,144,165,221,247,212,171]},
  {art:'hill', x:[200,252,287,244,190,213,269,303,270,211]},
  {art:'santa', x:[200,235,217,160,167,221,237,192,166,199]}
];
const close = '<button data-close class="close-button" aria-label="Закрити"></button>';
const markup = `
<section id="game" class="shop" hidden>
  <div class="shop-bar">
    <button id="shop-pause" class="icon-button" aria-label="Меню гри"><span class="pause-icon"></span></button>
    <b id="shop-level"></b><span id="shop-count"></span>
    <button id="shop-undo" aria-label="Скасувати хід">↶</button>
  </div>
  <div id="shelves"></div>
  <div class="shop-bar">
    <div><strong id="shop-moves"></strong><div id="shop-tip"></div></div>
    <button id="shop-help" aria-label="Керування">?</button>
  </div>
  <div id="overlay" hidden>
    <strong>Усі полиці вільні!</strong><div id="victory-stars"></div>
    <span id="shop-result"></span>
    <button class="primary" id="shop-next">Наступний рівень</button>
    <button id="shop-retry">Почати заново</button>
    <button id="shop-home">До списку ігор</button>
  </div>
</section>
<dialog id="shop-menu" aria-labelledby="shop-title"><div class="sheet">
  <div class="sheet-heading"><h2 id="shop-title">Солодка крамниця</h2>${close}</div>
  <div class="sheet-body shop-actions">
    <div id="shop-summary"></div>
    <button id="shop-play" class="primary"></button>
    <button id="shop-map">Обрати рівень</button>
    <button id="shop-reset">Почати заново</button>
    <button id="shop-instructions">Керування</button>
    <button id="shop-settings">Налаштування</button>
    <button id="shop-exit">До списку ігор</button>
  </div>
</div></dialog>
<dialog id="shop-controls" aria-label="Керування"><div class="sheet">
  <div class="sheet-heading"><h2>Керування</h2>${close}</div>
  <div class="sheet-body">Перетягни товар на вільне місце іншої полиці або торкнись спочатку товару, а потім місця.<p>Три однакові товари зникають. Звільни всі полиці за вказану кількість ходів, щоб отримати три зірки.</p></div>
</div></dialog>
<dialog id="level-map" class="winter" aria-labelledby="map-title">
  <div class="map-header">${close}<h2 id="map-title">Солодка крамниця</h2>
    <button id="locate-level" aria-label="Поточний рівень"></button></div>
  <div class="map-scroll"><div class="level-trail"></div></div>
</dialog>
<dialog id="locked-level"><div class="sheet-heading"><b>Спочатку пройди попередній рівень.</b>${close}</div></dialog>`;

export function createSession({root,settings,storage,haptics,pause,exit,openSettings,localize}) {
  root.innerHTML = markup;
  const refresh = localize(root);
  const get = id => root.querySelector('#'+id);
  const menu = get('shop-menu'), game = get('game'), board = get('shelves');
  const overlay = get('overlay'), rating = get('victory-stars');
  const victory = bindVictory(overlay,rating,t);
  const campaign = storage.read() ?? {completed:0,boards:{}};
  const stars = campaignStars(campaign,score);
  const current = () => Math.min(lastLevel,campaign.completed+1);
  let level = campaign.level || current(), state, selected, drag, audio, earned, dragged;
  const save = () => storage.write(campaign);

  function update() {
    const title = t('Рівень')+' '+level;
    get('shop-summary').textContent = title+' / '+lastLevel;
    get('shop-play').textContent = t(campaign.boards[level]?.moves || !game.hidden ? 'Продовжити':'Грати');
    get('shop-reset').hidden = game.hidden;
    get('shop-exit').hidden = game.hidden;
    const help = settings.controls === 'screen' || (settings.controls !== 'menu' && level<=3);
    get('shop-help').hidden = !help;
    get('shop-instructions').hidden = help && !game.hidden;
    if (!state) return;
    get('shop-level').textContent = title;
    const total = state.slots.length/3-1;
    get('shop-count').textContent = t('Трійки')+' '+(total-state.slots.filter(Boolean).length/3)+'/'+total;
    get('shop-moves').textContent = t('Ходи')+' '+state.moves+'   ·   ★★★ ≤ '+target(level);
    get('shop-undo').disabled = !state.history.length;
    get('shop-tip').textContent = t(selected == null ? 'Збери три однакові товари на полиці':'Вибери вільне місце на іншій полиці');
    if (earned) {
      get('shop-result').textContent = title+' · '+t('Ходи')+' '+state.moves;
      victory.show(earned,settings.sound ? audio : null);
    }
    board.querySelectorAll('button').forEach((button,i)=>{
      const item = state.slots[i];
      button.setAttribute('aria-label',t('Полиця')+' '+(1+Math.floor(i/3))+', '+t(names[item]));
      button.setAttribute('aria-pressed',String(i===selected));
      button.classList.toggle('destination',!item && selected!=null && Math.floor(i/3)!==Math.floor(selected/3));
      if (button.dataset.item !== String(item)) {
        button.dataset.item = item;
        button.innerHTML = item ? product(item) : '';
      }
    });
  }

  function start(n, reset=false) {
    level = campaign.level = n;
    if (reset || !campaign.boards[n]) campaign.boards[n] = {slots:deal(n),moves:0,history:[]};
    state = campaign.boards[n];
    selected = earned = null;
    victory.reset();
    overlay.hidden = true;
    game.hidden = false;
    menu.close();
    board.style.setProperty('--rows',state.slots.length/6);
    board.innerHTML = state.slots.map((_,i)=>
      (i%3===0?'<div class="shelf">':'')+'<button value="'+i+'"></button>'+(i%3===2?'</div>':'')).join('');
    update();
    save();
  }

  function feedback(match) {
    if (settings.vibration) haptics.pulse(match ? 32 : 10);
    if (!settings.sound || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const tone = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
    tone.frequency.value = match ? 784 : 390;
    gain.gain.setValueAtTime(.055,now);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.18);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(now+.2);
  }

  function pick(i) {
    if (pause.paused || earned) return;
    if (state.slots[i]) {
      selected = selected === i ? null : i;
      update();
      return;
    }
    const next = move(state.slots,selected,i);
    if (!next) return;
    state.history.push(state.slots);
    if (state.history.length>50) state.history.shift();
    state.slots = next;
    state.moves++;
    selected = null;
    try { feedback(!next[i]); } catch { /* Sound may be unavailable in WebView. */ }
    if (!next[i] && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      board.children[Math.floor(i/3)].animate([{background:'#ffdc71',transform:'scale(1.06)'},{}],320);
    }
    if (!next.some(Boolean)) {
      earned = stars.finish(level,{level,moves:state.moves});
      campaign.completed = Math.max(level,campaign.completed);
      delete campaign.boards[level];
      campaign.level = current();
      get('shop-next').hidden = level===lastLevel;
      overlay.hidden = false;
      get(level===lastLevel ? 'shop-home' : 'shop-next').focus();
    }
    update();
    save();
  }

  function cancelDrag() {
    drag?.icon?.removeAttribute('style');
    drag = null;
  }
  board.onpointerdown = e => {
    const button = e.target.closest('button');
    if (!button || !e.isPrimary || e.button || pause.paused || earned) return;
    dragged = false;
    button.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId,from:+button.value,x:e.clientX,y:e.clientY,icon:button.firstElementChild};
  };
  board.onpointermove = e => {
    if (drag?.id!==e.pointerId || !drag.icon) return;
    const x=e.clientX-drag.x, y=e.clientY-drag.y;
    if (Math.hypot(x,y)>8) drag.moved=true;
    if (drag.moved) drag.icon.style.cssText = 'position:relative;z-index:3;transform:translate('+x+'px,'+y+'px) scale(1.15)';
  };
  board.onpointerup = e => {
    if (drag?.id!==e.pointerId) return;
    const {from,moved} = drag;
    cancelDrag();
    if (!moved) return;
    dragged = true;
    const dest = document.elementFromPoint(e.clientX,e.clientY)?.closest('.shelf button');
    if (dest && !state.slots[+dest.value]) {
      selected = from;
      pick(+dest.value);
      update();
    }
  };
  board.onpointercancel = cancelDrag;
  board.onclick = e => {
    const button = e.target.closest('button');
    if (button && (!dragged || e.detail===0)) pick(+button.value);
  };
  get('shop-undo').onclick = () => {
    if (pause.paused || earned || !state.history.length) return;
    state.slots = state.history.pop();
    state.moves--;
    selected = null;
    update();
    save();
  };
  function openMenu() {
    pause.set('menu',true);
    update();
    showDialog(menu);
  }
  menu.onclose = () => {
    pause.set('menu',menu.open);
    if (!menu.open && game.hidden) exit();
  };
  get('shop-play').onclick = () => game.hidden ? start(level) : menu.close();
  get('shop-pause').onclick = openMenu;
  get('shop-home').onclick = get('shop-exit').onclick = exit;
  get('shop-settings').onclick = openSettings;
  get('shop-help').onclick = get('shop-instructions').onclick = () => {
    pause.set('controls',true);
    showDialog(get('shop-controls'));
  };
  get('shop-controls').onclose = () => pause.set('controls',false);
  get('shop-reset').onclick = get('shop-retry').onclick = () => start(level,true);
  get('shop-next').onclick = () => start(level+1);
  get('shop-map').onclick = () => showLevelMap(get('level-map'),{
    scenes,best:stars.best,completed:campaign.completed,current:current(),
    available:n=>n<=current(),play:n=>start(n),explainLock:()=>showDialog(get('locked-level')),t
  });
  return {
    open:openMenu, save,
    setPaused(value){ if(value) cancelDrag(); else update(); },
    refreshLanguage(){refresh();update();},
    back(){ if (earned) exit(); else openMenu(); return true; },
    dispose(){
      menu.onclose = get('shop-controls').onclose = null;
      pause.set('controls',false);
      victory.reset();
      audio?.close();
    }
  };
}
