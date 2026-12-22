import {campaignLength,lastOpenLevel} from './campaign.js';
import {gameMarkup,winterScenes} from './game-markup.js';
import {showDialog} from './dialogs.js';
import {bindLevelTasks} from './level-tasks.js';
import {bindTabs} from './preferences.js';
import {showLevelMap} from './level-map.js';
import {bindVictory} from './victory.js';

// All games use the same launch, pause and board lifecycle. Only game rules
// and the contents of the play surface, objectives and controls vary.
export function bindGameShell(context, options) {
  const {root,settings,audio,pause,exit,openSettings,localize} = context;
  const {markup,t,scenes=winterScenes,stars,completedLevels,range,sizeText,free,preferredMode,openCampaign,openFree,restart,hasMoves} = options;
  if (scenes.reduce((sum,scene)=>sum+scene.x.length,0)!==campaignLength) {
    throw new RangeError('Map must cover the entire campaign');
  }
  const sizes=range.open;
  const lastLevel=options.campaignLimit ?? lastOpenLevel;
  const lockedLevels=`${lastLevel+1}–${campaignLength}`;
  const currentLevel=()=>Math.min(lastLevel,completedLevels()+1);
  const available=level=>Number.isInteger(level) && level>=1 && level<=currentLevel();
  const locked=range.locked;
  const sizeLock=locked.length ? sizeText(locked[0])+' – '+sizeText(locked.at(-1)) : '';
  root.innerHTML = gameMarkup({...markup,sizeLock});
  root.querySelector('#game-description').textContent = context.description;
  const refreshLanguage = localize(root);
  const get = id => root.querySelector('#'+id);
  const favoriteButtons = [get('launch-favorite'),get('menu-favorite')];
  function syncFavorites() {
    for (const button of favoriteButtons) button.setAttribute('aria-pressed', String(context.isFavorite()));
  }
  for (const button of favoriteButtons) button.onclick = () => {
    context.setFavorite(!context.isFavorite());
    syncFavorites();
  };
  syncFavorites();
  const announcement=get('game-announcement');
  function announce(status){
    const text=t(status);
    if(announcement.textContent!==text) announcement.textContent=text;
  }
  const tasks = bindLevelTasks(root);
  const overlay=get('overlay');
  const victory = bindVictory(overlay,get('victory-stars'),t);
  // Chrome can dispatch the winning board tap's click to a newly visible button.
  let pressedAction;
  overlay.onpointerdown=event=>{pressedAction=event.target.closest('button');};
  overlay.onpointercancel=()=>{pressedAction=null;};
  overlay.addEventListener('click',event=>{
    if (event.detail && event.target.closest('button')!==pressedAction) event.stopPropagation();
    pressedAction=null;
  },true);
  let mode, level, size, won, loss, finishing, lossPlayed = false, winRecorded = false;
  const canInteract = () => !get('game').hidden && !pause.paused && !won && !loss && !finishing;

  function showBoard() {
    winRecorded = false;
    document.getElementById('menu').hidden=true;
    get('game').hidden=false;
    lossPlayed = false;
    audio?.stopJingles?.();
    victory.reset();
    tasks.reset(mode==='free' || level>3);
  }

  function progress(id,value,total) {
    const meter = get(id+'-progress');
    meter.max = total;
    meter.value = value;
    get(id+'-count').textContent = value+' / '+total;
    get(id+'-task').dataset.state = value===total ? 'done' : 'active';
  }

  function render(state) {
    const {earned,status,seed} = state;
    const stateAudio = state.audio ?? audio;
    won = state.won;
    loss = state.loss;
    finishing = !!state.finishing;
    // A solved board may still be playing its final animation when the user leaves.
    if (!winRecorded && !loss && (won || finishing)) {
      winRecorded = true;
      context.recordWin();
    }
    get('new-free').hidden = mode !== 'free';
    get('seed-note').textContent = mode==='free' ? [t(options.seedLabel,{seed,size}),state.freeDetail].filter(Boolean).join(' · ') : '';
    get('level-label').textContent = t(mode==='campaign' ? 'Рівень' : 'Вільна гра');
    get('level-count').textContent = mode==='campaign' ? `${level} / ${campaignLength}` : options.freeReadout?.(size) ?? sizeText(size);
    announce(status);
    get('overlay').hidden = !won && !loss && (!pause.paused || pause.has('menu') || pause.has('settings') || pause.has('controls'));
    if (won && !pause.paused) victory.show(earned,settings.sound ? stateAudio : undefined);
    if (loss && !pause.paused && !lossPlayed) {
      lossPlayed = true;
      if (settings.sound) stateAudio?.loss?.();
    } else if (!loss) {
      lossPlayed = false;
    }
    const final = mode==='campaign' && level===lastLevel;
    get('victory-lock').hidden = !(won && final);
    if(won && final) get('locked-range').textContent=t('Рівні {range}',{range:lockedLevels});
    get('overlay-title').textContent = won ? t(final ? 'Доступні рівні пройдено!' : options.winTitle) : t('Гру призупинено');
    get('resume').textContent = won ? t(mode==='free' ? 'Нова головоломка' : final ? 'До списку ігор' : 'Наступний рівень') : t('Продовжити');
    if(loss) {
      get('overlay-title').textContent=t(loss);
      get('resume').textContent=t('Почати заново');
    }
    get('loss-exit').hidden=!loss;
    get('replay-level').hidden=!won;
    get('replay-level').disabled=pause.paused;
    get('resume').disabled = pause.paused || !(won || loss);
    get('resume').hidden = !(won || loss);
    get('pause').disabled = finishing || won || !!loss;
    const showControls = settings.controls==='screen' ||
      (settings.controls!=='menu' && (mode==='free' || level<=3));
    get('controls-help').hidden = !showControls;
    get('menu-controls').hidden = showControls;
    get('controls-help').disabled = finishing || won || !!loss;
    get('hint').disabled = !canInteract();
    tasks.setRunning(canInteract());
  }

  function campaignBoard(n) {
    if(!available(n)) return;
    mode='campaign';
    level=n;
    openCampaign(n);
  }
  function freeBoard(n,fresh,seed,settings) {
    if(!range.allows(n)) return;
    mode='free';
    size=n;
    openFree(n,fresh,seed,settings);
  }

  let selectedSize=range.allows(free?.size) ? free.size : sizes[0];
  const sizePicker=get('size-picker');
  const sizeGrid=get('size-grid');
  function selectSize(size) {
    selectedSize=size;
    get('size-value').textContent=sizeText(size,true);
    for (const option of sizeGrid.children) {
      option.setAttribute('aria-pressed',String(Number(option.value)===size));
    }
  }
  for (const size of sizes) {
    const option=document.createElement('button');
    option.type='button';
    option.value=size;
    option.textContent=sizeText(size);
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
    get('replace-title').textContent=createNew ? t(options.replaceTitle) : t("Почати рівень заново?");
    const confirm=get('confirm-replace');
    confirm.textContent=createNew ? t("Створити") : t("Почати заново");
    confirm.onclick=()=>{
      replaceBoard.close();
      action();
    };
    showDialog(replaceBoard);
  }
  let selectedMode;
  const modeTabs=launch.querySelector('[role=tablist]');
  const selectMode = bindTabs(modeTabs, value => {
    selectedMode=value;
    const isFree=value==='free';
    get('seed-input').disabled=!isFree;
    get('resume-free').hidden=!!mode || !isFree || !free || free.finished;
    get('resume-free').disabled=!range.allows(free?.size);
    if (free) get('resume-free-label').textContent=[t(markup.resumeLabel),sizeText(free.size),free.detail].filter(Boolean).join(' · ');
    get('campaign-note').textContent=t("Пройдено {count} з {total}",{count:Math.min(completedLevels(),lastLevel),total:campaignLength});
    get('start-mode').textContent=isFree
      ? t(options.createTitle)
      : t("Грати · рівень {level}",{level:currentLevel()});
  });
  const levelMap=get('level-map');
  const lockedLevel=get('locked-level');
  function explainLock(level) {
    audio?.lockTick?.();
    const current=currentLevel();
    const message = level>lastLevel
      ? t('Тут стежка ще засніжена! Рівні {range} поки недоступні в цій версії гри.',{range:lockedLevels})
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
  const openMap=()=>showLevelMap(levelMap,{
    scenes, best:stars.best, completed:completedLevels(), current:currentLevel(), available, play:startMode, explainLock, t
  });
  get('choose-level').onclick=openMap;
  function open(){
    get('seed-input').value='';
    selectMode(preferredMode);
    showDialog(launch);
    launchForm.querySelector('[aria-selected=true]').focus();
  }
  launch.onclose=()=>{if(!mode)exit();};
  launchForm.onsubmit=event=>{
    event.preventDefault();
    if (selectedMode==='free' && (mode==='free' ? hasMoves() : free?.hasMoves && !free.finished)) {
      confirmReplacement(true,startMode);
    } else {
      startMode();
    }
  };
  function startMode(target=currentLevel()) {
    launch.close();
    if (menu.open) closeMenu();
    if (selectedMode==='free') {
      freeBoard(selectedSize,true,seedInput.value==='' ? undefined : seedInput.valueAsNumber,options.readFreeOptions?.());
    } else campaignBoard(target);
    get('pause').focus();
  }
  get('resume-free').onclick=()=>{
    launch.close();
    freeBoard(free.size,false);
    get('pause').focus();
  };
  const menu=get('tools');
  const controls=get('controls-dialog');
  const guideTabs = controls.querySelector('[role=tablist]');
  const selectGuideTab = guideTabs && bindTabs(guideTabs);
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
  get('menu-choose-level').onclick=()=>{
    if (mode==='campaign') return openMap();
    selectMode('free');
    selectSize(size);
    seedInput.value='';
    showSeedError(false);
    modeTabs.hidden=true;
    get('launch-title').textContent=t('Генерація рівня');
    showDialog(launch);
    get('free-size').focus();
  };
  get('controls-help').onclick=get('menu-controls').onclick=()=>{
    if (!menu.open && !canInteract()) return;
    selectGuideTab?.('0');
    showDialog(controls);
    pause.set('controls',true);
  };
  controls.onclose=()=>pause.set('controls',controls.open);
  get('leave').onclick=()=>{closeMenu();exit();};
  get('game-settings').onclick=openSettings;
  get('loss-exit').onclick=exit;
  get('replay-level').onclick=()=>{
    if (!won || pause.paused) return;
    restart();
    get('pause').focus();
  };
  get('resume').onclick=()=>{
    if(loss && !pause.paused) return restart();
    if (!won || pause.paused) return;
    if (mode==='free') freeBoard(size,true);
    else if (level===lastLevel) exit();
    else campaignBoard(level+1);
  };
  get('hint').onclick=()=>{if (canInteract()) options.hint();};
  function replaceFromMenu(createNew) {
    const replace=()=>{
      closeMenu();
      if (createNew) freeBoard(size,true);
      else restart();
    };
    if (hasMoves()) confirmReplacement(createNew,replace);
    else replace();
  }
  get('restart').onclick=()=>replaceFromMenu(false);
  get('new-free').onclick=()=>replaceFromMenu(true);
  function back() {
    if (!mode) return false;
    if (won || loss || finishing) exit();
    else get('pause').click();
    return true;
  }
  function dispose() {
    lossPlayed = false;
    audio?.stopJingles?.();
    victory.reset();
    tasks.dispose();
    launch.onclose=menu.onclose=controls.onclose=null;
    for (const dialog of root.querySelectorAll('dialog[open]')) dialog.close();
    pause.set('controls',false);
  }
  return {open,back,showBoard,render,progress,announce,refreshLanguage,dispose,canInteract,get};
}
