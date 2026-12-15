import {translator} from '../../shared/locale.js';
import {campaignStars} from '../../shared/campaign-stars.js';
import {bindGameShell} from '../../shared/game-shell.js';
import {menuIcon,progressTask} from '../../shared/game-markup.js';
import {freshSeed} from '../../random.js';
import {product} from './art.js';
import {names,shopEnglish} from './locales.js';
import {campaignBoard,freeDeal,lastLevel,move,score,shelfSizes,suggestMove} from './model.js';

const t = translator(shopEnglish);
const markup = {
  title:'Солодка крамниця',
  sizeLabel:'Кількість полиць',
  resumeLabel:'Продовжити збережену гру',
  surface:`<div id="shelf-area">
    <div id="shelves"></div>
    <div id="shelf-nav" hidden>
      <button id="shelf-up" aria-label="Полиці вище">↑</button>
      <button id="shelf-down" aria-label="Полиці нижче">↓</button>
    </div>
  </div>`,
  actions:`<button id="shop-undo" type="button">${menuIcon('M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12')}Скасувати хід</button>`,
  tasks:`${progressTask('triples','Зібрати трійки','M3 6h4v12H3zM10 6h4v12h-4zM17 6h4v12h-4z')}
    <li class="level-task" id="moves-task">
      <span class="task-mark" aria-hidden="true">${menuIcon('m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z')}</span>
      <span class="task-body task-title" id="moves-title"></span>
      <span class="task-count" id="moves-count"></span>
    </li>`,
  controls:`<dl class="control-list">
    <dt>Перемістити товар</dt><dd>Перетягни товар на вільне місце іншої полиці або торкнися спочатку товару, а потім місця.</dd>
    <dt>Підказка</dt><dd>Торкнися лампочки, щоб побачити товар і місце для нього.</dd>
    <dt>Скасувати хід</dt><dd>Повертає попередню розкладку.</dd>
  </dl>
  <p class="control-note">Три однакові товари на полиці зникають. У кампанії вкладися у вказану кількість ходів, щоб отримати три зірки.</p>`
};

export function createSession(context) {
  const {settings,storage,haptics} = context;
  const campaign = storage.read() ?? {completed:0,boards:{}};
  const stars = campaignStars(campaign,score);
  const current = () => Math.min(lastLevel,campaign.completed+1);
  const save = () => storage.write(campaign);
  const free = campaign.free;
  let level, state, selected, destination, drag, audio, earned, dragged;
  const shell = bindGameShell(context,{
    markup,t,stars,currentLevel:current,
    completedLevels:()=>campaign.completed,available:n=>n<=current(),
    sizes:shelfSizes,sizeText:String,freeReadout:size=>t('Полиць: {size}',{size}),
    seedLabel:'Сід: {seed} · полиць: {size}',
    createTitle:'Створити нову розкладку',replaceTitle:'Створити нову розкладку?',
    winTitle:'Усі полиці вільні!',
    preferredMode:campaign.preferredMode==='free' ? 'free' : 'campaign',
    free:free && {size:free.size,finished:!free.slots.some(Boolean),hasMoves:free.moves>0},
    openCampaign,openFree,hasMoves:()=>state.moves>0,
    restart:()=>level ? openCampaign(level,true) : openFree(state.size,true,state.seed),
    hint(){
      const hint = suggestMove(state.slots);
      if (!hint) return;
      selected = hint.from;
      destination = hint.to;
      update();
      board.querySelector('.suggested').scrollIntoView({block:'nearest'});
    }
  });
  const {get,canInteract} = shell;
  const board = get('shelves');

  function update() {
    if (!state) return;
    const total = state.slots.length/3-1;
    const cleared = total-state.slots.filter(Boolean).length/3;
    const won = cleared===total;
    const status = destination!=null ? 'Перемісти товар на підсвічене місце.'
      : selected==null ? 'Збери три однакові товари на полиці' : 'Вибери вільне місце на іншій полиці';
    shell.render({won,earned,audio,status,seed:state.seed});
    shell.progress('triples',cleared,total);
    get('moves-title').textContent = t(level ? 'Ходи на ★★★' : 'Ходи');
    get('moves-count').textContent = level ? state.moves+' / '+state.budget : state.moves;
    get('shop-undo').disabled = !canInteract() || !state.history.length;
    board.querySelectorAll('button').forEach((button,i)=>{
      const item = state.slots[i];
      button.setAttribute('aria-label',t('Полиця')+' '+(1+Math.floor(i/3))+', '+t(names[item]));
      button.setAttribute('aria-pressed',String(i===selected));
      button.classList.toggle('destination',!item && selected!=null && Math.floor(i/3)!==Math.floor(selected/3));
      button.classList.toggle('suggested',i===destination);
      if (button.dataset.item !== String(item)) {
        button.dataset.item = item;
        button.innerHTML = item ? product(item) : '';
      }
    });
  }

  function openCampaign(n,reset=false) {
    campaign.preferredMode = 'campaign';
    level = campaign.level = n;
    campaign.boards[n] = campaignBoard(n,reset ? null : campaign.boards[n]);
    start(campaign.boards[n]);
  }

  function openFree(size,fresh,specifiedSeed) {
    campaign.preferredMode = 'free';
    level = null;
    if (fresh) {
      const seed = specifiedSeed ?? freshSeed(campaign.free?.seed);
      campaign.free = {generator:1,size,seed,slots:freeDeal(size,seed),moves:0,history:[]};
    }
    start(campaign.free);
  }

  function start(record) {
    state = record;
    selected = destination = null;
    earned = 0;
    shell.showBoard();
    board.parentElement.style.setProperty('--rows',state.slots.length/6);
    board.innerHTML = state.slots.map((_,i)=>
      (i%3===0?'<div class="shelf">':'')+'<button value="'+i+'"></button>'+(i%3===2?'</div>':'')).join('');
    board.scrollTop = 0;
    update();
    updateScroll();
    save();
  }

  function updateScroll() {
    const end = drag?.limit ?? board.scrollHeight-board.clientHeight;
    get('shelf-nav').hidden = end<=1;
    get('shelf-up').disabled = board.scrollTop<=1;
    get('shelf-down').disabled = board.scrollTop>=end-1;
  }
  const resize = new ResizeObserver(()=>{
    updateScroll();
    board.querySelector('.suggested')?.scrollIntoView({block:'nearest'});
  });
  resize.observe(board);
  board.onscroll = updateScroll;
  for (const [id,direction] of [['shelf-up',-1],['shelf-down',1]]) {
    get(id).onclick = () => {
      const row = board.children[0].offsetHeight + parseFloat(getComputedStyle(board).rowGap);
      board.scrollBy(0,direction*row*Math.max(1,Math.floor(board.clientHeight/row)-1));
      updateScroll();
    };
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
    if (!canInteract()) return;
    destination = null;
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
    if (level && !next.some(Boolean)) {
      earned = stars.finish(level,{level,moves:state.moves,budget:state.budget});
      campaign.completed = Math.max(level,campaign.completed);
      delete campaign.boards[level];
      campaign.level = current();
    }
    update();
    save();
  }

  // Follow the finger across rows when a destination starts off screen.
  function positionDrag() {
    const {icon,dx,dy,scroll,step} = drag;
    icon.style.cssText = 'position:relative;z-index:3;transform:translate('+dx+'px,'+(dy+board.scrollTop-scroll)+'px) scale(1.15)';
    if (step) {
      const previous = board.scrollTop;
      board.scrollTop = Math.min(drag.limit,previous+step);
      if (previous!==board.scrollTop) drag.frame = requestAnimationFrame(positionDrag);
    }
  }
  function cancelDrag() {
    if (drag) cancelAnimationFrame(drag.frame);
    drag?.icon?.removeAttribute('style');
    drag = null;
  }
  board.onpointerdown = e => {
    const button = e.target.closest('button');
    if (!button || !e.isPrimary || e.button || !canInteract()) return;
    dragged = false;
    button.setPointerCapture(e.pointerId);
    // The dragged icon can temporarily extend the scrollable area.
    drag = {id:e.pointerId,scroll:board.scrollTop,limit:board.scrollHeight-board.clientHeight,
      from:+button.value,x:e.clientX,y:e.clientY,icon:button.firstElementChild};
  };
  board.onpointermove = e => {
    if (drag?.id!==e.pointerId || !drag.icon) return;
    const x=e.clientX-drag.x, y=e.clientY-drag.y;
    if (Math.hypot(x,y)>8) drag.moved=true;
    if (!drag.moved) return;
    const rect = board.getBoundingClientRect();
    drag.dx = x;
    drag.dy = y;
    drag.step = e.clientY<rect.top+15 ? -4 : e.clientY>rect.bottom-15 ? 4 : 0;
    cancelAnimationFrame(drag.frame);
    positionDrag();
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
    if (!canInteract() || !state.history.length) return;
    state.slots = state.history.pop();
    state.moves--;
    selected = destination = null;
    update();
    save();
  };
  return {
    open:shell.open,back:shell.back,save,
    setPaused(value){ if(value) cancelDrag(); update(); },
    refreshLanguage(){shell.refreshLanguage();update();},
    dispose(){
      cancelDrag();
      resize.disconnect();
      shell.dispose();
      audio?.close();
    }
  };
}
