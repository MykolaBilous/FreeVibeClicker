import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {product} from './art.js';
import {createCountdown} from '../../shared/countdown.js';
import {translator} from '../../shared/locale.js';
import {campaignStars} from '../../shared/campaign-stars.js';
import {bindGameShell} from '../../shared/game-shell.js';
import {shelfView} from './view.js';
import {currentStage} from '../../shared/campaign.js';
import {menuIcon,progressTask} from '../../shared/game-markup.js';
import {freshSeed} from '../../random.js';
import {names,shopEnglish} from './locales.js';
import {canContinue,hasLegalMove,modes,rulesFor,locked,campaignBoard,freeBoard,recordBoard,play,reverse,remaining,score,shopSizes,hintFor} from './model.js';

const t = translator(shopEnglish);
const modeLabels={layers:'Шари',fall:'Падіння',belt:'Рухомі'};
const modeIcons={
  layers:'M4 6l8-4 8 4-8 4zM4 11l8 4 8-4M4 16l8 4 8-4',
  fall:'M4 3h16M4 21h16M12 6v11m-5-5 5 5 5-5',
  belt:'M4 7h16l-4-4M20 17H4l4 4'
};
const detail=record=>{
  const {mode,vertical,locks,single}=rulesFor(record);
  const direction=mode==='belt' && t(vertical ? 'Вертикально' : 'Горизонтально');
  return [t(modeLabels[mode]),direction,locks && t('Замки'),single && t('Одиночна полиця')].filter(Boolean).join(' · ');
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
  <fieldset id="shop-direction" hidden>
    <legend class="sr-only">Напрямок руху</legend>
    <label><input type="radio" class="sr-only" name="shop-direction" id="shop-horizontal" checked><span>Горизонтально</span></label>
    <label><input type="radio" class="sr-only" name="shop-direction" id="shop-vertical"><span>Вертикально</span></label>
  </fieldset>
  <div id="shop-extras">
    <label><input type="checkbox" id="shop-locks"><span>Замки</span></label>
    <label id="shop-single-wrap"><input type="checkbox" id="shop-single"><span>Одиночна полиця</span></label>
  </div>
  <p id="fall-note" hidden>Порожня полиця також опускає стовпчик зверху.</p>`,
  surface:'<div id="shelf-area"><canvas id="shelves"></canvas></div><div id="shop-streak" hidden><i></i><strong></strong></div>',
  actions:`<button id="shop-undo" type="button" aria-label="Скасувати хід">${actionIcons.undo}</button>`,
  tasks:`${progressTask('triples','Зібрати трійки','M3 6h4v12H3zM10 6h4v12h-4zM17 6h4v12h-4z')}
    <li class="level-task" id="moves-task">
      <span class="task-mark" aria-hidden="true">${actionIcons.stars}</span>
      <span class="task-body task-title" id="moves-title"></span>
      <span class="task-count" id="moves-count"></span>
    </li>`,
  controls: [
    {
      label: 'Ходи',
      example: [guideDiagram(`
        <path d="M3 57h42v8H3zM65 57h92v8H65z" fill="#995a3c"/><g fill="#fff9ef" stroke="#c99a72" stroke-width="2"><rect x="68" y="21" width="26" height="35" rx="4" stroke-dasharray="4 3"/></g>
        <g transform="translate(8 24) scale(.6)">${product(1)}</g><g transform="translate(95 24) scale(.6)">${product(1)}</g><g transform="translate(124 24) scale(.6)">${product(1)}</g>
        <path d="M28 21Q56-2 80 18m-1-9 2 10-10-1" fill="none" stroke="#416b52" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`),
        'Три однакові товари на одній полиці зникають.'],
      rows: [
        [actionIcons.tap, 'Перемістити товар', 'Перетягни товар на будь-яке вільне місце, навіть на тій самій полиці. Або торкнися товару, потім місця.'],
        [actionIcons.hint, 'Підказка', 'Торкнися лампочки, щоб побачити товар і місце для нього.'],
        [actionIcons.undo, 'Скасувати хід', 'Повертає попередню розкладку.']
      ]
    },
    {
      label: 'Полиці',
      rows: [
        [menuIcon(modeIcons.layers), 'Новий ряд', 'Звільни всю полицю, щоб дістатися до товарів позаду. Залиш місце для ходу, коли задній ряд вийде вперед.'],
        [menuIcon(modeIcons.fall), 'Падіння', 'Трійка або звільнена полиця опускає верхні полиці. Число над стовпчиком показує, скільки ще приховано.'],
        [menuIcon(modeIcons.belt), 'Рухомі полиці', 'Полиці рухаються по колу вбік або вгору й униз. Вибери товар і дочекайся потрібної полиці. Підказка тимчасово зупиняє рух.'],
        [menuIcon('M7 10V7a5 5 0 0 1 10 0v3M4 10h16v12H4zM12 14v4'), 'Замки', 'Кожна трійка зменшує число на золотому замку. Коли полиця відкриється, черга перейде до наступної.'],
        [menuIcon('M3 20h18M8 9h8v8H8zM12 9V2m-3 3 3-3 3 3'), 'Одиночна полиця', 'Забери товар, щоб з’явився наступний. Число показує залишок разом із видимим товаром. Покласти сюди товар не можна.']
      ]
    },
    {
      label: 'Кампанія',
      rows: [
        [menuIcon('M12 21a8 8 0 1 0 0-16 8 8 0 1 0 0 16ZM12 8v5l3 2M9 2h6'), 'Таймер кампанії', 'Очисти полиці, поки є час. Меню та перехід у фон зупиняють таймер.'],
        [menuIcon('M13 2 4 14h7l-1 8L21 9h-8z'), 'Комбо', 'Вікно комбо скорочується від 5 до 1 секунди. Кожна п’ята трійка поспіль додає 5 секунд до таймера кампанії.'],
        [actionIcons.stars, 'Три зірки', 'Вкладися в ліміт ходів рівня, щоб отримати три зірки.']
      ]
    }
  ]
};

export function createSession(context) {
  const {settings,audio,storage,haptics} = context;
  const campaign = storage.read() ?? {completed:0,boards:{}};
  const stars = campaignStars(campaign,score);
  const current = () => currentStage(campaign.completed);
  function save() {
    if(campaign.recordRun?.board===state && state?.belts) state.offsets=view.beltOffsets();
    if(level && state) {
      state.timeLeft=clock.remaining();
      if(!canContinue(state)) delete campaign.boards[level];
    }
    storage.write(campaign);
  }
  const free = campaign.free;
  const freeFinished = free && (!free.slots.some(Boolean) || (shopSizes.allows(free.slots.length/3) && !canContinue(free)));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let level, state, selected, destination, earned, lastTickSecond = null;
  const shell = bindGameShell(context,{
    markup,t,stars,
    completedLevels:()=>campaign.completed,
    range:shopSizes,sizeText:String,
    freeReadout:size=>t('Полиць: {size}',{size}),
    seedLabel:'Сід: {seed} · полиць: {size}',
    createTitle:'Створити нову розкладку',replaceTitle:'Створити нову розкладку?',
    winTitle:'Усі полиці вільні!',
    saveData:campaign,
    openRecord(run){
      level=null;
      run.board=recordBoard(run);
      start(run.board);
    },
    free:free && {size:free.size,detail:detail(free),finished:freeFinished,hasMoves:free.moves>0},
    openCampaign,openFree,readFreeOptions:options,hasMoves:()=>state.moves>0,
    restart:()=>level ? openCampaign(level,true) : openFree(state.size,true,state.seed,rulesFor(state),state.generator>=4 ? state.generator : undefined),
    hint(){
      const hint = hintFor(state);
      if (!hint) return;
      selected = hint.from;
      destination = hint.to;
      audio?.hint?.();
      update();
    }
  });
  const {get,canInteract} = shell;
  const board = get('shelves');
  const picker=get('shop-modes');
  const initial=rulesFor(free);
  picker.querySelector('[value="'+initial.mode+'"]').checked=true;
  if(initial.vertical) get('shop-vertical').checked=true;
  get('shop-locks').checked=initial.locks;
  get('shop-single').checked=initial.single;
  function options(){
    const mode=picker.querySelector(':checked').value;
    return {
      mode,
      vertical:mode==='belt' && get('shop-vertical').checked,
      locks:get('shop-locks').checked,
      single:mode!=='fall' && get('shop-single').checked
    };
  }
  function showExtras(){
    const mode=picker.querySelector(':checked').value;
    const falling=mode==='fall';
    get('shop-direction').hidden=mode!=='belt';
    get('shop-single-wrap').hidden=falling;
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
    const sec=Math.ceil(ms/1000);
    if(sec>0 && sec<=10 && sec!==lastTickSecond) {
      lastTickSecond=sec;
      audio?.timerTick?.(sec);
    }
    displayTime(ms);
    if(ms===0) { clearStreak(); update(); save(); }
    else if(Math.floor(previous/5000)!==Math.floor(ms/5000)) save();
  });
  function awardTime(action) {
    action.timeBonus=5000;
    clock.adjust(action.timeBonus);
    lastTickSecond=null;
    audio?.timeBonus?.();
    bonus.textContent=t('+5 с');
    bonus.hidden=false;
    bonusAnimation?.cancel();
    bonusAnimation=bonus.animate(reduced.matches ? [{opacity:1},{opacity:1}] : [
      {opacity:0,transform:'translateY(8px)'},{opacity:1,offset:.2},
      {opacity:1,offset:.75},{opacity:0,transform:'translateY(-5px)'}
    ],1100);
    bonusAnimation.onfinish=()=>{bonus.hidden=true;};
  }
  const streak=get('shop-streak');
  let meter,combo=0;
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
    canInteract,pick,
    drop(from,to){
      if (state.slots[to]!==0) return;
      selected=from;
      pick(to);
    }
  });

  function update() {
    if (!state) return;
    const total = state.total ?? state.slots.length/3-1;
    const cleared = total-remaining(state);
    const won = cleared===total;
    const prompt=state.stacks ? 'Збери трійку, щоб прибрати полицю' : state.belts ? 'Рухомі полиці повертаються по колу' : 'Збери три однакові товари на полиці';
    const expired=level && clock.remaining()===0;
    const loss=cleared<total && (expired ? 'Час вичерпано' : !hasLegalMove(state) && 'Ходів більше немає');
    const status = loss ? loss : destination!=null ? 'Перемісти товар на підсвічене місце.'
      : selected==null ? prompt : state.belts ? t('Вибрано товар «{item}»',{item:t(names[state.slots[selected]])}) : 'Вибери будь-яке вільне місце';
    shell.render({won,loss,earned,audio,status,seed:state.seed,freeDetail:level ? null : detail(state)});
    if(loss && combo) clearStreak();
    if(level) {
      displayTime(clock.remaining());
      if(canInteract()) clock.resume(); else clock.pause();
    }
    shell.progress('triples',cleared,total);
    get('moves-title').textContent = t(level ? 'Ходи на ★★★' : 'Ходи');
    get('moves-count').textContent = level ? state.moves+' / '+state.budget : state.moves;
    get('shop-undo').disabled = !canInteract() || !state.history.length;
    view.sync(state,selected,destination);
    view.run(destination==null ? null : {from:selected,to:destination});
  }

  function openCampaign(n,reset=false) {
    level = campaign.level = n;
    campaign.boards[n] = campaignBoard(n,reset ? null : campaign.boards[n]);
    start(campaign.boards[n]);
  }

  function openFree(size,fresh,specifiedSeed,rules,generator) {
    level = null;
    if (fresh || !canContinue(campaign.free)) {
      const seed = specifiedSeed ?? freshSeed(campaign.free?.seed);
      campaign.free = freeBoard(size,seed,rules ?? rulesFor(state),generator);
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
    lastTickSecond=null;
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
    if (settings.vibration) haptics.pulse(action.matched ? 32 : 10);
    if (action.matched) extendStreak(action);
    audio?.place?.();
    if (action.matched) audio?.match?.(combo);
    if (action.lock!=null) {
      if (!state.locks[action.lock].left) audio?.lockOpen?.();
      else audio?.lockTick?.();
    }
    if (action.revealed.length || action.row!=null) audio?.shift?.();
    const animate=!reduced.matches;
    const finished=action.matched && !remaining(state);
    if (finished && level) {
      earned = stars.finish(level,{level,moves:state.moves,budget:state.budget});
      campaign.completed = Math.max(level,campaign.completed);
      delete campaign.boards[level];
      campaign.level = current();
    }
    update();
    if (animate) {
      if(action.lock!=null && !state.locks[action.lock].left) view.unlock(state.locks[action.lock].shelf);
      const target=Math.floor(i/3);
      if (action.matched) view.celebrate(target,action.item,combo,finished);
      else view.settle(i);
      for (const shelf of action.revealed) view.revealRow(shelf,action.matched && shelf===target);
    }
    if(action.row!=null) view.collapse(action.collapsed ?? Math.floor(i/3),action.row,animate,action.matched);
    save();
  }

  get('shop-undo').onclick = () => {
    if (!canInteract() || !state.history.length) return;
    audio?.undo?.();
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
      clearStreak();
      view.dispose();
      shell.dispose();
    }
  };
}
