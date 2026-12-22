import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {translator} from '../../shared/locale.js';
import {campaignStars} from '../../shared/campaign-stars.js';
import {bindGameShell} from '../../shared/game-shell.js';
import {currentStage} from '../../shared/campaign.js';
import {menuIcon, progressTask} from '../../shared/game-markup.js';
import {freshSeed} from '../../random.js';
import {sudokuEnglish} from './locales.js';
import {sudokuView} from './view.js';
import {
  campaignBoard,
  canContinue,
  eraseCell,
  filledCorrect,
  freeBoard,
  hintFor,
  isCellWrong,
  playDigit,
  remainingCells,
  score,
  sudokuRange,
  tierForSize,
  undoMove
} from './model.js';

const t = translator(sudokuEnglish);

const hintMessages = {
  fix: 'Виправ виділену клітинку: введи {digit}.',
  naked: 'У виділеній клітинці підходить лише цифра {digit}.',
  box: 'У цьому блоці цифра {digit} може стояти лише тут.',
  row: 'У цьому рядку цифра {digit} може стояти лише тут.',
  col: 'У цьому стовпці цифра {digit} може стояти лише тут.',
  cell: 'Постав цифру {digit} у підсвічену клітинку.'
};

const markup = {
  title: 'Судоку',
  sizeLabel: 'Порожніх клітинок',
  resumeLabel: 'Продовжити збережену гру',
  surface: '<div id="sudoku-area"><canvas id="sudoku-board"></canvas></div>',
  actions: `<button id="sudoku-notes" type="button" aria-label="Нотатки" aria-pressed="false">${actionIcons.notes}</button>
    <button id="sudoku-erase" type="button" aria-label="Стерти">${actionIcons.erase}</button>
    <button id="sudoku-undo" type="button" aria-label="Скасувати хід">${actionIcons.undo}</button>`,
  tasks: `${progressTask('cells', 'Заповнити клітинки', 'M4 4h16v16H4zM4 9.33h16M4 14.67h16M9.33 4v16M14.67 4v16')}
    <li class="level-task" id="mistakes-task">
      <span class="task-mark" aria-hidden="true">${actionIcons.stars}</span>
      <span class="task-body task-title" id="mistakes-title"></span>
      <span class="task-count" id="mistakes-count"></span>
    </li>`,
  controls: [
    {
      label: 'Поле',
      example: [guideDiagram(`
        <rect x="4" y="4" width="69" height="69" rx="3" fill="#fffefa" stroke="#77876f"/>
        <path fill="none" stroke="#b8c3b3" d="M27 4v69M50 4v69M4 27h69M4 50h69"/><rect x="28" y="28" width="21" height="21" rx="3" fill="#e3d9fb" stroke="#795ba3" stroke-width="2"/>
        <rect x="116" y="20" width="38" height="38" rx="10" fill="#345847"/><g text-anchor="middle" font-family="system-ui" font-weight="700" font-size="17" fill="#445543"><text x="15" y="22">3</text><text x="61" y="45">2</text><text x="38" y="68">8</text><text x="135" y="46" fill="white" font-size="22">7</text></g>
        <path d="M109 39H83m7-7-7 7 7 7" fill="none" stroke="#785c9f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="38" y="45" text-anchor="middle" font-family="system-ui" font-size="18" font-weight="700" fill="#644292">7</text>`),
        'Торкнися клітинки, потім цифри на панелі.'],
      rows: [
        [menuIcon('M4 4h16v16H4zM4 9h16M4 15h16M9 4v16m6-16v16'), 'Правила поля', 'У кожному рядку, стовпці та блоці 3×3 кожна цифра від 1 до 9 має бути один раз.'],
        [menuIcon('M2 5h20v14H2zM6 9h1m3 0h1m3 0h1m3 0h1M6 12h1m3 0h1m3 0h1m3 0h1M8 16h8'), 'Клавіатура', 'На ПК обери клітинку стрілками та введи цифру клавішею 1–9.'],
        [menuIcon('M3 12q9-13 18 0-9 13-18 0Zm12 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'), 'Підсвічування цифр', 'Торкнися цифри 1–9 без вибраної порожньої клітинки, щоб підсвітити всі такі цифри та нотатки на полі.'],
        [actionIcons.stars, 'Три зірки', 'Розв’яжи судоку без помилок, щоб отримати три зірки.']
      ]
    },
    {
      label: 'Інструменти',
      rows: [
        [actionIcons.notes, 'Нотатки', 'Увімкни олівець, щоб записувати можливі цифри в клітинці. Правильний хід автоматично прибирає зайві нотатки поруч.'],
        [actionIcons.erase, 'Стерти', 'Очищає вибрану клітинку або її нотатки. Початкові цифри змінити не можна.'],
        [actionIcons.undo, 'Скасувати хід', 'Повертає до 50 останніх дій разом із нотатками.'],
        [actionIcons.hint, 'Підказка', 'Торкнися лампочки, щоб знайти наступну логічну клітинку та потрібну цифру.']
      ]
    }
  ]
};

export function createSession(context) {
  const {settings, audio, storage, haptics} = context;
  const campaign = storage.read() ?? {completed: 0, boards: {}};
  campaign.boards ??= {};
  const stars = campaignStars(campaign, score);
  const current = () => currentStage(campaign.completed);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function save() {
    if (level && state && !canContinue(state)) {
      delete campaign.boards[level];
    }
    storage.write(campaign);
  }

  const free = campaign.free;
  const freeFinished = free ? !canContinue(free) : true;

  let level = null;
  let state = null;
  let selected = null;
  let highlightDigit = null;
  let activeHint = null;
  let noteMode = false;
  let earned = 0;
  let victoryTimer = null;

  const detail = record => t(tierForSize(record.size));

  const shell = bindGameShell(context, {
    markup,
    t,
    stars,
    completedLevels: () => campaign.completed,
    range: sudokuRange,
    sizeText: String,
    freeReadout: size => t('{tier} · {size}', {tier: t(tierForSize(size)), size}),
    seedLabel: 'Сід: {seed} · клітинок: {size}',
    createTitle: 'Створити нове поле',
    replaceTitle: 'Створити нове поле?',
    winTitle: 'Судоку розв’язано!',
    saveData: campaign,
    openRecord(run) {
      level = null;
      if (!canContinue(run.board)) run.board = freeBoard(run.size, run.seed);
      start(run.board);
    },
    free: free && {
      size: free.size,
      detail: detail(free),
      finished: freeFinished,
      hasMoves: (free.moves > 0 || free.mistakes > 0) && !freeFinished
    },
    openCampaign,
    openFree,
    hasMoves: () => Boolean(state && (state.moves > 0 || state.mistakes > 0)),
    restart: () => (level ? openCampaign(level, true) : openFree(state.size, true, state.seed, state.generator)),
    hint() {
      if (!state) return;
      const next = hintFor(state);
      if (!next) return;
      activeHint = next;
      selected = next.cell;
      highlightDigit = null;
      if (noteMode) setNoteMode(false);
      audio?.hint?.();
      update();
    }
  });

  const {get, canInteract} = shell;
  const notesBtn = get('sudoku-notes');
  const eraseBtn = get('sudoku-erase');
  const undoBtn = get('sudoku-undo');

  function setNoteMode(value) {
    noteMode = Boolean(value);
    notesBtn.setAttribute('aria-pressed', String(noteMode));
    notesBtn.classList.toggle('is-active', noteMode);
  }

  function isEditableUnsolved(cell) {
    return cell != null && state && state.givens[cell] === 0 && state.values[cell] !== state.solution[cell];
  }

  function canEraseSelected() {
    if (selected == null || !state || state.givens[selected] !== 0) return false;
    return state.values[selected] !== 0 || state.notes[selected] !== 0;
  }

  const view = sudokuView(get('sudoku-area'), get('sudoku-board'), {
    canInteract,
    onSelectCell(cell) {
      if (!canInteract() || !state) return;
      activeHint = null;
      highlightDigit = null;
      selected = selected === cell ? null : cell;
      update();
    },
    onDigit(digit) {
      if (!canInteract() || !state) return;
      if (isEditableUnsolved(selected)) {
        applyDigit(selected, digit);
      } else {
        activeHint = null;
        const currentShown = highlightDigit ?? (selected != null ? state.values[selected] : 0);
        selected = null;
        highlightDigit = currentShown === digit ? null : digit;
        if (settings.vibration) haptics.pulse(8);
        update();
      }
    },
    onErase() {
      handleErase();
    },
    onToggleNotes() {
      if (!canInteract()) return;
      setNoteMode(!noteMode);
      update();
    },
    onUndo() {
      handleUndo();
    }
  });

  function applyDigit(cell, digit) {
    const result = playDigit(state, cell, digit, noteMode);
    if (!result) return;
    activeHint = null;

    if (result.type === 'note' || result.type === 'erase') {
      if (settings.vibration) haptics.pulse(8);
      audio?.place?.();
      update();
      save();
      return;
    }

    if (result.correct) {
      if (settings.vibration) haptics.pulse(result.completedUnits.length ? 26 : 10);
      audio?.place?.();
      if (result.completedUnits.length) {
        audio?.match?.(result.completedUnits.length);
      }
    } else {
      if (settings.vibration) haptics.pulse(36);
      audio?.arrowBump?.();
    }

    const finished = result.correct && remainingCells(state) === 0;
    const animate = !reduced.matches;

    if (finished && level) {
      earned = stars.finish(level, {mistakes: state.mistakes});
      campaign.completed = Math.max(level, campaign.completed);
      delete campaign.boards[level];
      campaign.level = current();
    }

    if (finished && animate) {
      clearTimeout(victoryTimer);
      victoryTimer = setTimeout(() => {
        victoryTimer = null;
        update();
      }, 420);
    }

    update();
    view.animatePlacement(cell, result.correct, result.completedUnits);
    save();
  }

  function handleErase() {
    if (!canInteract() || !canEraseSelected()) return;
    const erased = eraseCell(state, selected);
    if (!erased) return;
    activeHint = null;
    if (settings.vibration) haptics.pulse(8);
    audio?.undo?.();
    update();
    save();
  }

  function handleUndo() {
    if (!canInteract() || !state?.history.length) return;
    const action = undoMove(state);
    if (!action) return;
    activeHint = null;
    selected = action.cell;
    view.clearEffects();
    if (settings.vibration) haptics.pulse(10);
    audio?.undo?.();
    update();
    save();
  }

  notesBtn.onclick = () => {
    if (!canInteract()) return;
    setNoteMode(!noteMode);
    if (settings.vibration) haptics.pulse(8);
    update();
  };
  eraseBtn.onclick = handleErase;
  undoBtn.onclick = handleUndo;

  function statusMessage(won) {
    if (won) return '';
    if (activeHint) {
      return t(hintMessages[activeHint.reason] ?? hintMessages.cell, {digit: activeHint.digit});
    }
    if (selected != null && isCellWrong(state, selected)) {
      return 'Невірна цифра: перевір рядок, стовпець і блок';
    }
    if (highlightDigit != null) {
      return t('Підсвічено цифру {digit} · вибери клітинку', {digit: highlightDigit});
    }
    if (isEditableUnsolved(selected)) {
      return noteMode ? 'Нотатки увімкнено · вибери цифру 1–9' : 'Вибери цифру 1–9 для клітинки';
    }
    return 'Вибери клітинку або цифру 1–9';
  }

  function update() {
    if (!state) return;
    const filled = filledCorrect(state);
    const total = state.total;
    const won = filled === total && !victoryTimer;

    shell.render({
      won,
      loss: false,
      finishing: Boolean(victoryTimer),
      earned,
      audio,
      status: statusMessage(won),
      seed: state.seed,
      freeDetail: level ? null : detail(state)
    });

    shell.progress('cells', filled, total);
    get('mistakes-title').textContent = t(level ? 'Помилки на ★★★' : 'Помилки');
    get('mistakes-count').textContent = level ? `${state.mistakes} / 0` : String(state.mistakes);
    get('mistakes-task').dataset.state = won && state.mistakes === 0 ? 'done' : 'active';

    const interactive = canInteract();
    notesBtn.disabled = !interactive;
    eraseBtn.disabled = !interactive || !canEraseSelected();
    undoBtn.disabled = !interactive || !state.history.length;

    view.sync(state, {
      selected,
      highlightDigit,
      hint: activeHint,
      noteMode
    });
  }

  function openCampaign(n, reset = false) {
    level = campaign.level = n;
    campaign.boards[n] = campaignBoard(n, reset ? null : campaign.boards[n]);
    start(campaign.boards[n]);
  }

  function openFree(size, fresh, specifiedSeed, generator) {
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
    selected = null;
    highlightDigit = null;
    activeHint = null;
    earned = 0;
    setNoteMode(false);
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
      if (value) view.cancel();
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
