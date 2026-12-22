import {seededRandom} from '../../random.js';
import {variant} from '../../shared/record-run.js';

export const baseSeed=71832;
export const brickWidth=27, brickHeight=12;
export const pitchX=29, pitchY=15;
export const capsules=['wide','shrink','split','magnet','guns','shield','heart','slow','fast','tiny','large','fire'];
// Atlas cells indexed by remaining hits. No badges are overlaid on the crystals.
export const crystal=[null,5,0,3,2];
export const bombColor=1, prismColor=6;
export const unlock={red:2,bomb:3,green:6,gold:12,prism:18,steel:25};

// Half silhouettes, outside to center. Stretch the rows as the campaign grows.
const silhouettes=[
  // Solar wings
  ['#....#','##..##','###.##','######','.#####','..##.#','...###','....##'],
  // Observatory
  ['..####','.#####','##...#','##..##','######','##..##','.####.','..###.'],
  // Twin rockets
  ['..#..#','.###.#','.#####','.###..','#####.','######','#.#.##','..#.##'],
  // Spiral
  ['..####','.#####','###...','##.###','##.###','##...#','.#####','..####'],
  // Moon gate
  ['.#####','######','###..#','##..##','##.###','##...#','###...','####..'],
  // Ice comet
  ['###..#','.##.##','..####','...###','..##.#','.###.#','###.##','##..##'],
  // Faceted star
  ['....##','.#.###','######','.####.','..####','.##.##','###.##','#....#'],
  // Spokes
  ['##.#..','##.###','..####','###..#','######','..##.#','###.##','##.###'],
  // Rings
  ['...###','.#####','###..#','##.###','##.###','###..#','.#####','...###'],
  // Double helix
  ['###..#','.#####','..####','.####.','###...','####..','.#####','..####'],
  // Citadel
  ['#.#..#','###.##','######','##.###','##..##','######','###.##','#.#.#.'],
  // Crescent
  ['.#####','######','###..#','##..##','###...','.###..','..####','...###'],
  // Lantern
  ['..####','...###','.#####','##.#.#','##.###','.#####','...###','..####'],
  // Waves
  ['.#..##','###..#','####..','#.####','##.###','###.##','.#####','..##.#'],
  // Eclipse
  ['..####','.#####','###...','######','###.##','###...','.#####','..####'],
  // Armada
  ['.#...#','###.##','######','..##.#','.#####','##..##','######','.#..#.']
];

export function formation(size,seed,level,run){
  const random=seededRandom(seed);
  const pattern=run ? variant(run.series,run.streak,silhouettes)
    : silhouettes[((seed-baseSeed-1)>>>0)%silhouettes.length];
  const style=random(4);
  const pairs=[];
  for(let row=0;row<size;row++){
    const mask=pattern[Math.round(row*(pattern.length-1)/(size-1))];
    for(let col=0;col<6;col++){
      if(mask[col]!== '#') continue;
      const band=[row, row+col, Math.abs(2*row-size+1)+col, row-col][style];
      const pair=[col,11-col].map(c=>({x:7+pitchX*c,y:46+pitchY*row,kind:'plain',color:crystal[1],hp:1}));
      pairs.push({row,col,band,pair});
    }
  }

  // Reserve the lowest central pair for an easy first shot. Steel sits at
  // the top of its column so it can never screen a target from both lasers.
  const opening=pairs.at(-1);
  const first=opening.pair[random(2)];
  first.drop='wide';
  const take=items=>items.splice(random(items.length),1)[0];
  const walls=[];
  const peaks=pairs.filter(p=>p!==opening && p===pairs.find(q=>q.col===p.col));
  if(level>=unlock.steel){
    const count=1+Math.floor((level-unlock.steel)/25);
    for(let i=0;i<count && peaks.length;i++){
      const peak=take(peaks);
      pairs.splice(pairs.indexOf(peak),1);
      for(const {x,y} of peak.pair) walls.push({x,y,kind:'steel'});
    }
  }

  const pool=pairs.filter(p=>p!==opening);
  function special(count,kind,color){
    for(let i=0;i<count;i++){
      for(const b of take(pool).pair) Object.assign(b,{kind,color});
    }
  }
  if(level>=unlock.prism) special(1+Math.floor((level-unlock.prism)/20),'prism',prismColor);
  if(level>=unlock.bomb) special(Math.ceil(pairs.length*.06),'bomb',bombColor);

  // Contiguous bands create readable layers. Share the higher tiers across
  // the pattern, keeping most of the front line quick to clear.
  pool.sort((a,b)=>a.band-b.band || a.row-b.row);
  const tough=Math.min(.64,.14+level*.006);
  const green=Math.min(.34,.05+(level-unlock.green)*.004);
  const gold=Math.min(.14,.025+(level-unlock.gold)*.0015);
  for(const [i,{pair}] of pool.entries()){
    const rank=i/pool.length;
    const hp=level>=unlock.gold && rank<gold ? 4 :
      level>=unlock.green && rank<green ? 3 :
      level>=unlock.red && rank<tough ? 2 : 1;
    for(const b of pair) {b.hp=hp;b.color=crystal[hp];}
  }

  const blocks=pairs.flatMap(p=>p.pair);
  const available=blocks.filter(b=>b.kind==='plain' && b!==first);
  const deck=[];
  // Include two expansions and two reductions per deck. Starting with the
  // first prism, also guarantee a weapon in the front half of the board.
  if(level>=unlock.prism){
    const front=available.filter(b=>b.y>=46+pitchY*Math.floor(size/2));
    const weapon=take(front.length ? front : available.slice());
    weapon.drop='guns';
    available.splice(available.indexOf(weapon),1);
  }
  for(let i=1;i<Math.ceil(blocks.length*.26);i++){
    if(!deck.length) deck.push(...capsules,'shrink',...(i===1 ? [] : ['wide']));
    take(available).drop=take(deck);
  }
  return {blocks,walls,first};
}
