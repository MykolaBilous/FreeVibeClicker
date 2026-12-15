import {translator} from '../../shared/locale.js';
import {campaignStars} from '../../shared/campaign-stars.js';
import {bindGameShell} from '../../shared/game-shell.js';
import {shelfView} from './view.js';
import {menuIcon,recenterButton,progressTask} from '../../shared/game-markup.js';
import {freshSeed} from '../../random.js';
import {product} from './art.js';
import {names,shopEnglish} from './locales.js';
import {campaignBoard,freeDeal,lastLevel,move,score,freeSizes,squareSize,tripleCount,suggestMove} from './model.js';

const t = translator(shopEnglish);
const markup = {
  title:'Солодка крамниця',
  sizeLabel:'Кількість полиць',
  resumeLabel:'Продовжити збережену гру',
  surface:'<div id="shelf-area"><div id="shelves"></div></div>',
  actions:`<button id="shop-undo" type="button" aria-label="Скасувати хід">${menuIcon('M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12')}</button>${recenterButton}`,
  tasks:`${progressTask('triples','Зібрати трійки','M3 6h4v12H3zM10 6h4v12h-4zM17 6h4v12h-4z')}
    <li class="level-task" id="moves-task">
      <span class="task-mark" aria-hidden="true">${menuIcon('m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z')}</span>
      <span class="task-body task-title" id="moves-title"></span>
      <span class="task-count" id="moves-count"></span>
    </li>`,
  controls:`<dl class="control-list">
    <dt>Перемістити товар</dt><dd>Перетягни товар на вільне місце іншої полиці або торкнися спочатку товару, а потім місця.</dd>
    <dt>Переміщення</dt><dd>Веди два пальці разом або потягни за порожнє місце.</dd>
    <dt>Масштаб</dt><dd>Зведи або розведи два пальці. На ПК прокрути коліщатко.</dd>
    <dt>Відцентрувати</dt><dd>Повертає початковий масштаб і положення полиць.</dd>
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
  let level, state, selected, destination, audio, earned;
  const shell = bindGameShell(context,{
    markup,t,stars,currentLevel:current,
    completedLevels:()=>campaign.completed,available:n=>n<=current(),
    sizes:freeSizes,sizeText:size=>size===squareSize ? '50×50' : String(size),
    freeReadout:size=>size===squareSize ? t('Сітка 50×50') : t('Полиць: {size}',{size}),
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
      view.reveal(destination);
    }
  });
  const {get,canInteract} = shell;
  const board = get('shelves');

  const view = shelfView(get('shelf-area'),board,{
    canInteract,paint,pick,
    drop(from,to){
      if (state.slots[to] || Math.floor(from/3)===Math.floor(to/3)) return;
      selected=from;
      pick(to);
    }
  });
  get('recenter').onclick=()=>{ if (canInteract()) view.reset(); };
  function paint(button,i) {
    const item = state.slots[i];
    button.setAttribute('aria-label',t('Полиця')+' '+(1+Math.floor(i/3))+', '+t(names[item]));
    button.setAttribute('aria-pressed',String(i===selected));
    button.classList.toggle('destination',!item && selected!=null && Math.floor(i/3)!==Math.floor(selected/3));
    button.classList.toggle('suggested',i===destination);
    if (button.dataset.item !== String(item)) {
      button.dataset.item = item;
      button.innerHTML = item ? product(item) : '';
    }
  }

  function update() {
    if (!state) return;
    const total = tripleCount(state.slots.length/3);
    const cleared = total-state.slots.filter(Boolean).length/3;
    const won = cleared===total;
    const status = destination!=null ? 'Перемісти товар на підсвічене місце.'
      : selected==null ? 'Збери три однакові товари на полиці' : 'Вибери вільне місце на іншій полиці';
    shell.render({won,earned,audio,status,seed:state.seed});
    shell.progress('triples',cleared,total);
    get('moves-title').textContent = t(level ? 'Ходи на ★★★' : 'Ходи');
    get('moves-count').textContent = level ? state.moves+' / '+state.budget : state.moves;
    get('shop-undo').disabled = !canInteract() || !state.history.length;
    get('recenter').disabled = !canInteract();
    board.querySelectorAll('button').forEach(button=>paint(button,+button.value));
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
    view.reset(state.slots.length/3);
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
    if (!canInteract()) return;
    destination = null;
    if (state.slots[i]) {
      selected = selected === i ? null : i;
      update();
      return;
    }
    const next = move(state.slots,selected,i);
    if (!next) return;
    state.history.push({from:selected,to:i,item:state.slots[selected],matched:!next[i]});
    if (state.history.length>50) state.history.shift();
    state.slots = next;
    state.moves++;
    selected = null;
    try { feedback(!next[i]); } catch { /* Sound may be unavailable in WebView. */ }
    if (!next[i] && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      view.flash(Math.floor(i/3));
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

  get('shop-undo').onclick = () => {
    if (!canInteract() || !state.history.length) return;
    const previous = state.history.pop();
    if (Array.isArray(previous)) state.slots=previous; // Earlier saves stored whole boards.
    else {
      const {from,to,item,matched}=previous;
      const start=to-to%3;
      if (matched) state.slots.fill(item,start,start+3);
      state.slots[from]=item;
      state.slots[to]=0;
      view.reveal(from);
    }
    state.moves--;
    selected = destination = null;
    update();
    save();
  };
  return {
    open:shell.open,back:shell.back,save,
    setPaused(value){ if(value) view.cancel(); update(); },
    refreshLanguage(){shell.refreshLanguage();update();},
    dispose(){
      view.dispose();
      shell.dispose();
      audio?.close();
    }
  };
}
