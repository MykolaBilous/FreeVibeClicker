import {bindGameShell} from '../../shared/game-shell.js';
import {campaignLength} from '../../shared/campaign.js';
import {campaignStars} from '../../shared/campaign-stars.js';
import {translator} from '../../shared/locale.js';
import {freshSeed} from '../../random.js';
import {starpaws,label} from './catalog.js';
import {markup,currentAltitude,scenes} from './markup.js';
import {sectorIndex,sectors} from './sectors.js';
import {createView} from './view.js';
import {campaignBoard,create,elements,generator,height,hint,range,restore,score,usePulse} from './model.js';

const meters=label('{value} м','{value} m');
const endless=label('Стрибай якомога вище. Острови з’являються без кінця, а відстань між ними зростає.','Climb as high as you can. The islands never end and the gaps grow wider.');
const winTitle=label('Висоту взято!','Target reached!');
const losses={drone:label('Зіткнення з дроном','Drone collision'),fall:label('Кіт упав','Cat fell')};
const t=translator(starpaws.resources);
const format=value=>t(meters,{value});
const playable=s=>s?.generator===generator && !s.won && !s.lost && s.platforms?.length>0;

export function createSession(context){
  const {storage,settings,audio,haptics}=context;
  const data=storage.read() ?? {completed:0,boards:{}};
  for(const s of [...Object.values(data.boards),data.free,data.recordRun?.board]) restore(s);
  const stars=campaignStars(data,score);
  const free=data.free;
  let state,earned,lastSave,lastHeight,pulseReady;
  const save=()=>storage.write(data);
  const shell=bindGameShell(context,{
    saveData:data,markup,t,scenes,stars,winTitle,range,sizeText:format,
    campaignLimit:campaignLength,completedLevels:()=>data.completed,
    free:free && {size:free.size,finished:!playable(free),hasMoves:!!free.moves},
    endless:{description:endless,format,height:s=>playable(s) ? height(s) : 0},
    resumeMoving:render,
    winDuration:1800,
    endFrame:progress=>view.endFrame(progress),
    seedLabel:'Сід: {seed}',createTitle:'Створити нову гру',replaceTitle:'Створити нову гру?',
    readFreeOptions:()=>({enabled:boxes.filter(box=>box.checked).map(box=>box.value),sector:Number(selector.value)}),
    openCampaign,openFree,
    openRecord(run){
      if(!playable(run.board)) run.board=create(0,run.seed);
      start(run.board);
    },
    restart(){
      if(state.level) openCampaign(state.level,true);
      else openFree(state.size,true,state.seed,state);
    },
    hasMoves:()=>!!state.moves,
    hint(){
      if(hint(state)) audio?.hint?.();
    }
  });
  const {get,canInteract}=shell;
  const selector=get('paws-sector');
  selector.value=free?.sector ?? -1;
  const boxes=[...get('paws-elements').querySelectorAll('input')];
  for(const box of boxes) box.checked=(free?.enabled ?? elements).includes(box.value);
  const view=createView({get,canInteract,update,effect,pulse});
  function openCampaign(n,reset=false){
    if(reset || !playable(data.boards[n])) data.boards[n]=campaignBoard(n);
    start(data.boards[n]);
  }
  function openFree(size,fresh,seed,options){
    if(fresh || !playable(data.free)){
      const {enabled,sector}=options ?? data.free ?? {};
      data.free=create(size,seed ?? freshSeed(data.free?.seed),enabled,0,sector);
    }
    start(data.free);
  }
  function start(next){
    state=next;
    earned=0;
    lastSave=performance.now();
    if(window.scrollY) window.scrollTo(0,0);
    shell.showBoard();
    view.start(state);
    render();
    save();
  }
  function effect(name){
    if(name==='bounce') {
      if(state.y>0) audio?.place?.();
      return;
    }
    if(settings.vibration) haptics.pulse(16);
    if(name==='spring' || name==='trampoline' || name==='flight') audio?.timeBonus?.();
    else if(name==='break') audio?.shift?.();
    else audio?.match?.(state.charge+1);
  }
  function pulse(){
    if(canInteract() && usePulse(state)){
      audio?.arrowRelease?.(false);
      syncPulse();
    }
  }
  function syncPulse(){
    pulseReady=state.pulse===0;
    get('paws-pulse').disabled=!pulseReady || !canInteract();
  }
  function syncHeight(){
    lastHeight=height(state);
    const zone=get('paws-zone'),name=t(sectors[sectorIndex(state)].name);
    if(zone.textContent!==name) zone.textContent=name;
    if(state.size) shell.progress('height',lastHeight,state.size);
    else {
      shell.updateRecord(lastHeight);
      get('height-count').textContent=format(lastHeight);
    }
  }
  function update(now){
    if(lastHeight!==height(state)) syncHeight();
    if(pulseReady!==(state.pulse===0)) syncPulse();
    if(state.won || state.lost){
      if(state.won) effect('finish');
      if(state.level){
        delete data.boards[state.level];
        if(state.won){
          data.completed=Math.max(data.completed,state.level);
          earned=stars.finish(state.level,state);
        }
      }
      render();
      save();
    } else if(now-lastSave>2000){
      lastSave=now;
      save();
    }
  }
  function render(){
    if(!state) return;
    const status=t(currentAltitude,{height:height(state)});
    shell.render({status,seed:state.seed,earned,won:state.won,loss:losses[state.lost]});
    get('height-progress').hidden=!state.size;
    get('game-result').hidden=!(state.won || state.lost);
    get('game-result').textContent=status;
    syncHeight();
    syncPulse();
    view.sync();
  }
  window.addEventListener('pagehide',save);
  return {
    open:shell.open,back:shell.back,save,
    setPaused(paused){render();if(paused) save();},
    refreshLanguage(){shell.refreshLanguage();render();},
    dispose(){
      window.removeEventListener('pagehide',save);
      view.dispose();
      shell.dispose();
    }
  };
}
