import {createCountdown} from '../../shared/countdown.js';
import {translator} from '../../shared/locale.js';
import {campaignStars} from '../../shared/campaign-stars.js';
import {bindGameShell} from '../../shared/game-shell.js';
import {shelfView} from './view.js';
import {currentStage} from '../../shared/campaign.js';
import {menuIcon,progressTask} from '../../shared/game-markup.js';
import {freshSeed} from '../../random.js';
import {product} from './art.js';
import {names,shopEnglish} from './locales.js';
import {hasLegalMove,modes,rulesFor,locked,campaignBoard,freeBoard,play,reverse,remaining,score,shopSizes,hintFor} from './model.js';

const t = translator(shopEnglish);
const modeLabels={layers:'Шари',fall:'Падіння',belt:'Рухомі'};
const modeIcons={
  layers:'M4 6l8-4 8 4-8 4zM4 11l8 4 8-4M4 16l8 4 8-4',
  fall:'M4 3h16M4 21h16M12 6v11m-5-5 5 5 5-5',
  belt:'M4 7h16l-4-4M20 17H4l4 4'
};
const detail=record=>{
  const {mode,locks,single}=rulesFor(record);
  return [t(modeLabels[mode]),locks && t('Замки'),single && t('Одиночна полиця')].filter(Boolean).join(' · ');
};
const markup = {
  title:'Солодка крамниця',
  sizeLabel:'Усього полиць',
  levelDetail:'<div id="shop-clock" hidden role="timer" aria-label="Час до завершення"><span aria-hidden="true">◷</span> <b></b><em hidden></em></div>',
  resumeLabel:'Продовжити збережену гру',
  freeFields:`<fieldset id="shop-modes">
    <legend>Режим полиць</legend>
    <div>${modes.map(mode=>`<label>
      <input type="radio" class="sr-only" name="shop-mode" value="${mode}">
      <span>${menuIcon(modeIcons[mode])}<span>${modeLabels[mode]}</span></span>
    </label>`).join('')}</div>
  </fieldset>
  <div id="shop-extras">
    <label><input type="checkbox" id="shop-locks"><span>Замки</span></label>
    <label><input type="checkbox" id="shop-single"><span>Одиночна полиця</span></label>
  </div>
  <p id="fall-note" hidden>Полиці падають без замків і прихованих товарів.</p>`,
  surface:'<div id="shelf-area"><div id="shelves"></div></div><div id="shop-streak" hidden><i></i><strong></strong></div>',
  actions:`<button id="shop-undo" type="button" aria-label="Скасувати хід">${menuIcon('M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12')}</button>`,
  tasks:`${progressTask('triples','Зібрати трійки','M3 6h4v12H3zM10 6h4v12h-4zM17 6h4v12h-4z')}
    <li class="level-task" id="moves-task">
      <span class="task-mark" aria-hidden="true">${menuIcon('m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z')}</span>
      <span class="task-body task-title" id="moves-title"></span>
      <span class="task-count" id="moves-count"></span>
    </li>`,
  controls:`<dl class="control-list">
    <dt>Перемістити товар</dt><dd>Перетягни товар на будь-яке вільне місце, навіть на тій самій полиці. Або торкнися товару, потім місця.</dd>
    <dt>Падіння</dt><dd>Трійка прибирає полицю. Верхні полиці опускаються. Число над стовпчиком показує, скільки ще приховано.</dd>
    <dt>Рухомі полиці</dt><dd>Ряди рухаються по колу. Вибери товар і дочекайся потрібної полиці. Підказка тимчасово зупиняє рух.</dd>
    <dt>Новий ряд</dt><dd>Звільни всю полицю, щоб дістатися до товарів позаду. Залиш місце для ходу, коли задній ряд вийде вперед.</dd>
    <dt>Замки</dt><dd>Кожна трійка зменшує число на золотому замку. Коли полиця відкриється, черга перейде до наступної.</dd>
    <dt>Одиночна полиця</dt><dd>Забери товар, щоб з’явився наступний. Число показує залишок разом із видимим товаром. Покласти сюди товар не можна.</dd>
    <dt>Таймер кампанії</dt><dd>Очисти полиці, поки є час. Меню та перехід у фон зупиняють таймер.</dd>
    <dt>Комбо</dt><dd>Вікно комбо скорочується від 5 до 1 секунди. Кожна п’ята трійка поспіль додає 5 секунд до таймера кампанії.</dd>
    <dt>Підказка</dt><dd>Торкнися лампочки, щоб побачити товар і місце для нього.</dd>
    <dt>Скасувати хід</dt><dd>Повертає попередню розкладку.</dd>
  </dl>
  <p class="control-note">Три однакові товари на полиці зникають. У кампанії вкладися у вказану кількість ходів, щоб отримати три зірки.</p>`
};

export function createSession(context) {
  const {settings,storage,haptics} = context;
  const campaign = storage.read() ?? {completed:0,boards:{}};
  const stars = campaignStars(campaign,score);
  const current = () => currentStage(campaign.completed);
  function save() {
    if(level && state) state.timeLeft=clock.remaining();
    storage.write(campaign);
  }
  const free = campaign.free;
  let level, state, selected, destination, audio, earned;
  const shell = bindGameShell(context,{
    markup,t,stars,
    completedLevels:()=>campaign.completed,
    range:shopSizes,sizeText:String,
    freeReadout:size=>t('Полиць: {size}',{size}),
    seedLabel:'Сід: {seed} · полиць: {size}',
    createTitle:'Створити нову розкладку',replaceTitle:'Створити нову розкладку?',
    winTitle:'Усі полиці вільні!',
    preferredMode:campaign.preferredMode==='free' ? 'free' : 'campaign',
    free:free && {size:free.size,detail:detail(free),finished:!free.slots.some(Boolean),hasMoves:free.moves>0},
    openCampaign,openFree,hasMoves:()=>state.moves>0,
    restart:()=>level ? openCampaign(level,true) : openFree(state.size,true,state.seed,state.generator>=4 ? state.generator : undefined),
    hint(){
      const hint = hintFor(state);
      if (!hint) return;
      selected = hint.from;
      destination = hint.to;
      update();
    }
  });
  const {get,canInteract} = shell;
  const board = get('shelves');
  const picker=get('shop-modes');
  const initial=rulesFor(free);
  picker.querySelector('[value="'+initial.mode+'"]').checked=true;
  get('shop-locks').checked=initial.locks;
  get('shop-single').checked=initial.single;
  const options=()=>({
    mode:picker.querySelector(':checked').value,
    locks:get('shop-locks').checked,
    single:get('shop-single').checked
  });
  function showExtras(){
    const falling=options().mode==='fall';
    get('shop-extras').hidden=falling;
    get('fall-note').hidden=!falling;
  }
  picker.onchange=showExtras;
  showExtras();

  const clockFace=get('shop-clock');
  const digits=clockFace.querySelector('b');
  const bonus=clockFace.querySelector('em');
  let bonusAnimation;
  function displayTime(ms) {
    const seconds=Math.ceil(ms/1000);
    digits.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    clockFace.classList.toggle('urgent',seconds<=10);
  }
  const clock=createCountdown(ms=>{
    const previous=state.timeLeft;
    state.timeLeft=ms;
    displayTime(ms);
    if(ms===0) { clearStreak(); update(); save(); }
    else if(Math.floor(previous/5000)!==Math.floor(ms/5000)) save();
  });
  function awardTime(action) {
    action.timeBonus=5000;
    clock.adjust(action.timeBonus);
    bonus.textContent=t('+5 с');
    bonus.hidden=false;
    bonusAnimation?.cancel();
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    bonusAnimation=bonus.animate(reduced ? [{opacity:1},{opacity:1}] : [
      {opacity:0,transform:'translateY(8px)'},{opacity:1,offset:.2},
      {opacity:1,offset:.75},{opacity:0,transform:'translateY(-5px)'}
    ],1100);
    bonusAnimation.onfinish=()=>{bonus.hidden=true;};
  }
  const streak=get('shop-streak');
  let meter,victoryTimer,combo=0;
  function clearStreak() {
    if(meter) { meter.onfinish=null; meter.cancel(); }
    combo=0;
    streak.hidden=true;
  }
  function extendStreak(action) {
    if(meter?.playState==='finished') clearStreak();
    if(meter) { meter.onfinish=null; meter.cancel(); }
    streak.hidden=false;
    streak.querySelector('strong').textContent=t('Комбо ×{count}',{count:++combo});
    const windowMs=Math.max(1000,5000-400*(combo-1));
    meter=streak.querySelector('i').animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],windowMs);
    if(level && combo%5===0) awardTime(action);
    meter.onfinish=clearStreak;
  }

  const view = shelfView(get('shelf-area'),board,{
    canInteract,paint,pick,
    drop(from,to){
      if (state.slots[to]!==0) return;
      selected=from;
      pick(to);
    }
  });
  function paintLock(shelf,lock) {
    let badge=shelf.querySelector('.shelf-lock');
    shelf.classList.toggle('locked-shelf',!!lock);
    if(!lock) {
      badge?.remove();
      return;
    }
    if(!badge) {
      badge=document.createElement('span');
      badge.className='shelf-lock';
      badge.innerHTML='<i class="lock-icon"></i><strong></strong>';
      badge.setAttribute('role','img');
      shelf.append(badge);
    }
    badge.classList.toggle('active',state.locks.find(entry=>entry.left)===lock);
    const count=badge.querySelector('strong');
    if(count.textContent!==String(lock.left)) {
      if(count.textContent && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        count.animate([{transform:'scale(1.6)'},{transform:'none'}],240);
      count.textContent=lock.left;
    }
    badge.setAttribute('aria-label',t('Замок {order}, залишилось трійок: {left}',{order:state.locks.indexOf(lock)+1,left:lock.left}));
  }

  function paint(button,i) {
    const item = state.slots[i] ?? 0;
    const id=Math.floor(i/3);
    const single=id===state.single;
    const queue=state.queues?.[id];
    const behind=single ? 0 : queue?.[0]?.[i%3] || 0;
    const lock=locked(state,id);
    const shelf=button.parentElement;
    if(single) {
      const count=queue.length+Number(!!item);
      button.dataset.count=count;
      button.setAttribute('aria-label',[t('Одиночна полиця'),t(names[item]),t('Товарів: {count}',{count})].join(', '));
    } else {
      button.setAttribute('aria-label',t('Полиця')+' '+(1+id)+', '+t(names[item]));
      if(i%3===0) {
        if(queue?.length) shelf.dataset.rows=queue.length+1;
        else delete shelf.dataset.rows;
        if(state.locks) paintLock(shelf,lock);
      }
    }
    button.disabled=!!lock || (single && !item);
    button.setAttribute('aria-pressed',String(i===selected));
    button.classList.toggle('suggested',i===destination);
    if (button.dataset.item !== String(item) || button.dataset.behind!==String(behind)) {
      button.dataset.behind=behind;
      button.dataset.item = item;
      button.innerHTML = (behind ? '<span class="stock">'+product(behind)+'</span>' : '') + (item ? product(item) : '');
    }
  }

  function update() {
    if (!state) return;
    const total = state.total ?? state.slots.length/3-1;
    const cleared = total-remaining(state);
    const won = cleared===total && !victoryTimer;
    const prompt=state.stacks ? 'Збери трійку, щоб прибрати полицю' : state.belts ? 'Рухомі полиці повертаються по колу' : 'Збери три однакові товари на полиці';
    const expired=level && clock.remaining()===0;
    const loss=cleared<total && (expired ? 'Час вичерпано' : !hasLegalMove(state) && 'Ходів більше немає');
    const status = loss ? loss : destination!=null ? 'Перемісти товар на підсвічене місце.'
      : selected==null ? prompt : state.belts ? t('Вибрано товар «{item}»',{item:t(names[state.slots[selected]])}) : 'Вибери будь-яке вільне місце';
    shell.render({won,loss,finishing:!!victoryTimer,earned,audio,status,seed:state.seed,freeDetail:level ? null : detail(state)});
    if(loss && combo) clearStreak();
    if(level) {
      displayTime(clock.remaining());
      if(canInteract()) clock.resume(); else clock.pause();
    }
    shell.progress('triples',cleared,total);
    get('moves-title').textContent = t(level ? 'Ходи на ★★★' : 'Ходи');
    get('moves-count').textContent = level ? state.moves+' / '+state.budget : state.moves;
    get('shop-undo').disabled = !canInteract() || !state.history.length;
    view.run(destination==null ? null : {from:selected,to:destination});
    paintBoard();
  }

  function paintBoard() {
    board.querySelectorAll('button').forEach(button=>paint(button,+button.value));
  }

  function openCampaign(n,reset=false) {
    campaign.preferredMode = 'campaign';
    level = campaign.level = n;
    campaign.boards[n] = campaignBoard(n,reset ? null : campaign.boards[n]);
    start(campaign.boards[n]);
  }

  function openFree(size,fresh,specifiedSeed,generator) {
    campaign.preferredMode = 'free';
    level = null;
    if (fresh) {
      const seed = specifiedSeed ?? freshSeed(campaign.free?.seed);
      campaign.free = freeBoard(size,seed,state ? rulesFor(state) : options(),generator);
    }
    start(campaign.free);
  }

  function start(record) {
    clearStreak();
    state = record;
    bonusAnimation?.cancel();
    bonus.hidden=true;
    clockFace.hidden=!level;
    // Allow time for scanning the shelves and waiting for the next belt.
    const seconds=level ? Math.max(60,20+state.budget*(state.belts ? 5 : 3)) : 0;
    clock.reset(state.timeLeft ?? seconds*1000);
    // Preserve playable large legacy saves on two belts at the new fixed scale.
    if(!state.stacks && state.slots.length>36 && (state.generator ?? 0)<4) state.belts ??= 2;
    selected = destination = null;
    earned = 0;
    shell.showBoard();
    view.reset(state);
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
    if (!canInteract() || locked(state,Math.floor(i/3)) || state.slots[i]===null) return;
    if(level && !clock.remaining()) { update(); save(); return; }
    destination = null;
    if (state.slots[i]) {
      selected = selected === i ? null : i;
      update();
      return;
    }
    const action=play(state,selected,i);
    if (!action) return;
    state.history.push(action);
    if (state.history.length>50) state.history.shift();
    selected = null;
    try { feedback(action.matched); } catch { /* Sound may be unavailable in WebView. */ }
    if (action.matched) extendStreak(action);
    const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finished=action.matched && !remaining(state);
    if (finished && level) {
      earned = stars.finish(level,{level,moves:state.moves,budget:state.budget});
      campaign.completed = Math.max(level,campaign.completed);
      delete campaign.boards[level];
      campaign.level = current();
    }
    if(finished && animate) {
      victoryTimer=setTimeout(()=>{
        victoryTimer=null;
        clearStreak();
        update();
      },570);
    }
    update();
    if (animate) {
      if(action.lock!=null && !state.locks[action.lock].left) view.unlock(state.locks[action.lock].shelf);
      const target=Math.floor(i/3);
      if (action.matched) view.celebrate(target,product(action.item),combo);
      else view.settle(i);
      for (const shelf of action.revealed) view.revealRow(shelf,action.matched && shelf===target);
    }
    if(action.row!=null) view.collapse(Math.floor(i/3),action.row,animate);
    save();
  }

  get('shop-undo').onclick = () => {
    if (!canInteract() || !state.history.length) return;
    view.clearEffects();
    clearStreak();
    const previous = state.history.pop();
    if (Array.isArray(previous)) {
      state.slots=previous;
      state.moves--;
    } else {
      reverse(state,previous);
      if(previous.timeBonus) {
        clock.adjust(-previous.timeBonus);
        bonusAnimation?.cancel();
        bonus.hidden=true;
      }
      if(state.stacks) view.reset(state);
    }
    selected = destination = null;
    update();
    save();
  };
  window.addEventListener('pagehide',save);
  return {
    open:shell.open,back:shell.back,save,
    setPaused(value){
      if(value) view.cancel();
      if(combo) value ? meter.pause() : meter.play();
      update();
    },
    refreshLanguage(){
      shell.refreshLanguage();
      if(combo) streak.querySelector('strong').textContent=t('Комбо ×{count}',{count:combo});
      update();
    },
    dispose(){
      window.removeEventListener('pagehide',save);
      clock.pause();
      bonusAnimation?.cancel();
      clearTimeout(victoryTimer);
      clearStreak();
      view.dispose();
      shell.dispose();
      audio?.close();
    }
  };
}
