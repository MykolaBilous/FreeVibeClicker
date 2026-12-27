import {bindGameShell} from './game-shell.js';
import {campaignStars} from './campaign-stars.js';
import {campaignBoard} from './campaign.js';
import {progressTask} from './game-markup.js';
import {actionIcons} from './game-icons.js';
import {translator} from './locale.js';
import {freshSeed} from '../random.js';

// Adapter for single-canvas games. Views report discrete state changes;
// animation frames never have to rebuild the HUD or write storage.
export function canvasSession(context, game) {
  const {storage,audio,haptics,settings} = context;
  const {model,id,title,resources} = game;
  const t = translator(resources);
  const campaign = storage.read() ?? {completed:0,boards:{}};
  model.migrate?.(campaign);
  const stars = campaignStars(campaign,model.score);
  let pendingSave;
  function save(){
    clearTimeout(pendingSave);
    pendingSave=undefined;
    storage.write(campaign);
  }
  const won = s => {
    const [value,total] = model.progress(s);
    return value===total;
  };
  const lost = model.lost ?? (s=>s.lives===0);
  const finished = s => won(s) || lost(s);
  const playable = s => s?.generator===(model.generator ?? 1) && model.range.allows(s.size) &&
    (!model.canResume || model.canResume(s)) && !finished(s);
  const free = campaign.free;
  const freeRun = !!model.createFree;
  const freeBest = () => t('Рекорд {best}',{best:campaign.records?.endless ?? 0});
  const record=game.endlessRecord;
  const scoringRun=()=>record && campaign.preferredMode==='record';
  let level, state, earned, reviewing;
  const shell = bindGameShell(context,{
    t,stars,range:model.range,sizeText:game.sizeText ?? String,
    freeReadout:freeRun ? freeBest : undefined,
    endless:record && {
      description:record.description,bestKey:'recordPoints',
      format:points=>t(record.unit,{points}),value:board=>playable(board)?board.points:0
    },
    markup:{
      title, sizeLabel:game.sizeLabel, resumeLabel:freeRun ? 'Продовжити' : 'Продовжити збережену гру',
      levelDetail:record ? '<span id="run-score" hidden></span>' : '',
      freeRun, freeFields:game.freeFields ?? (game.freeDescription ? `<p id="free-description">${game.freeDescription}</p>` : ''),
      surface:`<div class="play-area" id="${id}-area"><canvas id="${id}-board" aria-label="${title}"></canvas></div>`,
      actions:game.actions ?? '',controls:game.controls,showResult:!!game.result,newFree:game.newFree,
      tasks:progressTask('goal',game.goal,game.icon)+
        `<li class="level-task" id="rating-task"><span class="task-mark">${actionIcons.stars}</span>
        <span class="task-body task-title">${game.rating}</span><span class="task-count" id="rating-count"></span></li>`
    },
    completedLevels:()=>campaign.completed,
    winDuration:game.reviewWin ? 0 : undefined,
    endFrame:progress=>view.endFrame?.(progress),
    saveData:campaign,
    resumeMoving:game.live ? render : undefined,
    openRecord(run){
      level=null;
      if(!playable(run.board)) run.board=model.recordBoard?.(run) ?? model.create(run.size,run.seed);
      start(run.board);
    },
    free:free && {size:free.size,finished:!playable(free),hasMoves:!!free.moves},
    seedLabel:'Сід: {seed}',createTitle:freeRun ? game.newFree : 'Створити нову гру',replaceTitle:'Створити нову гру?',
    winTitle:game.win,
    openCampaign,openFree,readFreeOptions:game.readFreeOptions,hasMoves:()=>!!state.moves,
    restart:()=>level ? openCampaign(level,true) : openFree(state.size,true,state.seed,state.options),
    hint(){
      if (view.hint()!==false) change('hint');
    }
  });
  const canvas = shell.get(id+'-board');
  const canReview=()=>reviewing && !context.pause.paused;
  function finishReview(){
    if(!canReview()) return;
    reviewing=false;
    render();
  }
  const sound = cue => audio?.[cue]?.();
  const view = game.view({canvas,get:shell.get,canInteract:shell.canInteract,change,update,sound,campaign,save,
    canReview,finishReview});
  const observer = new ResizeObserver(()=>{
    if(!state) return;
    view.resize();
    shell.announce(view.status());
  });
  observer.observe(canvas);

  function updateScore(){
    shell.updateRecord(state.points);
    const node=shell.get('run-score');
    const text=t(record.score,{points:state.points});
    if(node.textContent!==text) node.textContent=text;
    return text;
  }

  function render() {
    if (!state) return;
    if(record) shell.get('run-score').hidden=!scoringRun();
    if(scoringRun()){
      const result=shell.get('game-result');
      result.textContent=updateScore();
      result.hidden=!finished(state);
    }else if(game.result && campaign.preferredMode!=='record'){
      const key=level ? 'level-'+level : state.endless ? 'endless' : 'free-'+state.size;
      const records=campaign.records ??= {};
      records[key]=Math.max(records[key] ?? 0,state.points);
      const result=shell.get('game-result');
      result.textContent=t(game.result,{points:state.points,best:records[key]});
      result.hidden=!finished(state);
    }
    shell.render({won:won(state),earned,reviewing,loss:lost(state) && game.loss,
      seed:state.seed,status:view.status()});
    if(!state.endless){
      shell.progress('goal',...model.progress(state));
      const limit=model.limit(state);
      shell.get('rating-count').textContent = model.cost(state)+(limit==null ? '' : ' / '+limit);
    }
    view.sync();
  }

  function feedback(effect,cue=effect) {
    if (effect) {
      if(cue) sound(cue);
      if (settings.vibration) haptics.pulse(effect==='match' ? 22 : 8);
    }
  }

  // Real-time collisions can arrive on adjacent frames. Keep the canvas live
  // and checkpoint bursts together. Pause, pagehide and results save immediately.
  let lastFeedback=-Infinity;
  function update(effect,cue) {
    if(finished(state)) return change(effect,cue);
    const now=performance.now();
    if(effect && now-lastFeedback>=80){
      feedback(effect,cue);
      lastFeedback=now;
    }
    if(scoringRun()){
      updateScore();
    }else if(state.endless){
      if(state.points>campaign.records.endless){
        campaign.records.endless=state.points;
        shell.get('level-count').textContent=freeBest();
      }
    }else{
      const [value,total]=model.progress(state);
      if(shell.get('goal-progress').value!==value) shell.progress('goal',value,total);
    }
    shell.announce(view.status());
    view.sync();
    pendingSave??=setTimeout(save,1000);
  }

  function change(effect,cue) {
    feedback(effect,cue);
    reviewing=game.reviewWin && won(state);
    if (level && finished(state)) {
      if (won(state)) {
        earned = stars.finish(level,state);
        campaign.completed = Math.max(level,campaign.completed);
      }
      delete campaign.boards[level];
    }
    render();
    save();
  }

  function openCampaign(n,reset=false) {
    level = n;
    if (reset || !playable(campaign.boards[n])) {
      campaign.boards[n] = campaignBoard(model,n);
    }
    start(campaign.boards[n]);
  }

  function openFree(size,fresh,seed,options) {
    level = null;
    if (fresh || !playable(campaign.free)) {
      seed ??= freshSeed(campaign.free?.seed);
      // Quick retries reuse the active run's choices, even if the player
      // explored different options in the launcher before resuming.
      campaign.free=freeRun ? model.createFree(seed,options ?? campaign.free,campaign.completed)
        : model.create(size,seed,undefined,options);
    }
    start(campaign.free);
  }

  function start(record) {
    state = record;
    reviewing=false;
    earned = 0;
    // Reset the WebView scroll offset while the long catalog still occupies
    // the document, before switching to the fixed full-screen canvas.
    if(window.scrollY) window.scrollTo(0,0);
    shell.showBoard();
    view.start(state);
    render();
    save();
  }

  window.addEventListener('pagehide',save);
  return {
    open:shell.open,save,
    back(){
      if(!reviewing) return shell.back();
      finishReview();
      return true;
    },
    setPaused(paused){render(); if (paused) save();},
    refreshLanguage(){shell.refreshLanguage(); render();},
    dispose(){
      clearTimeout(pendingSave);
      window.removeEventListener('pagehide',save);
      observer.disconnect();
      view.dispose?.();
      shell.dispose();
    }
  };
}

// Keep logical coordinates independent of the device pixel ratio.
export function fit(canvas,w,h) {
  const scale=Math.min(devicePixelRatio,2);
  canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale));
  canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale));
  const ctx=canvas.getContext('2d');
  const unit=Math.min(canvas.width/w,canvas.height/h);
  const x=(canvas.width-unit*w)/2, y=(canvas.height-unit*h)/2;
  ctx.setTransform(unit,0,0,unit,x,y);
  return {ctx,point(event,rect=canvas.getBoundingClientRect()){
    return [((event.clientX-rect.left)*canvas.width/rect.width-x)/unit,
      ((event.clientY-rect.top)*canvas.height/rect.height-y)/unit];
  }};
}

export function bitmap(url,draw){
  const image=new Image();
  image.onload=draw;
  image.src=url;
  return image;
}
