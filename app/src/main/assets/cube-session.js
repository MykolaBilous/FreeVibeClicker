import {campaignSize, originalCampaignSize, levelOpen, sizeOpen, lastOpenLevel, maxOpenSize, makeLevel, freeLevel} from './model.js';
import {translator} from './shared/locale.js';
import {cubeEnglish} from './games/arrow-cube/locales.js';
import {bindGameShell} from './shared/game-shell.js';
import {winterScenes} from './shared/game-markup.js';
import {markup} from './games/arrow-cube/markup.js';
import {freshSeed} from './random.js';
import {createCube} from './cube.js';
import {campaignStars} from './shared/campaign-stars.js';
import {cubeStars} from './games/arrow-cube/stars.js';

const t=translator(cubeEnglish);
export function createSession(context){
const {settings,storage,haptics,pause}=context;
const saved = storage.read() || {};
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

const shell=bindGameShell(context,{
  markup,t,scenes:winterScenes,stars,currentLevel,completedLevels,available,total:100,lastLevel:lastOpenLevel,
  sizes:Array.from({length:maxOpenSize-4},(_,i)=>i+5).filter(sizeOpen),
  sizeText:(size,spaced)=>[size,size].join(spaced ? ' × ' : '×'),
  seedLabel:'Сід: {seed} · {size}×{size}',
  createTitle:'Створити новий куб', replaceTitle:'Створити новий куб?',
  winTitle:'Червону стрілку звільнено!',
  lockMessage:'Тут стежка ще засніжена! Рівні 85–100 поки недоступні в цій версії гри.',
  preferredMode:saved.preferredMode==='free' ? 'free' : 'campaign',
  free:free && {size:free.size,finished:free.removed.includes(0),hasMoves:free.removed.length>0},
  openCampaign,openFree,restart:()=>openBoard(layout,[]),hasMoves:()=>removed.size>0,hint:showHint
});
const {get,canInteract}=shell;

function persist() {
  try {
    if (!layout) return;
    const record = mode === 'campaign' ? campaign : free;
    if (mode === 'free' || (level === campaign.level && level > completedLevels())) record.removed = [...removed];
    storage.write({generator:4,campaign,free,preferredMode:mode});
  } catch {
    // The current session remains playable when storage is unavailable.
  }
}

function renderTasks() {
  const total = layout.pieces.length - 1;
  const arrowReleased = removed.has(0);
  const remainingBlack = pieces.length - Number(!arrowReleased);
  const cleared = total - remainingBlack;
  const arrowReady = layout.dependencies[0].every(id=>removed.has(id));
  shell.progress('path',cleared,total);
  get('arrow-count').textContent = `${Number(arrowReleased)} / 1`;
  get('arrow-task').dataset.state = arrowReleased ? 'done' : arrowReady ? 'active' : 'locked';
  get('arrow-task-state').textContent = arrowReleased ? t("Виконано") : arrowReady ? t("Доступно") : t("Заблоковано");
}

function render() {
  if (!layout || disposed) return;
  const won = removed.has(0) && !finishing;
  renderTasks();
  shell.render({won,finishing,earned,audio,status,seed:free?.seed});
  get('recenter').disabled = !canInteract();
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
  shell.showBoard();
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
get('recenter').onclick=()=>{
  if (canInteract()) cube.recenter();
};
function showHint() {
  hint=[0,...layout.required].map(id=>layout.pieces[id]).find(piece=>
    !removed.has(piece.id) && layout.dependencies[piece.id].every(id=>removed.has(id)));
  if (hint) {
    cube.show(hint);
    status="Ця стрілка відкриває шлях до перемоги.";
    render();
  }
}
return {
  open:shell.open,back:shell.back,save:persist,setPaused:render,
  refreshLanguage(){shell.refreshLanguage();render();},
  dispose(){
    disposed=true;
    shell.dispose();
    cube?.dispose();
    if (audio) void audio.close().catch(()=>{});
    layout=undefined;
    pieces=[];
    removed.clear();
  }
};
}
