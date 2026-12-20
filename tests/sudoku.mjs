import assert from 'node:assert/strict';
import {sudokuEnglish} from '../app/src/main/assets/games/sudoku/locales.js';
import {
  blankCount,
  boxOf,
  campaignBoard,
  canContinue,
  colOf,
  conflictingPeers,
  countSolutions,
  digitCounts,
  eraseCell,
  filledCorrect,
  freeBoard,
  hintFor,
  isCellWrong,
  lastLevel,
  peers,
  playDigit,
  remainingCells,
  rowOf,
  score,
  sudokuRange,
  sudokuSizes,
  tierForSize,
  undoMove
} from '../app/src/main/assets/games/sudoku/model.js';

function assertValidSolution(grid) {
  assert.equal(grid.length, 81);
  for (let i = 0; i < 9; i++) {
    const row = new Set(), col = new Set(), box = new Set();
    const br = ((i / 3) | 0) * 3, bc = (i % 3) * 3;
    for (let j = 0; j < 9; j++) {
      const rv = grid[i * 9 + j];
      const cv = grid[j * 9 + i];
      const bv = grid[(br + ((j / 3) | 0)) * 9 + bc + (j % 3)];
      assert.ok(rv >= 1 && rv <= 9);
      row.add(rv);
      col.add(cv);
      box.add(bv);
    }
    assert.equal(row.size, 9);
    assert.equal(col.size, 9);
    assert.equal(box.size, 9);
  }
}

assert.equal(lastLevel, 100);
assert.deepEqual(sudokuSizes, Array.from({length: 22}, (_, i) => 14 + 2 * i));
assert.deepEqual(sudokuRange.open, sudokuSizes.slice(0, 19));
assert.deepEqual(sudokuRange.locked, [52, 54, 56]);
for (const lockedSize of sudokuRange.locked) {
  assert.throws(() => freeBoard(lockedSize, 7), RangeError);
}

const seenGivens = new Set();
for (let level = 1; level <= lastLevel; level++) {
  const board = campaignBoard(level);
  assert.deepEqual(board, campaignBoard(level));
  const expectedBlanks = blankCount(level);
  assert.equal(sudokuRange.allows(expectedBlanks), level <= 84);
  assert.equal(board.givens.filter(v => v === 0).length, expectedBlanks);
  assertValidSolution(board.solution);
  assert.equal(countSolutions(board.givens, 2), 1, `Level ${level} must have a unique solution`);
  seenGivens.add(board.givens.join(''));

  // Verify hints solve every campaign level cleanly in exact blankCount steps
  let steps = 0;
  while (remainingCells(board) > 0) {
    const hint = hintFor(board);
    assert.ok(hint, `Missing hint on level ${level}`);
    const res = playDigit(board, hint.cell, hint.digit, false);
    assert.ok(res?.correct);
    steps++;
    assert.ok(steps <= expectedBlanks);
  }
  assert.equal(steps, expectedBlanks);
  assert.equal(filledCorrect(board), board.total);
  assert.deepEqual(Array.from(digitCounts(board).slice(1)), Array(9).fill(9));
}
assert.equal(seenGivens.size, 100);

// Seeded free-play reproducibility & independence
for (const seed of [0, 1, 2026, 4294967295]) {
  const a = freeBoard(34, seed);
  assert.equal(a.seed, seed);
  assert.deepEqual(freeBoard(34, seed), a);
  assert.notDeepEqual(freeBoard(34, (seed + 1) >>> 0).givens, a.givens);
  assert.equal(countSolutions(a.givens, 2), 1);
}

// Notes, peer-note auto-cleanup, undo restoration, mistakes, erase, and star scoring
const sample = freeBoard(20, 42);
const targetCell = sample.givens.findIndex(v => v === 0);
const correctDigit = sample.solution[targetCell];
const wrongDigit = (correctDigit % 9) + 1;
const peerEmpty = Array.from(peers[targetCell]).find(p => sample.givens[p] === 0);
assert.notEqual(peerEmpty, undefined);

// Add note on peer that matches correctDigit, plus another note
playDigit(sample, peerEmpty, correctDigit, true);
playDigit(sample, peerEmpty, wrongDigit, true);
assert.ok(sample.notes[peerEmpty] & (1 << (correctDigit - 1)));

// Enter wrong digit on targetCell -> increments mistakes, marks wrong
const bad = playDigit(sample, targetCell, wrongDigit, false);
assert.equal(bad.correct, false);
assert.equal(isCellWrong(sample, targetCell), true);
assert.equal(sample.mistakes, 1);
assert.ok(conflictingPeers(sample, targetCell).every(p => rowOf(p) === rowOf(targetCell) || colOf(p) === colOf(targetCell) || boxOf(p) === boxOf(targetCell)));

// Hint prioritizes fixing the wrong cell
assert.deepEqual(hintFor(sample), {cell: targetCell, digit: correctDigit, reason: 'fix'});

// Erase wrong cell
assert.ok(eraseCell(sample, targetCell));
assert.equal(sample.values[targetCell], 0);

// Place correct digit -> automatically clears correctDigit note from peerEmpty
const good = playDigit(sample, targetCell, correctDigit, false);
assert.equal(good.correct, true);
assert.equal(sample.notes[peerEmpty] & (1 << (correctDigit - 1)), 0);
assert.ok(sample.notes[peerEmpty] & (1 << (wrongDigit - 1)));

// Undo restores targetCell AND restores the cleared note on peerEmpty (while preserving mistake count)
undoMove(sample);
assert.equal(sample.values[targetCell], 0);
assert.ok(sample.notes[peerEmpty] & (1 << (correctDigit - 1)));
assert.equal(sample.mistakes, 1);
assert.equal(canContinue(sample), true);

assert.equal(score({mistakes: 0}), 3);
assert.equal(score({mistakes: 1}), 2);
assert.equal(score({mistakes: 2}), 2);
assert.equal(score({mistakes: 3}), 1);
for (const blanks of sudokuSizes) {
  assert.ok(sudokuEnglish[tierForSize(blanks)]);
}

console.log('Sudoku campaign uniqueness, seeded free boards, notes, undo and hints passed.');
