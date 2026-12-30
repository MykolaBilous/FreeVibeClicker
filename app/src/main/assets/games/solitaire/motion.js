import {fly,openingDeal} from '../../shared/card-motion.js';
import {background,layout,paintCard} from './art.js';
import {HOME,STOCK,WASTE,DONE} from './model.js';

// Only the visible position is needed. Never copy the growing move log.
export function position(s){
  return {id:s.id,size:s.size,hidden:s.hidden.slice(),wasteCount:s.wasteCount,piles:s.piles.map(p=>p.slice())};
}

export function deal(s,board){
  const {w,h,width,top,slots,rect}=board;
  const cards=[];
  const rows=Math.max(...s.piles.slice(0,s.hidden.length).map(p=>p.length));
  for(let row=0;row<rows;row++){
    s.hidden.forEach((down,i)=>{
      if(row>=s.piles[i].length) return;
      cards.push({value:row<down ? 'back' : s.piles[i][row],to:rect(i,row),
        step:row<s.piles[i].length-1 ? slots[i].step : h});
    });
  }
  const deck=slots[STOCK] ?? {x:(width-w)/2,y:top,w,h};
  const opening=openingDeal(cards,deck,'back',!slots[STOCK]);
  return {
    duration:opening.duration,
    draw(ctx,elapsed,sprite){
      background(ctx,s,board,sprite);
      opening.draw(ctx,elapsed,sprite,({value,to,step})=>paintCard(ctx,sprite,value,to,step));
    }
  };
}

const clamp=p=>Math.min(1,Math.max(0,p));

// Each flight is tied to a pile and row, not a card value. Spider has
// multiple identical cards, sometimes even in the same deal.
function phase(before,after,board,moves,drag){
  const start=layout(before,board.width,board.height);
  const end=layout(after,board.width,board.height);
  const remaining=before.piles.map(p=>p.length);
  const paths=[];
  const above=[];
  const [first,dest]=moves[0];
  const collecting=dest===DONE, recycling=dest===STOCK;
  const travel=drag ? 155 : collecting ? 300 : moves.length>1 ? 225 : 245;
  const delay=collecting ? 13 : recycling ? 9 : first===STOCK ? 34 : Math.min(65,735/moves.length);
  for(const [i,to,n] of moves){
    remaining[i]-=n;
    for(let k=0;k<n;k++){
      const j=remaining[i]+(i===STOCK ? n-1-k : k);
      const value=before.piles[i][j];
      const from=drag ? {...start.rect(i,j),x:drag.x,y:drag.y+k*drag.step} : start.rect(i,j);
      const target=to===DONE ? {x:end.x(2+before.piles[DONE].length/13+Math.floor(paths.length/13)),
        y:end.top,w:end.w,h:end.h} : end.rect(to,after.piles[to].length-n+k);
      const wait=(first===STOCK || recycling || collecting ? paths.length : paths.length-k)*delay;
      paths.push({value,from,target,wait,i,j,edge:to===WASTE && k<n-1,uncover:above[i] ?? 0});
      above[i]=wait;
    }
  }
  const duration=travel+paths.at(-1).wait;
  const still=[];
  start.slots.forEach((slot,i)=>{
    if(i===STOCK) return;
    const count=remaining[i];
    const first=i===WASTE ? Math.min(start.wasteStart,count-1) : i>=HOME ? count-1 : 0;
    for(let j=Math.max(0,first);j<count;j++){
      const from=start.rect(i,j), to=end.rect(i,j);
      const value=j<after.hidden[i] ? 'back' : before.piles[i][j];
      const flip=j<before.hidden[i] && j>=after.hidden[i];
      const edge=i===WASTE && j<count-1;
      const compressed=i<HOME && j<count-1;
      still.push({value,from,to,edge,flip,compressed});
    }
  });
  return {
    duration,
    draw(ctx,elapsed,sprite){
      background(ctx,collecting || recycling ? before : after,end,sprite);
      const t=1-(1-clamp(elapsed/travel))**3;
      for(const {value,from,to,edge,flip,compressed} of still){
        const x=from.x+(to.x-from.x)*t, y=from.y+(to.y-from.y)*t;
        const r={x,y,w:to.w,h:to.h};
        const p=clamp((elapsed/duration-.28)/.66);
        if(flip && p<1) fly(ctx,sprite(value),r,r,p,sprite('back'),.16);
        else paintCard(ctx,sprite,value,r,compressed ? from.step+(to.step-from.step)*t : to.h,edge);
      }
      // Pending moves in a cascade are still on the table, bottom first.
      for(let k=paths.length-1;k>=0;k--){
        const {i,j,value,from,wait,uncover}=paths[k];
        if(elapsed>=wait || i===STOCK) continue;
        if(i===WASTE && j<start.wasteStart && uncover>elapsed) continue;
        paintCard(ctx,sprite,value,from,i<HOME && uncover>elapsed ? from.step : from.h,
          i===WASTE && uncover>elapsed);
      }
      for(const {i,value,from,target,wait,edge} of paths){
        const p=(elapsed-wait)/travel;
        if(p<0) continue;
        if(p>=1){
          paintCard(ctx,sprite,recycling ? 'back' : value,target,target.h,edge);
        }else if(recycling){
          fly(ctx,sprite('back'),from,target,p,sprite(value));
        }else{
          fly(ctx,sprite(value),from,target,p,i===STOCK ? sprite('back') : null,drag ? .32 : 1);
        }
      }
    }
  };
}

// The victory clock scales the whole sequence to a single, bounded finale.
export function sequence(steps){
  return {
    duration:steps.reduce((total,step)=>total+step.duration,0),
    draw(ctx,elapsed,sprite){
      for(const step of steps){
        if(elapsed<=step.duration) return step.draw(ctx,elapsed,sprite);
        elapsed-=step.duration;
      }
    }
  };
}

// Reconstruct the instant between landing and sweeping a completed suit.
// The model has already committed the whole move, even during animation.
export function transition(before,after,board,moves,drag){
  const [from,to,n]=moves[0];
  const stock=before.piles[STOCK].length;
  if(from===STOCK){
    if(!stock) moves=before.piles[WASTE].map(()=>[WASTE,STOCK,1]);
    else if(before.id==='spider') moves=before.hidden.map((_,i)=>[STOCK,i,1]);
    else moves=[[STOCK,WASTE,after.wasteCount]];
  }
  const completed=after.piles[DONE].length-before.piles[DONE].length;
  if(!completed) return phase(before,after,board,moves,drag);
  const landing=position(after);
  landing.piles[DONE]=before.piles[DONE];
  const clears=[];
  let offset=before.piles[DONE].length;
  const columns=from===STOCK ? before.hidden.keys() : [from,to];
  for(const i of columns){
    const change=from===STOCK ? 1 : i===from ? -n : n;
    if(before.piles[i].length+change===after.piles[i].length) continue;
    landing.hidden[i]=before.hidden[i];
    landing.piles[i].push(...after.piles[DONE].slice(offset,offset+13));
    offset+=13;
    for(let j=0;j<13;j++) clears.push([i,DONE,1]);
  }
  const play=phase(before,landing,board,moves,drag);
  const sweep=phase(landing,after,board,clears);
  return sequence([play,sweep]);
}
