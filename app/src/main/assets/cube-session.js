import {campaignSize, originalCampaignSize, levelOpen, sizeOpen, lastOpenLevel, maxOpenSize, makeLevel, freeLevel} from './model.js';
import {createPauseController} from './shared/pause.js';
import {platform} from './shared/platform.js';
import {t} from './shared/locale.js';
import {freshSeed} from './random.js';
import {createCube} from './cube.js';

const get = id => document.getElementById(id);
const saveKey = 'free-vibe-clickers-v1';
const guide = t("Звільни червону стрілку. Два пальці — масштаб і зсув.");
function load() { return platform.storage.read(saveKey) || {}; }

const saved = load();
const clamp = (value,min,max) => Number.isInteger(value) ? Math.max(min,Math.min(max,value)) : min;
const campaign = {level:clamp(saved.campaign?.level ?? saved.level,1,100),
  removed:saved.generator === 3 ? saved.campaign?.removed ?? [] : [], complete:saved.campaign?.complete === true};
// Saves from the earlier schedule carry cell IDs specific to that board.
campaign.size=saved.campaign?.size ?? originalCampaignSize(campaign.level);
if (levelOpen(campaign.level) && campaignSize(campaign.level)!==campaign.size) {
  campaign.removed=[];
  campaign.size=campaignSize(campaign.level);
}
let free = saved.generator === 3 ? saved.free : undefined;
let preferredMode = saved.preferredMode === "free" ? "free" : "campaign";
let mode = 'campaign';
let level = Math.min(campaign.level,lastOpenLevel);
let layout = makeLevel(level);
let removed = new Set(level===campaign.level ? campaign.removed : []);
let finishing=false;
let pieces = layout.pieces.filter(piece=>!removed.has(piece.id));
let hint;
let status = guide;
let audio;
const settings = {sound: saved.settings?.sound ?? true, vibration: saved.settings?.vibration ?? true};

const pause = createPauseController(render);
const cube = createCube(get('cube'), onPiece, canInteract);
cube.load(layout);

function persist() {
  try {
    const record = mode === 'campaign' ? campaign : free;
    if (record && (mode!=='campaign' || level===campaign.level)) record.removed = [...removed];
    platform.storage.write(saveKey,{generator:3,campaign,free,settings,preferredMode});
  } catch {
    // The current session remains playable when storage is unavailable.
  }
}

function canInteract() {
  return !get('game').hidden && !pause.paused && !removed.has(0);
}

function render() {
  const won = removed.has(0) && !finishing;
  get('new-free').hidden = mode !== 'free';
  get('seed-note').textContent=mode==='free' ? t("Сід: {seed} · {size}×{size}",{seed:free.seed,size:layout.size}) : '';
  get('level').textContent = mode === 'campaign' ? t("Рівень {level} / 100",{level}) : t("Вільна гра · {size}×{size}",{size:layout.size});
  get('remaining').textContent = `${pieces.length} / ${layout.pieces.length}`;

  get('status').textContent = status;
  get('overlay').hidden = !pause.paused && !won;
  get('victory-lock').hidden=!(won && mode==='campaign' && level===lastOpenLevel);
  get('overlay-title').textContent = won ? (mode === 'campaign' && level === lastOpenLevel ? t("Доступні рівні пройдено!") : t("Червону стрілку звільнено!")) : t("Гру призупинено");
  get('resume').textContent = won ? (mode === 'free' ? t("Нова головоломка") : level === lastOpenLevel ? t("До списку ігор") : t("Наступний рівень")) : t("Продовжити");
  get('resume').disabled = pause.paused || !won;
  get('pause').disabled = !canInteract();
  get('hint').disabled = won;
  cube.setRunning(!pause.paused && !get('game').hidden);
  cube.update(pieces, hint);
}

function feedback(released) {
  if (settings.vibration) platform.haptics.pulse(released ? 18 : 35);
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
    pieces = pieces.filter(other => other.id !== piece.id);
    hint = undefined;
    status = piece.goal ? t("Червона стрілка виходить!") : guide;
    cube.release(piece,piece.goal ? ()=>{finishing=false;status=t("Рівень пройдено.");render();} : undefined);
    persist();
  } else {
    cube.bump(piece);
    status = t("Попереду інша лінія. Спершу звільни шлях до краю.");
  }
  render();
}

function openBoard(nextLayout, cleared) {
  finishing=false;
  layout=nextLayout;
  removed=new Set(cleared);
  pieces=layout.pieces.filter(piece=>!removed.has(piece.id));
  hint=undefined;
  status=guide;
  cube.load(layout);
  get('menu').hidden=true;
  get('game').hidden=false;
  render();
  persist();
}

function openCampaign(nextLevel, cleared) {
  if (!levelOpen(nextLevel)) return;
  mode='campaign';
  if (nextLevel === 1 && !cleared.length) campaign.complete=false;
  level=nextLevel;
  if (levelOpen(campaign.level) || nextLevel===1) {
    campaign.level=nextLevel;
    campaign.size=campaignSize(nextLevel);
  }
  openBoard(makeLevel(level),cleared);
}
function openFree(size, fresh, specifiedSeed) {
  if (!sizeOpen(size)) return;
  const resume=!fresh && free?.size===size;
  const seed=resume ? free.seed : specifiedSeed ?? freshSeed(free?.seed);
  const result=freeLevel(size,seed);
  free={size,seed:result.seed,removed:resume ? free.removed : []};
  mode='free';
  openBoard(result.layout,free.removed);
}
const sizeSelect=get('free-size');
for (let n=5;n<=50;n++) {
  const option=new Option((sizeOpen(n) ? '' : '🔒  ')+n+' × '+n,n);
  option.disabled=!sizeOpen(n);
  if (option.disabled) option.setAttribute('aria-label',n+' × '+n+t(", заблоковано"));
  sizeSelect.add(option);
}
sizeSelect.value=clamp(free?.size,5,maxOpenSize);
const launch=get('launch');
const launchForm=get('launch-form');
function updateLaunch() {
  const isFree=launchForm.elements.mode.value==='free';
  get('free-options').hidden=!isFree;
  get('seed-input').disabled=!isFree;
  get('resume-free').hidden=!isFree || !free || free.removed.includes(0);
  get('resume-free').disabled=!sizeOpen(free?.size);
  if (free) get('resume-free-label').textContent=t("Продовжити збережений куб · {size}×{size}",{size:free.size});
  sizeSelect.disabled=!isFree;
  get('campaign-note').textContent=campaign.complete ? t("100 рівнів пройдено") : t("Доступні рівні 1–84");
  get('start-mode').textContent=isFree
    ? t("Створити новий куб")
    : (campaign.complete ? t("Пройти кампанію знову") : t("Грати · рівень {level}",{level:Math.min(campaign.level,lastOpenLevel)}));
}
get('play').onclick=()=>{
  get('seed-input').value='';
  launchForm.elements.mode.value=preferredMode;
  updateLaunch();
  launch.showModal();
  launchForm.querySelector('input:checked').focus();
};
launchForm.onchange=updateLaunch;
get('cancel-launch').onclick=()=>launch.close();
launchForm.onsubmit=event=>{
  event.preventDefault();
  preferredMode=launchForm.elements.mode.value;
  launch.close();
  if (preferredMode==='free') {
    const input=get('seed-input');
    openFree(Number(sizeSelect.value),true,input.value==='' ? undefined : input.valueAsNumber);
  }
  else {
    const target=campaign.complete ? 1 : Math.min(campaign.level,lastOpenLevel);
    const replay=target===lastOpenLevel && campaign.removed.includes(0);
    openCampaign(target,campaign.complete || target!==campaign.level || replay ? [] : campaign.removed);
  }
  get('pause').focus();
};
get('resume-free').onclick=()=>{
  preferredMode='free';
  launch.close();
  openFree(free.size,false);
  get('pause').focus();
};
function home() {
  get('menu').hidden=false;
  get('game').hidden=true;
  render();
}
get('home').onclick=home;
const menu=get('tools');
function closeMenu() {
  menu.close();
  pause.set('menu',false);
}
get('pause').onclick=()=>{
  menu.showModal();
  pause.set('menu',true);
};
menu.onclose=()=>pause.set('menu',false);
get('back').onclick=closeMenu;
get('leave').onclick=()=>{closeMenu();home();};
get('game-settings').onclick=()=>get('settings').click();
get('resume').onclick=()=>{
  if (finishing || !removed.has(0) || pause.paused) return;
  if (mode==='free') openFree(layout.size,true);
  else if (level===lastOpenLevel) home();
  else openCampaign(level+1,[]);
};
get('hint').onclick=()=>{
  closeMenu();
  hint=[0,...layout.required].map(id=>layout.pieces[id]).find(piece=>
    !removed.has(piece.id) && layout.dependencies[piece.id].every(id=>removed.has(id)));
  if (hint) {
    cube.show(hint);
    status=t("Ця стрілка відкриває шлях до перемоги.");
    render();
  }
};
get('restart').onclick=()=>{closeMenu();openBoard(layout,[]);};
get('new-free').onclick=()=>{closeMenu();openFree(layout.size,true);};
for (const name of Object.keys(settings)) {
  get(name).checked = settings[name];
  get(name).addEventListener('change', event => {
    settings[name] = event.target.checked;
    persist();
  });
}
get('settings').addEventListener('click', () => {
  get('preferences').showModal();
  pause.set('settings', true);
});
get('preferences').addEventListener('close', () => pause.set('settings', false));
platform.lifecycle.subscribe(active => pause.set('background',active));
pause.set('background',platform.lifecycle.background());
render();
