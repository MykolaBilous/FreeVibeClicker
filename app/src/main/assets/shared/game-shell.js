import {campaignLength,lastOpenLevel} from './campaign.js';
import {gameMarkup,winterScenes} from './game-markup.js';
import {showDialog} from './dialogs.js';
import {bindLevelTasks} from './level-tasks.js';
import {bindTabs} from './preferences.js';
import {showLevelMap} from './level-map.js';
import {bindFinale,bindVictory} from './victory.js';
import {nextRound,validRun,recordClock} from './record-run.js';
import {typewriter} from './typewriter.js';
import {rewardText} from '../winter/icons.js';

// All games use the same launch, pause and board lifecycle. Only game rules
// and the contents of the play surface, objectives and controls vary.
export function bindGameShell(context, options) {
  const {root,settings,audio,pause,exit,openSettings,localize} = context;
  const {markup,t,scenes=winterScenes,stars,completedLevels,range,sizeText,free,saveData,openCampaign,openFree,restart,hasMoves} = options;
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
  let latestState;
  const finale=bindFinale(overlay.parentElement,options,()=>render(latestState));
  // Chrome can dispatch the winning board tap's click to a newly visible button.
  let pressedAction;
  overlay.onpointerdown=event=>{pressedAction=event.target.closest('button');};
  overlay.onpointercancel=()=>{pressedAction=null;};
  overlay.addEventListener('click',event=>{
    if (event.detail && event.target.closest('button')!==pressedAction) event.stopPropagation();
    pressedAction=null;
  },true);
  let mode, level, size, won, loss, finishing, lossPlayed = false, winRecorded = false;
  const clock=recordClock(get,t,pause,()=>recordRound(),options.resumeMoving);
  const canInteract = () => !get('game').hidden && !pause.paused && !clock.waiting && !won && !loss && !finishing;
  const endless = options.endless;
  const recordSizes=endless ? [0] : range.record ?? sizes;
  if(!validRun(saveData.recordRun,recordSizes)) delete saveData.recordRun;
  let streak=0, previousBest;
  const bestKey=endless?.bestKey ?? 'recordBest';
  const best = () => saveData[bestKey] ?? 0;
  const bestText = () => endless ? endless.format(best()) : t('Перемог поспіль — {count}', {count:best()});
  function recordRound(reset=false) {
    mode='record';
    previousBest=best();
    if(reset || !saveData.recordRun) saveData.recordRun=nextRound(recordSizes);
    const run=saveData.recordRun;
    streak=run.streak;
    clock.start(!!run.board);
    options.openRecord(run);
    get('pause').focus();
  }
  function updateRecord(value) {
    if (mode!=='record' || value<=best()) return;
    saveData[bestKey]=value;
    if (endless) get('level-count').textContent=t('Рекорд {best}',{best:endless.format(value)});
  }

  function showBoard() {
    winRecorded = false;
    get('win-reward').hidden=true;
    saveData.preferredMode=mode;
    document.getElementById('menu').hidden=true;
    get('game').hidden=false;
    lossPlayed = false;
    audio?.stopJingles?.();
    finale.reset();
    victory.reset();
    tasks.reset(mode!=='campaign' || level>3,markup.freeRun && (mode==='free' || mode==='record' && !!endless));
  }

  function progress(id,value,total) {
    const meter = get(id+'-progress');
    meter.max = total;
    meter.value = value;
    get(id+'-count').textContent = value+' / '+total;
    get(id+'-task').dataset.state = value===total ? 'done' : 'active';
  }

  function render(state) {
    latestState=state;
    const {earned,status,seed} = state;
    const stateAudio = state.audio ?? audio;
    won = state.won;
    loss = state.loss;
    finishing = !!state.finishing;
    const ended=won || loss || finishing;
    // A win is recorded immediately, even while the player inspects the board.
    const ready=ended && !state.reviewing && finale.ready(!!loss,pause.paused) && !finishing;
    const record=mode==='record';
    if(record){
      if(loss) delete saveData.recordRun;
      clock.sync(ready && won,ended);
    }
    // A solved board may still be playing its final animation when the user leaves.
    if (!winRecorded && !loss && (won || finishing)) {
      winRecorded = true;
      if (record && !endless) {
        saveData.recordRun=nextRound(recordSizes,saveData.recordRun);
        streak=saveData.recordRun.streak;
        updateRecord(streak);
      }
      const grant=context.recordWin(mode==='campaign'?level:null,earned);
      if (grant) {
        get('win-reward').innerHTML=rewardText(grant);
        get('win-reward').hidden=false;
      }
    }
    const freeRun = mode==='free' && markup.freeRun;
    get('new-free').hidden = mode !== 'free';
    get('menu-choose-level').hidden=record || freeRun;
    get('restart').querySelector('span').textContent=t(record ? 'Нова спроба' : freeRun ? 'Почати заново' : 'Почати рівень заново');
    get('seed-note').textContent = mode==='free' ? [t(options.seedLabel,{seed,size}),state.freeDetail].filter(Boolean).join(' · ') : '';
    if(record){
      const round=winRecorded ? streak : streak+1;
      get('level-label').textContent=endless ? t('Рекордна гра') : t('Раунд {round}',{round});
      get('level-count').textContent=t('Рекорд {best}',{best:endless ? endless.format(best()) : best()});
    } else {
      get('level-label').textContent=t(mode==='campaign' ? 'Рівень' : freeRun ? 'Вільний забіг' : 'Конструктор');
      get('level-count').textContent=mode==='campaign' ? `${level} / ${campaignLength}` : options.freeReadout?.(size) ?? sizeText(size);
    }
    announce(status);
    overlay.hidden = ended ? !ready : !pause.paused || pause.has('menu') || pause.has('settings') || pause.has('controls');
    if (ready && won && !pause.paused) victory.show(earned,settings.sound ? stateAudio : undefined);
    if (ready && loss && !pause.paused && !lossPlayed) {
      lossPlayed = true;
      if (settings.sound) stateAudio?.loss?.();
    } else if (!loss) {
      lossPlayed = false;
    }
    const final = mode==='campaign' && level===lastLevel;
    get('victory-lock').hidden = !(won && final && lastLevel<campaignLength);
    if(!get('victory-lock').hidden) get('locked-range').textContent=t('Рівні {range}',{range:lockedLevels});
    const finalTitle=lastLevel===campaignLength ? 'Кампанію пройдено!' : 'Доступні рівні пройдено!';
    get('overlay-title').textContent = won ? t(final ? finalTitle : options.winTitle) : t('Гру призупинено');
    const newFree=markup.newFree ?? 'Нова головоломка';
    get('resume').textContent = won ? t(mode==='free' ? newFree : final ? 'До списку ігор' : 'Наступний рівень') : t('Продовжити');
    if(loss) {
      get('overlay-title').textContent=t(loss);
      get('resume').textContent=t('Почати заново');
    }
    get('record-result').hidden=!record || !(won || loss);
    if(record) {
      const improved=best()>previousBest;
      get('record-result').textContent=endless
        ? improved ? t('Новий рекорд!') : t('Рекорд {best}',{best:bestText()})
        : t(improved ? 'Серія {score} · Новий рекорд!' : 'Серія {score} · Рекорд {best}',{score:streak,best:best()});
      get('resume').textContent=t(loss ? 'Нова спроба' : 'Грати зараз');
    }
    get('loss-exit').hidden=!loss && !(won && record);
    get('replay-level').hidden=!won || record;
    get('replay-level').disabled=get('resume').disabled=pause.paused || !ready;
    get('resume').hidden = !(won || loss);
    get('pause').disabled = finishing || won || !!loss;
    const showControls = settings.controls==='screen' ||
      (settings.controls!=='menu' && (mode!=='campaign' || level<=3));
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
    const run = mode==='record' || (selectedMode==='free' && markup.freeRun);
    get('replace-title').textContent=run ? t('Почати нову спробу?') : createNew ? t(options.replaceTitle) : t("Почати рівень заново?");
    get('replace-note').textContent=t(run ? 'Поточна спроба завершиться. Рекорд збережеться.' : 'Зроблені ходи буде втрачено.');
    const confirm=get('confirm-replace');
    confirm.textContent=createNew ? t(run ? markup.newFree : "Створити") : t("Почати заново");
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
    if (free) get('resume-free-label').textContent=[t(markup.resumeLabel),markup.freeRun ? t(options.seedLabel,saveData.free) : sizeText(free.size),free.detail].filter(Boolean).join(' · ');
    get('campaign-note').textContent=t("Пройдено {count} з {total}",{count:Math.min(completedLevels(),lastLevel),total:campaignLength});
    get('record-best').textContent=bestText();
    get('record-description').textContent=t(endless?.description ?? 'Вигравай раунди з різними завданнями. Після виходу можна продовжити серію. Поразка завершує її.');
    const run=saveData.recordRun;
    const playRecord=!run ? t('Грати') : endless
      ? t('Продовжити · {value}',{value:endless.format(endless.value(run.board))})
      : t('Продовжити · раунд {round}',{round:run.streak+1});
    get('start-mode').textContent=value==='record' ? playRecord : isFree
      ? t(options.createTitle)
      : t("Грати · рівень {level}",{level:currentLevel()});
  });
  const levelMap=get('level-map');
  const lockedLevel=get('locked-level');
  let lockText;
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
    lockText?.stop();
    lockText=typewriter(get('guide-words'),get('guide-rest'),message);
    lockedLevel.querySelector('.guide-row').onclick=lockText.finish;
    lockedLevel.onclose=lockText.stop;
    showDialog(lockedLevel);
  }
  const openMap=()=>showLevelMap(levelMap,{
    scenes, best:stars.best, completed:completedLevels(), current:currentLevel(), available, play:startMode, explainLock, t
  });
  get('choose-level').onclick=openMap;
  function open(){
    get('seed-input').value='';
    selectMode(saveData.preferredMode);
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
    if (selectedMode==='record') return recordRound();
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
  const exitDialog=get('record-exit');
  function requestExit(){
    if(mode!=='record') return exit();
    pause.set('record-exit',true);
    const notice=context.storage.failed
      ? 'Не вдалося зберегти гру на пристрої. Після закриття застосунку можна втратити прогрес і рекорд.'
      : loss ? 'Спроба завершена. Особистий рекорд збережено на цьому пристрої.'
      : 'Ти зможеш продовжити з цього місця. Якщо очистити дані гри, можна втратити прогрес і рекорд.';
    get('exit-note').textContent=t(notice);
    showDialog(exitDialog);
  }
  exitDialog.onclose=()=>pause.set('record-exit',exitDialog.open);
  get('confirm-exit').onclick=exit;
  get('leave').onclick=requestExit;
  get('game-settings').onclick=openSettings;
  get('loss-exit').onclick=requestExit;
  get('replay-level').onclick=()=>{
    if (!won || pause.paused) return;
    restart();
    get('pause').focus();
  };
  get('resume').onclick=()=>{
    if(mode==='record' && !pause.paused && (won || loss)) return recordRound(!!loss);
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
      if (mode==='record') recordRound(true);
      else if (createNew) freeBoard(size,true);
      else restart();
    };
    if (hasMoves() || mode==='record') confirmReplacement(createNew,replace);
    else replace();
  }
  get('restart').onclick=()=>replaceFromMenu(false);
  get('new-free').onclick=()=>replaceFromMenu(true);
  function back() {
    if (!mode) return false;
    if (won || loss || finishing) requestExit();
    else get('pause').click();
    return true;
  }
  function dispose() {
    lockText?.stop();
    clock.dispose();
    finale.reset();
    lossPlayed = false;
    audio?.stopJingles?.();
    victory.reset();
    tasks.dispose();
    launch.onclose=menu.onclose=controls.onclose=exitDialog.onclose=null;
    for (const dialog of root.querySelectorAll('dialog[open]')) dialog.close();
    pause.set('controls',false);
    pause.set('record-exit',false);
  }
  return {open,back,showBoard,render,progress,announce,refreshLanguage,dispose,canInteract,get,updateRecord};
}
