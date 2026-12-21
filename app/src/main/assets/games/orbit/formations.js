import {seededRandom} from '../../random.js';

export const baseSeed=71832;
export const brickWidth=27, brickHeight=12;
export const pitchX=29, pitchY=15;
export const capsules=['wide','shrink','split','magnet','guns','shield','heart','slow','fast','tiny','fire'];

// Each row runs from the left edge to the center. Mirroring the silhouette
// leaves deliberate entrances from below and tunnels through the formation.
const silhouettes=[
  // Manta
  ['#....#','##..##','######','######','.###.#','..####','...###','...#.#'],
  // Orbital ring
  ['...###','..####','.###..','###...','###...','.###..','..####','...###'],
  // Twin towers
  ['#.#.#.','#####.','#####.','.###..','.#####','.#####','#####.','##.##.'],
  // Comet
  ['####..','######','.#####','..##.#','...###','.#####','####..','##....'],
  // Invader
  ['.#....','..####','.#####','###.##','######','..###.','.##.##','##..##'],
  // Diamond
  ['....##','...###','..##.#','.##.##','##.###','.##.##','..####','...###','....##'],
  // Launchpad
  ['##..##','##.###','##.###','##.###','######','######','###..#','##..##'],
  // Butterfly
  ['##....','####..','######','.##.##','...###','.#####','####.#','###...'],
  // Pulsar
  ['.#..##','###.##','.#####','####..','####..','.#####','###.##','.#..##'],
  // Hourglass
  ['######','.#####','..####','...###','....##','...###','..####','.#####','######'],
  // Crown
  ['#....#','##..##','###.##','######','.#####','.##.#.','.#####','######'],
  // Nested chevrons
  ['##..##','###..#','.###..','#.###.','##.###','###.##','.###.#','..###.','...###'],
  // Capsules
  ['.###..','#####.','##.##.','######','######','##.##.','#####.','.###..'],
  // Star
  ['.....#','....##','...###','######','.#####','..####','.###.#','###...'],
  // Channels
  ['###.##','###.##','..#.##','..####','####..','##.#..','##.###','##.###'],
  // Gate
  ['######','######','##..##','##.#..','##.###','##.###','##....','###..#']
];

export function formation(size,seed){
  const random=seededRandom(seed);
  const pattern=silhouettes[((seed-baseSeed-1)>>>0)%silhouettes.length];
  const hue=random(8),style=random(4);
  const blocks=[];
  for(let row=0;row<size;row++){
    const mask=pattern[Math.round(row*(pattern.length-1)/(size-1))];
    for(let col=0;col<12;col++){
      const wing=Math.min(col,11-col);
      if(mask[wing]!== '#') continue;
      const band=[row,row+wing,Math.abs(2*row-size+1)+wing,Math.floor(row/2)+Math.floor(wing/2)][style];
      blocks.push({x:7+pitchX*col,y:46+pitchY*row,color:(hue+band)%8,kind:'plain',hp:1});
    }
  }
  const pool=blocks.slice();
  const take=items=>items.splice(random(items.length),1)[0];
  const front=blocks.filter(b=>b.y===blocks.at(-1).y);
  const first=take(front);
  first.drop='wide';
  pool.splice(pool.indexOf(first),1);
  // Deal two expansions and two reductions per deck. Keep the drops
  // separate from bombs and armor so every marker stays readable.
  const deck=[];
  for(let i=1;i<Math.ceil(blocks.length*.26);i++){
    if(!deck.length) deck.push(...capsules,'shrink',...(i===1 ? [] : ['wide']));
    take(pool).drop=take(deck);
  }
  for(let i=0;i<Math.floor(blocks.length*.12);i++){
    const b=take(pool);
    b.kind=i%2 ? 'armor' : 'bomb';
    b.hp=b.kind==='armor' ? 2 : 1;
  }
  return {blocks,first};
}
