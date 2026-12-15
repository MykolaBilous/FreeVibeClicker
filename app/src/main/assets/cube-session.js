import {campaignSize, originalCampaignSize, levelOpen, sizeOpen, lastOpenLevel, maxOpenSize, makeLevel, freeLevel} from './model.js';
import {translator} from './shared/locale.js';
import {cubeEnglish} from './games/arrow-cube/locales.js';
import {markup,winterScenes} from './games/arrow-cube/markup.js';
import {freshSeed} from './random.js';
import {createCube} from './cube.js';
import {showDialog} from './shared/dialogs.js';
import {bindLevelTasks} from './shared/level-tasks.js';
import {bindTabs} from './shared/preferences.js';
import {showLevelMap} from './shared/level-map.js';
import {campaignStars} from './shared/campaign-stars.js';
import {bindVictory} from './shared/victory.js';
import {cubeStars} from './games/arrow-cube/stars.js';

const t=translator(cubeEnglish);
export function createSession({root,settings,storage,haptics,pause,exit,openSettings,localize}){
root.innerHTML=markup;
const refreshLanguage=localize(root);
const get=id=>root.querySelector('#'+id);
const tasks = bindLevelTasks(root);
const victory = bindVictory(get('overlay'), get('victory-stars'), t);
function load() { return storage.read() || {}; }

const saved = load();
const compatible=saved.generator===3 || saved.generator===4;
const clamp = (value,min,max) => Number.isInteger(value) ? Math.max(min,Math.min(max,value)) : min;
const campaign = {level:clamp(saved.campaign?.level ?? saved.level,1,100),
  removed:compatible ? saved.campaign?.removed ?? [] : [], complete:saved.campaign?.complete === true};
// Scores are independent of the furthest board's saved moves.
campaign.stars = saved.campaign?.stars;
const stars = campaignStars(campaign, cubeStars);
let earned = 0;
// Saves from the earlier schedule carry cell IDs specific to that board.
campaign.size=saved.campaign?.size ?? originalCampaignSize(campaign.level);
if (levelOpen(campaign.level) && campaignSize(campaign.level)!==campaign.size) {
  campaign.removed=[];
  campaign.size=campaignSize(campaign.level);
}
// Keep the old layout only for unfinished boards with saved moves.
campaign.generator=campaign.removed.length ? saved.campaign?.generator ?? saved.generator : 4;
// Only the furthest board owns the save. Replaying earlier levels is temporary.
function completedLevels() {
  return campaign.complete ? 100 : campaign.level - 1 + Number(campaign.removed.includes(0));
}
function currentLevel() {
  return Math.min(lastOpenLevel, completedLevels() + 1);
}
function available(level) {
  return levelOpen(level) && level <= currentLevel();
}
let free = compatible ? saved.free : undefined;
if (free) free.generator ??= saved.generator;
let preferredMode = saved.preferredMode === "free" ? "free" : "campaign";
let mode = 'campaign';
let level = Math.min(campaign.level,lastOpenLevel);
let layout;
let removed = new Set();
let finishing=false;
let pieces = [];
let hint;
let status = '';
let audio;
let cube;
let disposed=false;

function persist() {
  try {
    if (!layout) return;
    const record = mode === 'campaign' ? campaign : free;
    if (mode === 'free' || (level === campaign.level && level > completedLevels())) record.removed = [...removed];
    storage.write({generator:4,campaign,free,preferredMode});
  } catch {
    // The current session remains playable when storage is unavailable.
  }
}

function canInteract() {
  return !get('game').hidden && !pause.paused && !removed.has(0);
}

function renderTasks() {
  const total = layout.pieces.length - 1;
  const arrowReleased = removed.has(0);
  const remainingBlack = pieces.length - Number(!arrowReleased);
  const cleared = total - remainingBlack;
  const pathReady = cleared === total;
  const arrowReady = layout.dependencies[0].every(id=>removed.has(id));
  const progress = get('path-progress');
  progress.max = total;
  progress.value = cleared;
  get('path-count').textContent = `${cleared} / ${total}`;
  get('arrow-count').textContent = `${Number(arrowReleased)} / 1`;
  get('path-task').dataset.state = pathReady ? 'done' : 'active';
  get('arrow-task').dataset.state = arrowReleased ? 'done' : arrowReady ? 'active' : 'locked';
  get('arrow-task-state').textContent = arrowReleased ? t("Виконано") : arrowReady ? t("Доступно") : t("Заблоковано");
}

function render() {
  if (!layout || disposed) return;
  const won = removed.has(0) && !finishing;
  get('new-free').hidden = mode !== 'free';
  get('seed-note').textContent=mode==='free' ? t("Сід: {seed} · {size}×{size}",{seed:free.seed,size:layout.size}) : '';
  get('level-label').textContent = mode === 'campaign' ? t("Рівень") : t("Вільна гра");
  get('level-count').textContent = mode === 'campaign' ? `${level} / 100` : `${layout.size}×${layout.size}`;
  renderTasks();

  get('status').textContent = t(status);
  get('overlay').hidden = !won && (!pause.paused || pause.has('menu') || pause.has('settings') || pause.has('controls'));
  if (!won) victory.reset();
  else if (!pause.paused) victory.show(earned, settings.sound ? audio : undefined);
  get('victory-lock').hidden=!(won && mode==='campaign' && level===lastOpenLevel);
  get('overlay-title').textContent = won ? (mode === 'campaign' && level === lastOpenLevel ? t("Доступні рівні пройдено!") : t("Червону стрілку звільнено!")) : t("Гру призупинено");
  get('resume').textContent = won ? (mode === 'free' ? t("Нова головоломка") : level === lastOpenLevel ? t("До списку ігор") : t("Наступний рівень")) : t("Продовжити");
  get('resume').disabled = pause.paused || !won;
  get('resume').hidden = !won;
  get('pause').disabled = finishing || won;
  const showControls = settings.controls === 'screen' ||
    (settings.controls !== 'menu' && (mode === 'free' || level <= 3));
  get('controls-help').hidden = !showControls;
  get('menu-controls').hidden = showControls;
  get('controls-help').disabled = finishing || won;
  get('recenter').disabled = !canInteract();
  get('hint').disabled = !canInteract();
  tasks.setRunning(canInteract());
  cube.setRunning(!pause.paused && !get('game').hidden);
  cube.update(pieces, hint);
}

function feedback(released) {
  if (settings.vibration) haptics.pulse(released ? 18 : 35);
  if (!settings.sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = released ? 490 : 155;
    volume.gain.setValueAtTime(.075, audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .13);
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + .14);
  } catch {
    // Audio availability does not affect gameplay.
  }
}

function onPiece(piece) {
  if (!canInteract()) return;
  const released = layout.dependencies[piece.id].every(id=>removed.has(id));
  feedback(released);
  if (released) {
    removed.add(piece.id);
    finishing=piece.goal;
    if (piece.goal && mode === 'campaign') earned = stars.finish(level, {layout, removed});
    pieces = pieces.filter(other => other.id !== piece.id);
    hint = undefined;
    status = piece.goal ? "Червона стрілка виходить!" : '';
    cube.release(piece,piece.goal ? ()=>{finishing=false;status="Рівень пройдено.";render();} : undefined);
    persist();
  } else {
    cube.bump(piece);
    status = "Попереду інша лінія. Спершу звільни шлях до краю.";
  }
  render();
}

function openBoard(nextLayout, cleared) {
  finishing=false;
  earned=0;
  layout=nextLayout;
  removed=new Set(cleared);
  pieces=layout.pieces.filter(piece=>!removed.has(piece.id));
  hint=undefined;
  status='';
  cube ??= createCube(get('cube'),onPiece,canInteract);
  cube.load(layout);
  document.getElementById('menu').hidden=true;
  get('game').hidden=false;
  tasks.reset(mode === 'free' || level > 3);
  render();
  persist();
}

function openCampaign(nextLevel) {
  if (!available(nextLevel)) return;
  mode='campaign';
  level=nextLevel;
  if (nextLevel > campaign.level) {
    campaign.level=nextLevel;
    campaign.size=campaignSize(nextLevel);
    campaign.generator=4;
    campaign.removed=[];
  }
  const resume=level===campaign.level && level>completedLevels();
  openBoard(makeLevel(level,resume ? campaign.generator : 4),resume ? campaign.removed : []);
}
function openFree(size, fresh, specifiedSeed) {
  if (!sizeOpen(size)) return;
  const resume=!fresh && free?.size===size;
  const seed=resume ? free.seed : specifiedSeed ?? freshSeed(free?.seed);
  const generator=resume ? free.generator : 4;
  const result=freeLevel(size,seed,generator);
  free={size,seed:result.seed,generator,removed:resume ? free.removed : []};
  mode='free';
  openBoard(result.layout,free.removed);
}
let selectedSize=clamp(free?.size,5,maxOpenSize);
const sizePicker=get('size-picker');
const sizeGrid=get('size-grid');
function selectSize(size) {
  selectedSize=size;
  get('size-value').textContent=`${size} × ${size}`;
  for (const option of sizeGrid.children) {
    option.setAttribute('aria-pressed',String(Number(option.value)===size));
  }
}
for (let size=5;size<=maxOpenSize;size++) {
  if (!sizeOpen(size)) continue;
  const option=document.createElement('button');
  option.type='button';
  option.value=size;
  option.textContent=`${size}×${size}`;
  option.onclick=()=>{selectSize(size);sizePicker.close();};
  sizeGrid.append(option);
}
selectSize(selectedSize);
get('free-size').onclick=()=>{
  showDialog(sizePicker);
  sizeGrid.querySelector('[aria-pressed="true"]').focus();
};
const launch=get('launch');
const launchForm=get('launch-form');
const seedInput=get('seed-input');
const seedError=get('seed-error');
function showSeedError(invalid) {
  seedError.hidden=!invalid;
  seedInput.setAttribute('aria-invalid',String(invalid));
}
seedInput.oninvalid=event=>{
  event.preventDefault();
  showSeedError(true);
  seedInput.focus();
};
seedInput.oninput=()=>{if (seedInput.validity.valid) showSeedError(false);};
const replaceBoard=get('replace-board');
function confirmReplacement(createNew,action) {
  get('replace-title').textContent=createNew ? t("Створити новий куб?") : t("Почати рівень заново?");
  const confirm=get('confirm-replace');
  confirm.textContent=createNew ? t("Створити") : t("Почати заново");
  confirm.onclick=()=>{
    replaceBoard.close();
    action();
  };
  showDialog(replaceBoard);
}
let selectedMode;
const selectMode = bindTabs(launch.querySelector('[role=tablist]'), value => {
  selectedMode=value;
  const isFree=value==='free';
  get('seed-input').disabled=!isFree;
  get('resume-free').hidden=!isFree || !free || free.removed.includes(0);
  get('resume-free').disabled=!sizeOpen(free?.size);
  if (free) get('resume-free-label').textContent=t("Продовжити збережений куб · {size}×{size}",{size:free.size});
  get('campaign-note').textContent=t("Пройдено {count} зі 100",{count:completedLevels()});
  get('start-mode').textContent=isFree
    ? t("Створити новий куб")
    : t("Грати · рівень {level}",{level:currentLevel()});
});
const levelMap=get('level-map');
const lockedLevel=get('locked-level');
function explainLock(level) {
  const current=currentLevel();
  const message = !levelOpen(level)
    ? t("Тут стежка ще засніжена! Рівні 85–100 поки недоступні в цій версії гри.")
    : level === current+1
      ? t("Спершу пройди рівень {current}, і шлях далі відкриється!", {current})
      : t("Щоб дістатися сюди, пройди попередні рівні. Почни з рівня {current}!", {current});
  get('locked-title').textContent=t("Рівень {level} закрито",{level});
  get('locked-description').textContent=message;
  const words=get('guide-words'), rest=get('guide-rest');
  let timer;
  function reveal(length) {
    words.textContent=message.slice(0,length);
    rest.textContent=message.slice(length);
  }
  function finish() {
    clearInterval(timer);
    reveal(message.length);
  }
  lockedLevel.querySelector('.guide-row').onclick=finish;
  lockedLevel.onclose=()=>clearInterval(timer);
  reveal(0);
  showDialog(lockedLevel);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
  let length=0;
  timer=setInterval(()=>{
    if (++length >= message.length) finish();
    else reveal(length);
  }, 30);
}
get('choose-level').onclick=()=>showLevelMap(levelMap,{
  scenes:winterScenes, best:stars.best, completed:completedLevels(), current:currentLevel(), available, play:startMode, explainLock, t
});
function open(){
  get('seed-input').value='';
  selectMode(preferredMode);
  showDialog(launch);
  launchForm.querySelector('[aria-selected=true]').focus();
};
launch.onclose=()=>{if(!layout && !starting)exit();};
let starting=false;
launchForm.onsubmit=event=>{
  event.preventDefault();
  if (selectedMode==='free' && free?.removed.length && !free.removed.includes(0)) {
    confirmReplacement(true,startMode);
  } else {
    startMode();
  }
};
function startMode(target=currentLevel()) {
  preferredMode=selectedMode;
  starting=true;
  launch.close();
  if (preferredMode==='free') {
    openFree(selectedSize,true,seedInput.value==='' ? undefined : seedInput.valueAsNumber);
  }
  else openCampaign(target);
  get('pause').focus();
}
get('resume-free').onclick=()=>{
  preferredMode='free';
  starting=true;
  launch.close();
  openFree(free.size,false);
  get('pause').focus();
};
function home(){exit();}
const menu=get('tools');
const controls=get('controls-dialog');
function closeMenu() {
  menu.close();
  pause.set('menu',false);
}
get('pause').onclick=()=>{
  if (pause.paused) return;
  showDialog(menu);
  pause.set('menu',true);
};
menu.onclose=()=>pause.set('menu',menu.open);
get('controls-help').onclick=get('menu-controls').onclick=()=>{
  if (!menu.open && !canInteract()) return;
  showDialog(controls);
  pause.set('controls',true);
};
controls.onclose=()=>pause.set('controls',controls.open);
get('recenter').onclick=()=>{
  if (canInteract()) cube.recenter();
};
get('leave').onclick=()=>{closeMenu();home();};
get('game-settings').onclick=openSettings;
get('resume').onclick=()=>{
  if (finishing || !removed.has(0) || pause.paused) return;
  if (mode==='free') openFree(layout.size,true);
  else if (level===lastOpenLevel) home();
  else openCampaign(level+1);
};
get('hint').onclick=()=>{
  if (!canInteract()) return;
  hint=[0,...layout.required].map(id=>layout.pieces[id]).find(piece=>
    !removed.has(piece.id) && layout.dependencies[piece.id].every(id=>removed.has(id)));
  if (hint) {
    cube.show(hint);
    status="Ця стрілка відкриває шлях до перемоги.";
    render();
  }
};
function replaceFromMenu(createNew) {
  const replace=()=>{
    closeMenu();
    if (createNew) openFree(layout.size,true);
    else openBoard(layout,[]);
  };
  if (removed.size) confirmReplacement(createNew,replace);
  else replace();
}
get('restart').onclick=()=>replaceFromMenu(false);
get('new-free').onclick=()=>replaceFromMenu(true);
function back() {
  if (!layout) return false;
  if (removed.has(0)) home();
  else get('pause').click();
  return true;
}
return {
  open,back,save:persist,setPaused:()=>render(),refreshLanguage,
  dispose(){
    disposed=true;
    victory.reset();
    tasks.dispose();
    launch.onclose=null;
    menu.onclose=null;
    controls.onclose=null;
    for (const dialog of [replaceBoard,sizePicker,lockedLevel,levelMap,launch,menu,controls]) {
      if (dialog.open) dialog.close();
    }
    pause.set('controls',false);
    cube?.dispose();
    if (audio) void audio.close().catch(()=>{});
    layout=undefined;
    pieces=[];
    removed.clear();
  }
};
}
