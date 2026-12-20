import {campaignLength, campaignStage, sizeRange} from '../../shared/campaign.js';
import {seededRandom} from '../../random.js';

export const generatorVersion = 1;
export const maxOpenBlanks = 50;
export const sudokuSizes = Array.from({length: 22}, (_, i) => 14 + 2 * i); // 14..56
export const sudokuRange = sizeRange(sudokuSizes, maxOpenBlanks);
export {campaignLength as lastLevel};

const ALL_MASK = 0x1ff; // 9 bits for digits 1..9

// Precompute row, col, box, and unique 20-peer indices for each of the 81 cells.
export const rowOf = idx => (idx / 9) | 0;
export const colOf = idx => idx % 9;
export const boxOf = idx => ((idx / 27) | 0) * 3 + (((idx % 9) / 3) | 0);

export const peers = Array.from({length: 81}, (_, idx) => {
  const r = rowOf(idx), c = colOf(idx);
  const br = ((r / 3) | 0) * 3, bc = ((c / 3) | 0) * 3;
  const set = new Set();
  for (let i = 0; i < 9; i++) {
    if (i !== c) set.add(r * 9 + i);
    if (i !== r) set.add(i * 9 + c);
  }
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      const p = (br + dr) * 9 + (bc + dc);
      if (p !== idx) set.add(p);
    }
  }
  return Int8Array.from(set);
});

const units = (() => {
  const list = [];
  for (let r = 0; r < 9; r++) {
    list.push({kind: 'row', cells: Array.from({length: 9}, (_, c) => r * 9 + c)});
  }
  for (let c = 0; c < 9; c++) {
    list.push({kind: 'col', cells: Array.from({length: 9}, (_, r) => r * 9 + c)});
  }
  for (let b = 0; b < 9; b++) {
    const br = ((b / 3) | 0) * 3, bc = (b % 3) * 3;
    const cells = [];
    for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) cells.push((br + dr) * 9 + bc + dc);
    list.push({kind: 'box', cells});
  }
  return list;
})();

function popcount9(mask) {
  let x = mask - ((mask >> 1) & 0x555);
  x = (x & 0x333) + ((x >> 2) & 0x333);
  return (x + (x >> 4) + (x >> 8)) & 0xf;
}

function bitToDigit(bit) {
  return 32 - Math.clz32(bit);
}

function shuffleInPlace(arr, random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = random(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

// Fast MRV bitmask solution counter (stops early once count reaches limit).
export function countSolutions(givens, limit = 2) {
  const grid = Int8Array.from(givens);
  const rowMask = new Int16Array(9);
  const colMask = new Int16Array(9);
  const boxMask = new Int16Array(9);
  const empty = [];

  for (let i = 0; i < 81; i++) {
    const v = grid[i];
    if (v > 0) {
      const bit = 1 << (v - 1);
      const r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
      if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) return 0;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
    } else {
      empty.push(i);
    }
  }

  let solutions = 0;
  const nEmpty = empty.length;

  function search(depth) {
    if (depth === nEmpty) {
      solutions++;
      return;
    }
    let bestPos = -1;
    let bestAvail = 0;
    let bestCount = 10;

    for (let k = depth; k < nEmpty; k++) {
      const idx = empty[k];
      const r = (idx / 9) | 0, c = idx % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
      const avail = ALL_MASK & ~(rowMask[r] | colMask[c] | boxMask[b]);
      if (avail === 0) return;
      const cnt = popcount9(avail);
      if (cnt < bestCount) {
        bestCount = cnt;
        bestAvail = avail;
        bestPos = k;
        if (cnt === 1) break;
      }
    }

    const idx = empty[bestPos];
    empty[bestPos] = empty[depth];
    empty[depth] = idx;

    const r = (idx / 9) | 0, c = idx % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
    let mask = bestAvail;
    while (mask && solutions < limit) {
      const bit = mask & -mask;
      mask ^= bit;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
      search(depth + 1);
      rowMask[r] ^= bit;
      colMask[c] ^= bit;
      boxMask[b] ^= bit;
    }

    empty[depth] = empty[bestPos];
    empty[bestPos] = idx;
  }

  search(0);
  return solutions;
}

// Generate a uniformly varied complete valid 9x9 Latin/Sudoku grid using MRV backtracking with seeded digit order.
function generateSolvedGrid(random) {
  const grid = new Int8Array(81);
  const rowMask = new Int16Array(9);
  const colMask = new Int16Array(9);
  const boxMask = new Int16Array(9);
  const empty = Array.from({length: 81}, (_, i) => i);

  // Seed first box (top-left 3x3) immediately to anchor 9! symmetries cleanly.
  const firstDigits = shuffleInPlace([1, 2, 3, 4, 5, 6, 7, 8, 9], random);
  let ptr = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 9 + c;
      const d = firstDigits[ptr++];
      const bit = 1 << (d - 1);
      grid[idx] = d;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[0] |= bit;
    }
  }
  const remainingCells = empty.filter(i => grid[i] === 0);
  const nRem = remainingCells.length;

  function fill(depth) {
    if (depth === nRem) return true;
    let bestPos = -1;
    let bestAvail = 0;
    let bestCount = 10;

    for (let k = depth; k < nRem; k++) {
      const idx = remainingCells[k];
      const r = (idx / 9) | 0, c = idx % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
      const avail = ALL_MASK & ~(rowMask[r] | colMask[c] | boxMask[b]);
      if (avail === 0) return false;
      const cnt = popcount9(avail);
      if (cnt < bestCount) {
        bestCount = cnt;
        bestAvail = avail;
        bestPos = k;
        if (cnt === 1) break;
      }
    }

    const idx = remainingCells[bestPos];
    remainingCells[bestPos] = remainingCells[depth];
    remainingCells[depth] = idx;

    const bits = [];
    let m = bestAvail;
    while (m) {
      const bit = m & -m;
      m ^= bit;
      bits.push(bit);
    }
    if (bits.length > 1) shuffleInPlace(bits, random);

    const r = (idx / 9) | 0, c = idx % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
    for (let i = 0; i < bits.length; i++) {
      const bit = bits[i];
      grid[idx] = bitToDigit(bit);
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
      if (fill(depth + 1)) return true;
      rowMask[r] ^= bit;
      colMask[c] ^= bit;
      boxMask[b] ^= bit;
      grid[idx] = 0;
    }

    remainingCells[depth] = remainingCells[bestPos];
    remainingCells[bestPos] = idx;
    return false;
  }

  fill(0);
  return Array.from(grid);
}

// Dig exactly `blanks` empty cells while maintaining a strictly unique solution
// and keeping clues balanced across rows, columns, and 3x3 blocks.
function digPuzzle(initialSolution, blanks, random) {
  let solution = initialSolution;
  for (let gridTry = 0; gridTry < 6; gridTry++) {
    if (gridTry > 0) solution = generateSolvedGrid(random);
    for (let attempt = 0; attempt < 16; attempt++) {
      const givens = solution.slice();
      const rowCount = new Int8Array(9).fill(9);
      const colCount = new Int8Array(9).fill(9);
      const boxCount = new Int8Array(9).fill(9);
      let removed = 0;

      const candidates = Array.from({length: 81}, (_, i) => i);
      while (removed < blanks && candidates.length > 0) {
        let bestIdx = 0;
        let bestScore = -1;
        const sampleSize = Math.min(candidates.length, blanks >= 50 ? 10 : 5);
        for (let s = 0; s < sampleSize; s++) {
          const pick = random(candidates.length);
          const cell = candidates[pick];
          const r = (cell / 9) | 0, c = cell % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
          const minLine = Math.min(rowCount[r], colCount[c], boxCount[b]);
          const score = (rowCount[r] + colCount[c] + boxCount[b]) * 8 + minLine * 12 + random(16);
          if (score > bestScore) {
            bestScore = score;
            bestIdx = pick;
          }
        }

        const cell = candidates[bestIdx];
        candidates[bestIdx] = candidates[candidates.length - 1];
        candidates.pop();

        const saved = givens[cell];
        givens[cell] = 0;
        if (countSolutions(givens, 2) === 1) {
          const r = (cell / 9) | 0, c = cell % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
          rowCount[r]--;
          colCount[c]--;
          boxCount[b]--;
          removed++;
        } else {
          givens[cell] = saved;
        }
      }

      if (removed === blanks) return {solution, givens};
    }
  }
  throw new Error('Failed to generate unique Sudoku layout');
}

export function blankCount(level) {
  return campaignStage(level, sudokuRange);
}

export function tierForSize(blanks) {
  if (blanks <= 24) return 'Легкий';
  if (blanks <= 36) return 'Середній';
  if (blanks <= 44) return 'Складний';
  if (blanks <= 50) return 'Експерт';
  return 'Майстер';
}

export function buildBoard(size, seed, generator = generatorVersion) {
  if (!sudokuSizes.includes(size)) throw new RangeError('Invalid blank count');
  const cleanSeed = seed >>> 0;
  const random = seededRandom((cleanSeed ^ Math.imul(size, 0x9e3779b1)) >>> 0);
  const {solution, givens} = digPuzzle(generateSolvedGrid(random), size, random);
  return {
    size,
    seed: cleanSeed,
    generator,
    total: size,
    givens,
    solution,
    values: givens.slice(),
    notes: Array(81).fill(0),
    moves: 0,
    mistakes: 0,
    history: []
  };
}

export function canContinue(board) {
  return Boolean(
    board &&
    Array.isArray(board.givens) && board.givens.length === 81 &&
    Array.isArray(board.solution) && board.solution.length === 81 &&
    Array.isArray(board.values) && board.values.length === 81 &&
    sudokuRange.allows(board.size) &&
    remainingCells(board) > 0
  );
}

export function campaignSeed(level) {
  return (0x51d0c000 + Math.imul(level, 0x45d9f3b)) >>> 0;
}

export function campaignBoard(level, saved) {
  if (!Number.isInteger(level) || level < 1 || level > campaignLength) {
    throw new RangeError('Invalid level');
  }
  if (saved && (saved.moves > 0 || saved.mistakes > 0) && canContinue(saved)) {
    saved.notes ??= Array(81).fill(0);
    saved.history ??= [];
    saved.total ??= saved.size;
    return saved;
  }
  const size = blankCount(level);
  return buildBoard(size, campaignSeed(level), generatorVersion);
}

export function freeBoard(size, seed, generator = generatorVersion) {
  if (!sudokuRange.allows(size)) throw new RangeError('Locked or invalid blank count');
  return buildBoard(size, seed, generator);
}

export function filledCorrect(board) {
  let count = 0;
  for (let i = 0; i < 81; i++) {
    if (board.givens[i] === 0 && board.values[i] === board.solution[i]) count++;
  }
  return count;
}

export function remainingCells(board) {
  return board.total - filledCorrect(board);
}

export function isCellWrong(board, cell) {
  const v = board.values[cell];
  return v !== 0 && board.givens[cell] === 0 && v !== board.solution[cell];
}

// Find any peer cells that visibly share the same digit as `cell` (for conflict feedback).
export function conflictingPeers(board, cell) {
  const v = board.values[cell];
  if (!v) return [];
  const list = [];
  for (const p of peers[cell]) {
    if (board.values[p] === v) list.push(p);
  }
  return list;
}

export function digitCounts(board) {
  const counts = new Int8Array(10);
  for (let i = 0; i < 81; i++) {
    const v = board.values[i];
    if (v >= 1 && v <= 9 && v === board.solution[i]) counts[v]++;
  }
  return counts;
}

function isUnitComplete(board, cells) {
  for (let i = 0; i < 9; i++) {
    const idx = cells[i];
    if (board.values[idx] !== board.solution[idx]) return false;
  }
  return true;
}

function completedUnitsForCell(board, cell) {
  const r = rowOf(cell), c = colOf(cell), b = boxOf(cell);
  const completed = [];
  const rowCells = Array.from({length: 9}, (_, x) => r * 9 + x);
  if (isUnitComplete(board, rowCells)) completed.push({kind: 'row', index: r, cells: rowCells});
  const colCells = Array.from({length: 9}, (_, y) => y * 9 + c);
  if (isUnitComplete(board, colCells)) completed.push({kind: 'col', index: c, cells: colCells});
  const br = ((b / 3) | 0) * 3, bc = (b % 3) * 3;
  const boxCells = [];
  for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) boxCells.push((br + dr) * 9 + bc + dc);
  if (isUnitComplete(board, boxCells)) completed.push({kind: 'box', index: b, cells: boxCells});
  return completed;
}

// Place a digit 1..9 or toggle a pencil note on an editable cell.
export function playDigit(board, cell, digit, noteMode = false) {
  if (cell < 0 || cell >= 81 || digit < 1 || digit > 9) return null;
  if (board.givens[cell] !== 0) return null;

  const prevValue = board.values[cell];
  const prevNotes = board.notes[cell];

  // Lock already-correct cells from accidental digit overwrite; use Erase or Undo to clear if ever desired.
  if (prevValue === board.solution[cell]) return null;

  if (noteMode) {
    const bit = 1 << (digit - 1);
    const nextNotes = prevValue !== 0 ? bit : (prevNotes ^ bit);
    board.values[cell] = 0;
    board.notes[cell] = nextNotes;
    const action = {type: 'note', cell, prevValue, prevNotes, clearedPeers: []};
    pushHistory(board, action);
    return {type: 'note', cell, digit, correct: null, completedUnits: []};
  }

  // Tapping the same wrong digit again clears it neatly.
  if (prevValue === digit) {
    return eraseCell(board, cell);
  }

  board.values[cell] = digit;
  board.notes[cell] = 0;
  const correct = digit === board.solution[cell];
  const clearedPeers = [];

  if (correct) {
    const bit = 1 << (digit - 1);
    for (const p of peers[cell]) {
      if (board.notes[p] & bit) {
        clearedPeers.push([p, board.notes[p]]);
        board.notes[p] &= ~bit;
      }
    }
  } else {
    board.mistakes++;
  }

  const action = {type: 'place', cell, prevValue, prevNotes, clearedPeers};
  pushHistory(board, action);
  const completedUnits = correct ? completedUnitsForCell(board, cell) : [];
  return {type: 'place', cell, digit, correct, completedUnits};
}

export function eraseCell(board, cell) {
  if (cell < 0 || cell >= 81 || board.givens[cell] !== 0) return null;
  const prevValue = board.values[cell];
  const prevNotes = board.notes[cell];
  if (prevValue === 0 && prevNotes === 0) return null;

  board.values[cell] = 0;
  board.notes[cell] = 0;
  const action = {type: 'erase', cell, prevValue, prevNotes, clearedPeers: []};
  pushHistory(board, action);
  return {type: 'erase', cell, prevValue};
}

function pushHistory(board, action) {
  board.moves++;
  board.history.push(action);
  if (board.history.length > 50) board.history.shift();
}

export function undoMove(board) {
  if (!board.history.length) return null;
  const action = board.history.pop();
  board.values[action.cell] = action.prevValue;
  board.notes[action.cell] = action.prevNotes;
  for (const [peerCell, peerNotes] of action.clearedPeers) {
    board.notes[peerCell] = peerNotes;
  }
  if (board.moves > 0) board.moves--;
  return action;
}

// Compute legal candidate mask for an empty cell considering only confirmed (given or correct) values on the board.
function candidateMask(board, cell) {
  let used = 0;
  for (const p of peers[cell]) {
    const v = board.values[p];
    if (v > 0 && v === board.solution[p]) used |= 1 << (v - 1);
  }
  return ALL_MASK & ~used;
}

// Logical hint:
// 1) Fix any wrongly placed cell first.
// 2) Find a Naked Single (cell where only 1 candidate fits).
// 3) Find a Hidden Single in a 3x3 block, row, or column.
// 4) Fallback to the unfilled cell with the fewest candidates.
export function hintFor(board) {
  for (let i = 0; i < 81; i++) {
    if (isCellWrong(board, i)) {
      return {cell: i, digit: board.solution[i], reason: 'fix'};
    }
  }

  const masks = new Int16Array(81);
  let fallbackCell = -1;
  let fallbackCount = 10;

  for (let i = 0; i < 81; i++) {
    if (board.values[i] === board.solution[i]) continue;
    const mask = candidateMask(board, i);
    masks[i] = mask;
    const cnt = popcount9(mask);
    if (cnt === 1) {
      return {cell: i, digit: board.solution[i], reason: 'naked'};
    }
    if (cnt > 0 && cnt < fallbackCount) {
      fallbackCount = cnt;
      fallbackCell = i;
    }
  }

  // Prefer box hidden singles first (easiest visually), then row, then col.
  const orderedUnits = [
    ...units.filter(u => u.kind === 'box'),
    ...units.filter(u => u.kind === 'row'),
    ...units.filter(u => u.kind === 'col')
  ];

  for (const unit of orderedUnits) {
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << (d - 1);
      let alreadyPlaced = false;
      let possibleCell = -1;
      let possibleCount = 0;
      for (const idx of unit.cells) {
        if (board.values[idx] === d && board.solution[idx] === d) {
          alreadyPlaced = true;
          break;
        }
        if (board.values[idx] !== board.solution[idx] && (masks[idx] & bit)) {
          possibleCell = idx;
          possibleCount++;
        }
      }
      if (!alreadyPlaced && possibleCount === 1 && board.solution[possibleCell] === d) {
        return {cell: possibleCell, digit: d, reason: unit.kind};
      }
    }
  }

  if (fallbackCell >= 0) {
    return {cell: fallbackCell, digit: board.solution[fallbackCell], reason: 'cell'};
  }
  return null;
}

export function score({mistakes = 0} = {}) {
  if (mistakes <= 0) return 3;
  if (mistakes <= 2) return 2;
  return 1;
}
