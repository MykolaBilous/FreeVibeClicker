import assert from 'node:assert/strict';
import {freeLevel, makeLevel, campaignSize, levelOpen, sizeOpen} from '../app/src/main/assets/model.js';

function checkBoard({size,pieces,dependencies,required}) {
  const edgeHeads=pieces.filter(piece=>{
    const [,x,y]=piece.path.at(-1);
    return Math.min(x,y,size-1-x,size-1-y)===0;
  });
  assert(edgeHeads.length<=Math.ceil(pieces.length/10));
  assert(pieces.filter(piece=>piece.path.some(([face])=>face!==piece.face)).length>=5);
  const occupied=new Set();
  const faces=Array.from({length:6},()=>({heads:new Set(), arrows:new Set(), cells:0}));
  for (const piece of pieces) {
    faces[piece.face].heads.add(String(piece.direction));
    for (const cell of piece.path) {
      assert(!occupied.has(String(cell)));
      occupied.add(String(cell));
      faces[cell[0]].cells++;
      faces[cell[0]].arrows.add(piece.id);
    }
    assert(dependencies[piece.id].every(id=>id>piece.id));
  }
  for (const face of faces) {
    assert(face.cells>=size*size*.6 && face.cells<=size*size*.94);
    assert(face.arrows.size>=3);
    if (size>=12) assert(face.heads.size>=3);
  }
  assert(required.length/pieces.length>=.6 && required.length/pieces.length<=.8);
}

for (let level=1;level<=100;level++) {
  checkBoard(makeLevel(level));
  assert.equal(levelOpen(level),level<=84);
  assert.equal(sizeOpen(campaignSize(level)),level<=84);
}
assert.equal(campaignSize(84),40);
assert.deepEqual(new Set(Array.from({length:16},(_,i)=>campaignSize(85+i))),new Set([41,42,43,44,45,46,47,48,49,50]));
for (const seed of [0,1,2026,4294967295]) {
  const first=freeLevel(30,seed);
  assert.equal(first.seed,seed);
  assert.deepEqual(freeLevel(30,seed),first);
  assert.notDeepEqual(freeLevel(30,(seed+1)>>>0).layout.pieces,first.layout.pieces);
  checkBoard(first.layout);
}
console.log('Campaign coverage, exit directions, solvability and reproducible free boards passed.');
