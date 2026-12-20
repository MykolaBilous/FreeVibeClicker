import {translator} from '../../shared/locale.js';
import {campaignStars} from '../../shared/campaign-stars.js';
import {bindGameShell} from '../../shared/game-shell.js';
import {currentStage} from '../../shared/campaign.js';
import {menuIcon, progressTask} from '../../shared/game-markup.js';
import {freshSeed} from '../../random.js';
import {zumaEnglish} from './locales.js';
import {zumaView} from './view.js';
import {
  campaignBoard,
  canContinue,
  freeBoard,
  getTrack,
  hintFor,
  score,
  shootMarble,
  stepGame,
  swapColors,
  tierForSize,
  zumaRange
} from './model.js';

const t = translator(zumaEnglish);

const hintMessages = {
  swapped: 'Кульку змінено · стріляй у підсвічену ціль!',
  pop: 'Цей постріл підірве групу кульок!',
  pair: 'Поєднай кульку з парою того ж кольору.',
  aim: 'Стріляй у підсвічену ділянку ланцюжка.'
};

const markup = {
  title: 'Зума',
  sizeLabel: 'Кульок у хвилі',
  resumeLabel: 'Продовжити збережену гру',
  surface: '<div id="zuma-area"><canvas id="zuma-board"></canvas></div>',
  actions: `<button id="zuma-swap" type="button">${menuIcon('M7 7h11l-3-3m3 3-3 3M17 17H6l3-3m-3 3 3 3')}Змінити кульку</button>`,
  tasks: `${progressTask('marbles', 'Знищити кульки', 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-3-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7 4a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z')}
    <li class="level-task" id="shots-task">
      <span class="task-mark" aria-hidden="true">${menuIcon('m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z')}</span>
      <span class="task-body task-title" id="shots-title"></span>
      <span class="task-count" id="shots-count"></span>
    </li>`,
  controls: `<dl class="control-list">
    <dt>Прицілювання і постріл</dt><dd>Торкнися потрібної ділянки ланцюжка або проведи пальцем для прицілювання й відпусти, щоб вистрілити.</dd>
    <dt>Зміна кульки</dt><dd>Торкнися пускової установки в центрі, кнопки «Змінити кульку» або натисни Пробіл на ПК.</dd>
    <dt>Комбо та відкат</dt><dd>Три й більше однакових кульок поспіль вибухають. Якщо краї розриву одного кольору, передня частина притягується назад і запускає каскадне комбо.</dd>
    <dt>Підказка</dt><dd>Торкнися лампочки, щоб призупинити рух ланцюжка й підсвітити найкращу ціль для пострілу.</dd>
  </dl>
  <p class="control-note">Не дай кулькам дістатися виходу-виру. Заверши рівень кампанії в межах ліміту пострілів, щоб здобути три зірки.</p>`
};

export function createSession(context) {
  const {settings, audio, storage, haptics} = context;
  const campaign = storage.read() ?? {completed: 0, boards: {}};
  campaign.boards ??= {};
  const stars = campaignStars(campaign, score);
  const current = () => currentStage(campaign.completed);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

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
  const detail = record => t(tierForSize(record.size));

  const shell = bindGameShell(context, {
    markup,
    t,
    stars,
    completedLevels: () => campaign.completed,
    range: zumaRange,
    sizeText: String,
    freeReadout: size => t('{tier} · {size}', {tier: t(tierForSize(size)), size}),
    seedLabel: 'Сід: {seed} · кульок: {size}',
    createTitle: 'Створити нову хвилю',
    replaceTitle: 'Створити нову хвилю?',
    winTitle: 'Хвилю очищено!',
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
    restart: () => (level ? openCampaign(level, true) : openFree(state.size, true, state.seed, state.generator)),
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
  const swapBtn = get('zuma-swap');

  function handleSwap() {
    if (!canInteract() || !state) return;
    if (!swapColors(state)) return;
    if (activeHint) {
      activeHint = null;
      hintSwapped = false;
    }
    if (settings.vibration) haptics.pulse(8);
    audio?.shift?.();
    update();
    save();
  }

  function handleShoot(angle) {
    if (!canInteract() || !state) return;
    const now = performance.now();
    if (now - lastFireAt < 110) return;
    const proj = shootMarble(state, angle);
    if (!proj) return;
    lastFireAt = now;
    activeHint = null;
    hintSwapped = false;
    if (settings.vibration) haptics.pulse(10);
    audio?.arrowRelease?.(false);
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

  const view = zumaView(get('zuma-area'), get('zuma-board'), {
    canInteract,
    onStep(dt, now) {
      if (!state) return;
      const prevCleared = state.cleared;
      const prevWon = state.won;
      const prevLost = state.lost;
      const prevDanger = isDanger(state);
      const events = stepGame(state, dt);

      let needsHudSync = events.length > 0 ||
        state.cleared !== prevCleared ||
        state.won !== prevWon ||
        state.lost !== prevLost ||
        isDanger(state) !== prevDanger ||
        (lastComboBanner > 0 && now >= comboBannerUntil);

      for (const ev of events) {
        if (ev.type === 'pop') {
          if (settings.vibration) haptics.pulse(ev.combo > 1 ? 30 : 18);
          audio?.match?.(ev.combo);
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
          audio?.place?.();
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
    onAimChange(angle) {
      if (!state) return;
      state.aimAngle = angle;
    }
  });

  swapBtn.onclick = handleSwap;

  function isDanger(s) {
    if (!s || !s.chain.length) return false;
    const track = getTrack(s.trackIndex);
    return s.chain[s.chain.length - 1].s >= track.length * 0.82;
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
      return 'Обережно: ланцюжок біля виходу!';
    }
    if (state.shots === 0) {
      return 'Торкнися поля для пострілу · на башті можна змінити колір';
    }
    return '';
  }

  function syncHud() {
    if (!state) return;
    const won = state.won && !victoryTimer;
    const loss = state.lost ? 'Кульки дісталися виходу' : false;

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

    shell.progress('marbles', state.cleared, state.total);
    get('shots-title').textContent = t(level ? 'Постріли на ★★★' : 'Постріли');
    get('shots-count').textContent = level ? `${state.shots} / ${state.par}` : String(state.shots);
    get('shots-task').dataset.state = won && state.shots <= state.par ? 'done' : 'active';

    const interactive = canInteract();
    swapBtn.disabled = !interactive || state.currentColor === state.nextColor;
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

  function openFree(size, fresh, specifiedSeed, generator) {
    campaign.preferredMode = 'free';
    level = null;
    if (fresh || !canContinue(campaign.free)) {
      const seed = specifiedSeed ?? freshSeed(campaign.free?.seed);
      campaign.free = freeBoard(size, seed, generator);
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
