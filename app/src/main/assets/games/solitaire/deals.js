// Indices in the seeded shuffle sequence with a verified path to victory.
// Builder and record games use an unrestricted shuffle.
export const solvedDeals={
  klondike:[
    12,30,1757,1579,1646,1278,1502,1702,990,1619,1574,71,7,1085,1322,1734,1191,86,1279,1554,43,
    141,107,1497,110,1059,1378,1074,1143,1447,1546,1236,1474,94,127,1062,1656,1693,1460,168,1624,1295,
    178,184,204,215,217,243,310,338,341,
    348,352,366,370,415,418,425,444,447,451,477,483,552,597,610,617,651,676,739,769,774,788,791,
    794,799,801,805,857,866,868,893,906,955
  ],
  freecell:[
    122,165,167,209,214,239,296,326,361,392,405,445,457,505,522,546,598,631,641,665,671,690,701,
    731,735,771,778,790,792,967,1008,1104,1116,1281,1314,1446,1543,1644,1677,1681,1740,1744,1776,
    1810,1920,1922,1928,1932,1997,2005,2032,2057,2168,2240,2246,2350,2566,2998,3749,3753,3818,4046,
    4049,4419,5375,5750,6052,6572,7183,7193,7222,7257,7626,8400,8867,9083,9361,9443,9624,10071,
    10325,10518,10772,11654
  ]
};

// Spider campaign deals are built backwards from eight complete suits.
// Keep two runs split until the last draw so all ten columns stay occupied.
export function campaignDeal(s,random,stockIndex){
  const pick=items=>items[random(items.length)];
  const columns=Array.from({length:10},(_,i)=>i);
  function build(){
    const piles=Array.from({length:8},(_,i)=>Array.from({length:13},(_,j)=>13*(i%s.size)+12-j));
    for(const i of [6,7]) piles.push(piles[i].splice(7+random(3)));
    const last=[[8,6,piles[8].length],[9,7,piles[9].length]];
    const stock=[],route=[];
    // Peel off a row at a time. A card can land on its own column or
    // join a run whose dealt card has already been played.
    for(let row=0;row<5;row++){
      const pending=columns.slice(), available=[], moves=[];
      const left=piles.map(p=>p.length-1);
      while(pending.length){
        const i=pending.splice(random(pending.length),1)[0];
        available.push(i);
        const to=left[i]===12 ? i : pick(available.filter(j=>left[j]));
        if(to==null) return;
        left[to]--;
        moves.push([i,to,1]);
      }
      const cards=[];
      for(const move of moves.reverse()){
        const [i,to]=move;
        cards[i]=piles[to].pop();
        if(i!==to) route.push(move);
      }
      // An accidental completion on the draw would remove the source
      // before we could move that ace to its intended destination.
      if(moves.some(([i,to])=>i!==to && piles[i].length===12 && cards[i]===piles[i].at(-1)-1)) return;
      stock.push(...cards.reverse());
      route.push([stockIndex]);
    }
    // Cover exposed singletons, reversing the moves that will flip them.
    const hidden=columns.map(()=>0);
    for(let n=0;n<44;n++){
      const sources=columns.filter(i=>piles[i].length-hidden[i]>1);
      const slots=columns.filter(i=>piles[i].length-hidden[i]===1 && hidden[i]<(i<4 ? 5 : 4));
      if(!slots.length) return;
      const room=i=>(i<4 ? 5 : 4)-hidden[i];
      const i=slots.sort((a,b)=>room(b)-room(a))[0];
      const depth=j=>piles[j].length-hidden[j];
      const to=slots.length<3 ? sources.sort((a,b)=>depth(a)-depth(b))[0] : pick(sources);
      // Peel off a whole suffix to release the last source columns too.
      const count=sources.length<=2 ? depth(to)-1 : 1;
      piles[i].push(...piles[to].splice(-count));
      hidden[i]++;
      route.push([i,to,count]);
    }
    for(const i of columns) s.piles[i]=piles[i];
    s.hidden=hidden;
    s.piles[stockIndex]=stock;
    return route.reverse().concat(last);
  }
  for(let i=0;i<100;i++){
    const route=build();
    if(route) return route;
  }
  throw new Error('Spider deal failed');
}
