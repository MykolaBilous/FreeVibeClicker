import {translator} from '../../shared/locale.js';
import {campaignStars} from '../../shared/campaign-stars.js';
import {bindGameShell} from '../../shared/game-shell.js';
import {campaignLength} from '../../shared/campaign.js';
import {icons} from './art.js';
import {chapters, hazard} from './adventure.js';
import {menuIcon, progressTask} from '../../shared/game-markup.js';
import {freshSeed} from '../../random.js';
import {bastionEnglish} from './locales.js';
import {bastionView} from './view.js';
import {createFeedback} from './effects.js';
import {
  ARENA_THEMES,
  challenges,
  dangerProgress,
  bastionRange,
  chargeGoal,
  powerFor,
  togglePower,
  campaignBoard,
  canContinue,
  freeBoard,
  getTrack,
  hintFor,
  score,
  shootShell,
  stepGame,
  swapColors,
  tierForSize
} from './model.js';

const t = translator(bastionEnglish);

const hintMessages = {
  swapped: 'Снаряд змінено · стріляй у підсвічену ціль!',
  pop: 'Цей залп підірве групу снарядів!',
  pair: 'Додай снаряд до пари того ж кольору.',
  aim: 'Стріляй із гармати у підсвічену ділянку колони.'
};

const arenaOptionsMarkup = [
  `<option value="auto">За сідом</option>`,
  ...[...ARENA_THEMES, ...challenges].map(arena => `<option value="${arena.id}">${arena.name}</option>`)
].join('');

const powerNames = {blast: 'Вибух', prism: 'Призма', lightning: 'Блискавка',
  laser: 'Лазер', void: 'Чорна діра', rainbow: 'Веселка', reverse: 'Відкат'};
const guide = [
  ['shield','Рухомий щит','Зупиняє постріл. Дочекайся, поки він проїде повз ціль.'],
  ['magnet','Магніт','Притягує снаряд. Орієнтуйся на вигин прицілу.'],
  ['gear','Шестерня','Рухається рейкою й блокує постріли.'],
  ['roots','Колючки','Перекривають постріли, доки не сховаються під землю.'],
  ['warp','Телепорт','Кулі входять у фіолетовий портал і виходять із блакитного.'],
  ['fast','Прискорення','На цій ділянці колона рухається швидше.'],
  ['slow','Сповільнення','На цій ділянці колона рухається повільніше.'],
  ['armor','Броня','Перший постріл розбиває броню.'],
  ['ice','Крига','Зніми лід пострілом або вибухом поруч.'],
  ['bomb','Бомба','Підриває сусідні кулі.'],
  ['clock','Годинник','Зупиняє колону на 4 секунди.'],
  ['treasure','Скарб','Дає повний заряд і два додаткові залпи на три зірки.'],
  ['shift','Хамелеон','Змінює колір кожні 5 секунд.'],
  ['curse','Прокляття','Прискорює колону до знищення кулі.'],
  ['lightning','Блискавка','Перестрибує між шістьма цілями.'],
  ['laser','Лазер','Пробиває кілька рядів по прямій.'],
  ['void','Чорна діра','Поглинає кулі навколо місця влучання.'],
  ['rainbow','Веселка','Прибирає групу кольору цілі.'],
  ['reverse','Відкат','Відкидає колону назад.'],
  ['blast','Вибух','Підриває ціль і до чотирьох сусідніх куль.'],
  ['prism','Призма','Прибирає з обох доріжок усі кулі кольору цілі.'],
];
function spritePosition(i,cols) {
  return (i%cols)*100/(cols-1) + '% ' + Math.floor(i/cols)*100/(cols-1) + '%';
}
const glossary = guide.map(([key,name,description],i) => {
  const [sheet,cols,index] = i<4 ? ['machines',2,i] : key==='warp' ? ['magic',3,0] : ['medals',4,icons.indexOf(key)];
  return `<dt class="bastion-entry"><i aria-hidden="true" style="background-image:url(games/bastion/${sheet}.webp);background-size:${cols*100}%;background-position:${spritePosition(index,cols)}"></i><span>${name}</span></dt><dd>${description}</dd>`;
}).join('');
const markup = {
  title: 'Кольоровий бастіон',
  sizeLabel: 'Снарядів у колоні',
  resumeLabel: 'Продовжити збережений бій',
  levelDetail: '<small id="bastion-theme"></small>',
  freeFields: `<label class="field-row" for="bastion-arena"><span>Рубіж оборони</span><select id="bastion-arena">${arenaOptionsMarkup}</select></label>`,
  surface: '<div id="bastion-area"><canvas id="bastion-board" aria-label="Бій із колоною різнокольорових снарядів навколо вежі з поворотною гарматою"></canvas></div>',
  actions: `<button id="bastion-power" type="button" aria-pressed="false"><i aria-hidden="true"></i><span></span></button>
    <button id="bastion-swap" type="button">${menuIcon('M7 7h11l-3-3m3 3-3 3M17 17H6l3-3m-3 3 3 3')}<span>Змінити снаряд</span></button>`,
  tasks: `${progressTask('shells', 'Знешкодити снаряди', 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-14v8m-4-4h8')}
    <li class="level-task" id="shots-task">
      <span class="task-mark" aria-hidden="true">${menuIcon('m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z')}</span>
      <span class="task-body task-title" id="shots-title"></span>
      <span class="task-count" id="shots-count"></span>
    </li>`,
  controls: `<dl class="control-list">
    <dt>Наведення і залп</dt><dd>Торкнися цілі в колоні або веди пальцем для прицілювання гармати й відпусти, щоб зробити залп.</dd>
    <dt>Перезарядка кольору</dt><dd>Торкнися башти з гарматою, кнопки «Змінити снаряд» або натисни Пробіл на ПК.</dd>
    <dt>Каскадні вибухи</dt><dd>Три й більше однакових снарядів поспіль детонують. Якщо краї розриву одного кольору, передній загін стягується назад у каскадне комбо з відкатом колони.</dd>
    <dt>Мости й тунелі</dt><dd>Під перекриттям кулі захищені від прямого влучання. На подвійній трасі стеж за обома порталами.</dd>
    ${glossary}
    <dt>Битви з босами</dt>
    <dd>Щодесятого рівня знищуй колону, щоб послабити боса біля воріт. Він атакує частіше з кожною з трьох фаз. Перший прорив стримує автоматичний відкат.</dd>
    <dt>Особливі снаряди</dt><dd>Заряд накопичується за знешкоджені кулі. Коли підкріплень немає й лишилося до шести куль кампанії, звичайні постріли теж дають заряд. Торкнися заряду, щоб обрати або скасувати особливий снаряд.</dd>
    <dt>Підказка</dt><dd>Торкнися лампочки, щоб призупинити рух колони й навести гармату на найвигіднішу ціль.</dd>
  </dl>
  <p class="control-note">Не підпусти колону до ядра цитаделі. Вкладися в ліміт залпів на рівні кампанії, щоб здобути три зірки.</p>`
};

export function createSession(context) {
  const {settings, audio, storage, haptics} = context;
  const campaign = storage.read() ?? {completed: 0, boards: {}};
  campaign.boards ??= {};
  const stars = campaignStars(campaign, score);
  const current = () => Math.min(campaignLength, campaign.completed + 1);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const feedback = createFeedback(audio, reduced);

  let level = null;
  let state = null;
  let activeHint = null;
  let hintSwapped = false;
  let lastComboBanner = 0;
  let comboBannerUntil = 0;
  let earned = 0;
  let victoryTimer = null;
  let lastFireAt = 0;
  let lastAutoSaveAt = 0;

  function save() {
    if (level && state && !canContinue(state)) {
      delete campaign.boards[level];
    }
    storage.write(campaign);
  }

  const free = campaign.free;
  const freeFinished = free ? !canContinue(free) : true;
  const arenaTitle = record => t(getTrack(record.trackIndex ?? 0).name);
  const detail = record => `${t(tierForSize(record.size))} · ${arenaTitle(record)}`;

  const shell = bindGameShell(context, {
    markup,
    t,
    stars,
    completedLevels: () => campaign.completed,
    campaignLimit: campaignLength,
    range: bastionRange,
    sizeText: String,
    freeReadout: size => t('{tier} · {size}', {tier: t(tierForSize(size)), size}),
    seedLabel: 'Сід: {seed} · снарядів: {size}',
    createTitle: 'Створити новий рубіж',
    replaceTitle: 'Створити новий рубіж?',
    winTitle: 'Рубіж оборонено!',
    preferredMode: campaign.preferredMode === 'free' ? 'free' : 'campaign',
    free: free && {
      size: free.size,
      detail: detail(free),
      finished: freeFinished,
      hasMoves: (free.shots > 0 || free.cleared > 0) && !freeFinished
    },
    openCampaign,
    openFree,
    hasMoves: () => Boolean(state && (state.shots > 0 || state.cleared > 0)),
    restart: () => (level ? openCampaign(level, true) : openFree(state.size, true, state.seed, {
      arena: state.arenaChoice ?? 'auto',
      generator: state.generator
    })),
    hint() {
      if (!state || state.won || state.lost) return;
      const next = hintFor(state);
      if (!next) return;
      hintSwapped = false;
      if (next.needSwap && swapColors(state)) {
        hintSwapped = true;
      }
      state.aimAngle = next.angle;
      state.hintFrozen = true;
      activeHint = {...next, needSwap: false};
      audio?.hint?.();
      update();
    }
  });

  const {get, canInteract} = shell;
  const powerBtn = get('bastion-power');
  const powerLabel = powerBtn.querySelector('span');
  const swapBtn = get('bastion-swap');
  const arenaSelect = get('bastion-arena');
  const themeReadout = get('bastion-theme');

  if (campaign.freeArena && [...ARENA_THEMES, ...challenges].some(a => a.id === campaign.freeArena)) {
    arenaSelect.value = campaign.freeArena;
  }
  arenaSelect.onchange = () => {
    campaign.freeArena = arenaSelect.value;
    save();
  };

  function clearHint() {
    activeHint = null;
    hintSwapped = false;
    state.hintFrozen = false;
  }

  function handleSwap() {
    if (!canInteract() || !state) return;
    if (!swapColors(state)) return;
    clearHint();
    if (settings.vibration) haptics.pulse(8);
    audio?.shift?.();
    update();
    save();
  }

  function handleShoot(angle) {
    if (!canInteract() || !state) return;
    const now = performance.now();
    if (now - lastFireAt < 110) return;
    const proj = shootShell(state, angle);
    if (!proj) return;
    lastFireAt = now;
    activeHint = null;
    hintSwapped = false;
    if (settings.vibration) haptics.pulse(12);
    if (proj.power) feedback.action('launch',state,proj);
    else audio?.arrowRelease?.(false);
    view.animateCannonFire(angle);
    update();
    save();
  }

  function finishVictoryIfWon() {
    if (!state || !state.won) return;
    if (level) {
      earned = stars.finish(level, {shots: state.shots, par: state.par});
      campaign.completed = Math.max(level, campaign.completed);
      delete campaign.boards[level];
      campaign.level = current();
    }
    if (!reduced.matches) {
      clearTimeout(victoryTimer);
      victoryTimer = setTimeout(() => {
        victoryTimer = null;
        update();
      }, 380);
    }
    save();
  }

  const view = bastionView(get('bastion-area'), get('bastion-board'), {
    feedback,
    canInteract,
    onStep(dt, now) {
      if (!state) return;
      const prevCleared = state.cleared;
      const prevWon = state.won;
      const prevLost = state.lost;
      const prevDanger = isDanger(state);
      const q = state.quest;
      const oldPhase = q?.phase, casting = !!q?.cast, stopped = !!q?.stop, reversing = !!q?.reverse;
      feedback.begin(now);
      const events = stepGame(state, dt, feedback.trigger);
      feedback.update(state, events, oldPhase, casting, state.charge >= chargeGoal(state));

      let needsHudSync = events.length > 0 || oldPhase !== q?.phase ||
        casting !== !!q?.cast || stopped !== !!q?.stop || reversing !== !!q?.reverse ||
        state.cleared !== prevCleared ||
        state.won !== prevWon ||
        state.lost !== prevLost ||
        isDanger(state) !== prevDanger ||
        (lastComboBanner > 0 && now >= comboBannerUntil);

      for (const ev of events) {
        if (ev.type === 'pop') {
          if (settings.vibration) haptics.pulse(ev.combo > 1 ? 30 : 18);
          if (!ev.power && !ev.items.some(item => item.mark)) audio?.match?.(ev.combo);
          if (ev.combo > 1) {
            lastComboBanner = ev.combo;
            comboBannerUntil = now + 1500;
          }
          const badge = ev.combo > 1 ? t('Комбо ×{combo}!', {combo: ev.combo}) : `+${ev.count}`;
          view.spawnPopEffect(ev, badge);
        } else if (ev.type === 'insert') {
          if (settings.vibration) haptics.pulse(8);
          audio?.place?.();
        } else if (ev.type === 'clack') {
          if (!ev.mark) audio?.place?.();
        } else if (ev.type === 'loss') {
          if (settings.vibration) haptics.pulse(45);
          save();
        }
      }

      if (!prevWon && state.won) {
        finishVictoryIfWon();
        needsHudSync = true;
      } else if (events.length > 0) {
        save();
        lastAutoSaveAt = now;
      } else if (now - lastAutoSaveAt > 2500) {
        lastAutoSaveAt = now;
        save();
      }

      if (needsHudSync) {
        if (lastComboBanner > 0 && now >= comboBannerUntil) {
          lastComboBanner = 0;
        }
        syncHud();
      }
    },
    onShoot: handleShoot,
    onSwap: handleSwap,
    onAimChange(angle, switched = false) {
      if (!state) return;
      state.aimAngle = angle;
      if (switched) {
        clearHint();
        feedback.action('switch',state);
        update();
        save();
      }
    }
  });

  swapBtn.onclick = handleSwap;
  powerBtn.onclick = () => {
    if (!canInteract() || !togglePower(state)) return;
    clearHint();
    if (settings.vibration) haptics.pulse(12);
    if (state.powerArmed) feedback.action('arm',state);
    else audio?.shift?.();
    update();
    save();
  };

  function isDanger(s) {
    if (!s || !s.chain.length) return false;
    const track = getTrack(s.trackIndex);
    return dangerProgress(track, s.chain) >= 0.82;
  }

  function statusMessage(won, lost) {
    if (won || lost) return '';
    if (activeHint) {
      if (hintSwapped) return hintMessages.swapped;
      return hintMessages[activeHint.reason] ?? hintMessages.aim;
    }
    if (lastComboBanner > 1 && performance.now() < comboBannerUntil) {
      return t('Комбо ×{combo}!', {combo: lastComboBanner});
    }
    if (isDanger(state)) {
      return 'Тривога: колона біля брами цитаделі!';
    }
    if (state.powerArmed) {
      if (!['blast','prism'].includes(powerFor(state))) return powerNames[powerFor(state)];
      return powerFor(state) === 'blast' ? 'Вибух · до 5 сусідніх куль' : 'Призма · усі кулі кольору цілі';
    }
    if (state.charge >= chargeGoal(state)) return 'Снаряд готовий! Натисни на заряд.';
    const q = state.quest;
    if (q?.cast) return 'Бос атакує!';
    if (q?.stop) return 'Колона зупинилась';
    if (q?.reverse) return 'Колона відступає';
    if (q?.towers) return 'Торкнися другої гармати, щоб змінити позицію';
    if (q?.bounce) return 'Прицілься в золотий борт для рикошету';
    const prop = hazard(q);
    if (prop === 'shield') return 'Щит блокує постріл · зачекай, поки проїде';
    if (prop === 'magnet') return 'Магніт викривляє постріли';
    if (prop === 'roots') return 'Колючки блокують постріл, доки не сховаються';
    if (prop === 'gear') return 'Зачекай, поки шестерня звільнить шлях';
    if (getTrack(state.trackIndex).warp) return 'Телепорт · вхід фіолетовий, вихід блакитний';
    if (state.shots === 0) {
      return 'Торкнися цілі · збери 3 одного кольору';
    }
    return '';
  }

  function syncHud() {
    if (!state) return;
    const won = state.won && !victoryTimer;
    const loss = state.lost ? 'Колона прорвала бастіон' : false;

    const q = state.quest;
    themeReadout.textContent = q && level >= 10
      ? (q.boss ? t(chapters[q.chapter][2]) + ' · ' + ['I','II','III'][q.phase-1] : t(chapters[q.chapter][1]))
      : arenaTitle(state);

    shell.render({
      won,
      loss,
      finishing: Boolean(victoryTimer),
      earned,
      audio,
      status: statusMessage(won, Boolean(loss)),
      seed: state.seed,
      freeDetail: level ? null : detail(state)
    });

    shell.progress('shells', state.cleared, state.total);
    get('shots-title').textContent = t(level ? 'Залпи на ★★★' : 'Залпи');
    get('shots-count').textContent = level ? `${state.shots} / ${state.par}` : String(state.shots);
    get('shots-task').dataset.state = won && state.shots <= state.par ? 'done' : 'active';

    const interactive = canInteract();
    swapBtn.disabled = !interactive || (!state.powerArmed && state.currentColor === state.nextColor);
    const power = powerFor(state);
    const goal = chargeGoal(state);
    powerBtn.disabled = !interactive || state.charge < goal;
    powerBtn.dataset.power = power;
    powerBtn.style.setProperty("--medal",spritePosition(icons.indexOf(power),4));
    powerBtn.setAttribute('aria-pressed', String(state.powerArmed));
    powerBtn.style.setProperty('--charge', (state.charge / goal * 100) + '%');
    powerLabel.textContent = t(powerNames[power]) + ' ' + state.charge + '/' + goal;
  }

  function update() {
    if (!state) return;
    syncHud();
    view.sync(state, activeHint);
  }

  function openCampaign(n, reset = false) {
    campaign.preferredMode = 'campaign';
    level = campaign.level = n;
    campaign.boards[n] = campaignBoard(n, reset ? null : campaign.boards[n]);
    start(campaign.boards[n]);
  }

  function openFree(size, fresh, specifiedSeed, explicitOptions) {
    campaign.preferredMode = 'free';
    level = null;
    if (fresh || !canContinue(campaign.free)) {
      const seed = specifiedSeed ?? freshSeed(campaign.free?.seed);
      const arena = explicitOptions?.arena ?? arenaSelect.value ?? 'auto';
      campaign.freeArena = arena;
      campaign.free = freeBoard(size, seed, {
        arena,
        generator: explicitOptions?.generator
      });
    }
    start(campaign.free);
  }

  function start(record) {
    clearTimeout(victoryTimer);
    victoryTimer = null;
    state = record;
    activeHint = null;
    hintSwapped = false;
    lastComboBanner = 0;
    comboBannerUntil = 0;
    earned = 0;
    lastFireAt = 0;
    lastAutoSaveAt = performance.now();
    shell.showBoard();
    view.reset(state);
    update();
    save();
  }

  window.addEventListener('pagehide', save);

  return {
    open: shell.open,
    back: shell.back,
    save,
    setPaused(value) {
      if (value) {
        view.cancel();
        save();
      }
      update();
    },
    refreshLanguage() {
      shell.refreshLanguage();
      update();
    },
    dispose() {
      window.removeEventListener('pagehide', save);
      clearTimeout(victoryTimer);
      view.dispose();
      shell.dispose();
    }
  };
}
