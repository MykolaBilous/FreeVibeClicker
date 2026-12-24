import {gameKey} from '../shared/storage.js';
import {campaignLength} from '../shared/campaign.js';
import {decorations,exclusives,endTime,shop,multiplier,winCoins,recordCompany,companyMissions,levelXP,maxTier} from './catalog.js';

export {endTime,shop,winCoins,levelXP,maxTier};

export const missions=[
  {id:'stalls',goal:3,count:w=>Object.keys(w.wins).filter(k=>w.wins[k]>0).length,flakes:3},
  {id:'rink',goal:10,count:w=>w.victories,flakes:5},
  {id:'bridge',goal:15,count:w=>w.newStars,flakes:6},
  {id:'hill',goal:5,count:w=>w.perfect,flakes:8},
  {id:'santa',goal:30,count:w=>w.victories,flakes:12},
  ...companyMissions
];

export function tier(w) {
  return Math.min(maxTier,Math.floor(w.xp/levelXP));
}

export function prize(n,paid) {
  if (!Number.isInteger(n) || n<1 || n>maxTier || (!paid && n%5)) return null;
  const milestone=n%5===0;
  const coins=milestone ? (paid?500:300)*(1+n/5)/2 : 100+25*Math.floor(n/5);
  const flakes=milestone ? (paid?5:2)+n/5 : n%3===0 ? 3 : 0;
  const id=(paid?'p':'f')+n;
  const item=exclusives.find(x=>x.gift===id);
  return {id,paid,n,coins,flakes,item,art:item?.art??(milestone?(paid?5:2):flakes?4:3)};
}

// Keep claimed amounts fixed in the UI as a company grows.
export const valueOfGift=(s,p)=>count(s.winter.receipts[p.id]) || (p.coins??0)*multiplier(s);
export const prizes=Array.from({length:maxTier},(_,i)=>[prize(i+1,false),prize(i+1,true)]).flat().filter(Boolean);
export const available=(w,paid)=>prizes.filter(p=>p.n<=tier(w) && (!p.paid||paid) && !w.claimed.includes(p.id));
export const readyMissions=w=>missions.filter(m=>!w.claimed.includes(m.id) && m.count(w)>=m.goal);
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const studioKey=gameKey('studio');

function addStars(w,id,level,score) {
  if (!Number.isInteger(level) || level<1 || level>campaignLength || ![1,2,3].includes(score)) return 0;
  const key=id+'/'+level;
  const extra=score-count(w.best[key]);
  if (extra<=0) return 0;
  w.best[key]=score;
  w.flakes+=extra;
  return extra;
}

function restoreWinter(data) {
  const w=data?.season===1?data:!data?.season?{decor:data?.decor,displayed:data?.displayed}:{};
  const mask=(1<<decorations.length)-1;
  return {season:1,flakes:count(w.flakes),xp:count(w.xp),wins:{...w.wins},best:{...w.best},
    victories:count(w.victories),newStars:count(w.newStars),perfect:count(w.perfect),
    branches:count(w.branches),staff:count(w.staff),deals:count(w.deals),
    claimed:Array.isArray(w.claimed)?[...w.claimed]:[],receipts:{...w.receipts},
    decor:count(w.decor)&mask,displayed:count(w.displayed)&count(w.decor)&mask};
}

function grant(s,p) {
  const w=s.winter;
  if (p.item?.bit) {
    w.decor|=p.item.bit;
    w.displayed|=p.item.bit;
  }
  const coins=valueOfGift(s,p);
  w.receipts[p.id]=coins;
  return coins;
}

// Original season-one claims had no coin receipt. Pay only the difference,
// without granting snowflakes a second time or requiring another subscription.
function upgradeClaims(s) {
  let changed=false;
  for (const p of prizes) {
    if (!s.winter.claimed.includes(p.id) || Object.hasOwn(s.winter.receipts,p.id)) continue;
    const n=p.n;
    const old=n%5===0?(p.paid?120:60)+n*4:n%3===0?0:25+5*Math.floor(n/5);
    s.coins+=grant(s,p)-old;
    changed=true;
  }
  return changed;
}

// The studio and the fair are mutually exclusive. Save each grant and its
// receipt in the same record as the funds that are used to furnish the studio.
export function createWinter(storage,profile,games,now=Date.now) {
  const ids=new Set(games.map(g=>g.id));
  let failed=false;
  function read() {
    const s=storage.read(studioKey)??{};
    return {...s,coins:Number.isSafeInteger(s.coins)&&s.coins>=0?s.coins:120,
      collected:count(s.collected),winter:restoreWinter(s.winter)};
  }
  function save(s) {
    failed=storage.write(studioKey,s)===false;
  }
  function credit(s) {
    const wins=Math.max(0,profile.totalWins-s.collected);
    const amount=wins*winCoins(s);
    s.coins+=amount;
    s.collected+=wins;
    return amount;
  }
  function sync() {
    const s=read();
    let changed=credit(s)>0;
    if (upgradeClaims(s)) changed=true;
    if (recordCompany(s,now())) changed=true;
    // Import historical ratings as currency once. They are not new season wins.
    if (now()<endTime) for (const id of ids) {
      const data=storage.read(gameKey(id));
      const ratings=id==='arrow-cube'?data?.campaign?.stars:data?.stars;
      for(const [level,score] of Object.entries(ratings??{})) {
        if(addStars(s.winter,id,Number(level),score)) changed=true;
      }
    }
    if(changed) save(s);
  }
  sync();
  return {
    read, get failed(){return failed;},
    win(id,level,score) {
      const s=read(), w=s.winter;
      if (!ids.has(id)) return;
      const coins=credit(s);
      if (!coins) return;
      let flakes=0,xp=0;
      if (now()<endTime) {
        flakes=addStars(w,id,level,score);
        w.victories++;
        w.wins[id]=count(w.wins[id])+1;
        w.newStars+=flakes;
        if(score===3 && level) w.perfect++;
        xp=Math.min(10+flakes*5,Math.max(0,maxTier*levelXP-w.xp));
        w.xp+=xp;
      }
      save(s);
      return {coins,flakes,xp};
    },
    claim(id,paid) {
      const s=read(), w=s.winter;
      const rewards=[...available(w,paid),...readyMissions(w)].filter(p=>id==='all'||p.id===id);
      if(!rewards.length) return;
      const result={coins:0,flakes:0};
      for(const p of rewards) {
        result.coins+=grant(s,p);
        if (p.item) (result.items??=[]).push(p.item);
        result.flakes+=p.flakes;
        w.claimed.push(p.id);
      }
      w.flakes+=result.flakes;
      s.coins+=result.coins;
      save(s);
      return result;
    },
    purchase(id) {
      const s=read(),w=s.winter;
      const item=shop.find(item=>item.id===id);
      if(!item || item.price>w.flakes || (w.decor & item.bit)) return false;
      w.flakes-=item.price;
      if(item.coins) s.coins+=item.coins*multiplier(s);
      else {
        w.decor|=item.bit;
        w.displayed|=item.bit;
      }
      save(s);
      return true;
    },
    toggle(id) {
      const s=read(),item=decorations.find(d=>d.id===id);
      if(!item || !(s.winter.decor & item.bit) || s.depot?.display?.[item.sku-8]==='stock') return;
      s.winter.displayed^=item.bit;
      save(s);
    }
  };
}
