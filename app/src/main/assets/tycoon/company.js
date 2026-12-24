import {chapters} from './story.js';
import {genres} from './catalog.js';
import {branchLimit,emptyRoom,restoreRoom,order,countGood,roster,staffCode} from './inventory.js';
import {hasPip,recordCompany} from '../winter/catalog.js';

// The original six keep making games in Orion. Branches work in parallel.
// Indices 0, 1, 2 always refer to coins, fans, and research, respectively.
export const buildings = [
  {name:'Портовий лофт|Harbor loft',price:4600,columns:4,rows:3},
  {name:'Артцентр|Art center',price:18000,columns:5,rows:4},
  {name:'Технопарк|Tech park',price:52000,columns:6,rows:5}
];
export const roles = [
  {name:'Розробники|Developers',price:850,output:[18,2,0],sprite:1},
  {name:'Художники|Artists',price:1100,output:[6,12,0],sprite:2},
  {name:'Дослідники|Researchers',price:1600,output:[4,1,4],sprite:5}
];
export const resources=['Монети|Coins','Фани|Fans','Наука|Research'];
export const technologies=['Автоматизація|Automation','Реклама|Advertising','Власний рушій|In-house engine'];
// Each market distributes one genre. Size, audience and price rise on
// renewal, so a player can specialize or fund a wider catalogue.
export const markets=[
  ['Київ|Kyiv',8,2000,8000],
  ['Варшава|Warsaw',24,12000,35000],
  ['Берлін|Berlin',90,90000,180000],
  ['Сеул|Seoul',350,700000,1200000],
  ['Токіо|Tokyo',1500,5000000,15000000],
  ['Сан-Франциско|San Francisco',6000,40000000,150000000]
];
export const unlocked = s => s?.chapter===chapters.length-1 && s.line===-1 && !!s.finale;
const playable = s => unlocked(s) && !s.report;
const valid = (n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n) && n>=0 && n<=max;
const count = (n,max)=>valid(n,max)?n:0;
const values = arr=>resources.map((_,i)=>count(arr?.[i]));
const sum = (x,y)=>Math.min(Number.MAX_SAFE_INTEGER,x+y);
export const people = office=>office.crew.reduce((a,b)=>a+b,0);
export const perFloor = type=>branchLimit(type).desks;
export const capacity = office=>office.rooms.reduce((n,r)=>n+r.desks,0);
export const freeSeats = room=>Math.max(0,room.pc.length-roster(room).length);
export const focusPrice = o=>120*(o.changes+1);
export const working = o=>o.rooms.reduce((n,r)=>n+Math.min(roster(r).length,r.pc.length),0);
const newFloor = ()=>({...emptyRoom(),staff:staffCode('')});

// One role digit per occupied desk, in seating order. Keep the branch totals
// for pricing and compatibility with saves made before floor assignments.
function restoreStaff(office,raw) {
  const counts=roles.map(()=>0);
  const validStaff=office.rooms.every((room,i)=>{
    const staff=raw?.[i]?.staff;
    if (!valid(staff) || !staff.toString(3).startsWith('1')) return false;
    const seats=roster(raw[i]);
    if (seats.length>room.desks) return false;
    for (const role of seats) counts[role]++;
    return true;
  });
  if (validStaff && counts.every((n,i)=>n===office.crew[i])) {
    office.rooms.forEach((room,i)=>room.staff=raw[i].staff);
    return;
  }
  // Match the old visible order at computers first, then seat waiting staff.
  const rolesInOrder=office.crew.map((n,i)=>String(i).repeat(n)).join('');
  let index=0;
  for (const room of office.rooms) {
    const seats=rolesInOrder.slice(index,index+room.pc.length);
    room.staff=staffCode(seats);
    index+=seats.length;
  }
  for (const room of office.rooms) {
    if (index===rolesInOrder.length) break;
    const seats=roster(room);
    const waiting=rolesInOrder.slice(index,index+room.desks-seats.length);
    room.staff=staffCode(seats+waiting);
    index+=waiting.length;
  }
}

export function restoreCompany(data) {
  const sites=[];
  if (Array.isArray(data?.sites)) for (const site of data.sites) {
    if (!valid(site?.type,2) || !valid(site.floors,100000) || !site.floors) continue;
    const office={type:site.type,floors:site.floors,crew:values(site.crew),focus:valid(site.focus,2)?site.focus:-1,
      changes:count(site.changes),gear:count(site.gear),plan:count(site.plan,2),color:count(site.color,2)};
    const limit=branchLimit(office.type);
    if (people(office)>limit.desks*office.floors) continue;
    office.rooms=Array.from({length:office.floors},(_,i)=>{
      if (Array.isArray(site.rooms)) return restoreRoom(site.rooms[i],limit);
      const room=emptyRoom();
      room.desks=Math.max(0,Math.min(people(office)-limit.desks*i,limit.desks));
      room.pc=Array(room.desks).fill(Math.min(4,2+office.gear));
      return room;
    });
    if (people(office)>capacity(office)) continue;
    restoreStaff(office,site.rooms);
    sites.push(office);
  }
  const active=valid(data?.active,sites.length-1)?data.active:-1;
  return {sites,active,studio:active<0 && valid(data?.studio,2)?data.studio:-1,floor:count(data?.floor,(sites[active]?.floors??1)-1),
    tech:values(data?.tech),science:count(data?.science),markets:markets.map((_,i)=>count(data?.markets?.[i])),
    stamp:count(data?.stamp),bank:values(data?.bank),round:count(data?.round),
    progress:values(data?.progress),launches:count(data?.launches)};
}

export const audienceBonus = fans=>Math.floor(5*Math.log2(1+fans/1000));
export const distribution = (c,genre)=>1+2**genre*c.markets[genre]**2;
const marketBoost = (c,k)=>10*c.markets[k]+30*c.markets[k+3];
export function marketOffer(s,genre,staff=totals(s).people) {
  const [name,minimum,audience,cost]=markets[genre];
  const level=s.company.markets[genre];
  const people=minimum*2**level,fans=audience*3**level,price=cost*4**level;
  const next=1+2**genre*(level+1)**2;
  return {name,level,people,fans,price,next,bonus:genre<3?10:30,
    ready:staff>=people && s.fans>=fans && s.coins>=price};
}
export function rates(s,o) {
  const {tech}=s.company;
  const base=resources.map((_,k)=>100+(o.type===k?50:0)+(o.focus===k?50:0)+o.gear*15+
    marketBoost(s.company,k)+(k===0?audienceBonus(s.fans):0)+tech[k]*[20,25,10][k]);
  // Apply each PC to its own worker and décor to its own floor. Averaging
  // these across the branch could lower existing income on a new hire.
  const total=[0,0,0];
  for (const room of o.rooms) {
    const staff=roster(room),busy=Math.min(staff.length,room.pc.length);
    if (!busy) continue;
    const boost=[6,7,5].map((sku,k)=>base[k]+countGood(room,sku)*5);
    for (let i=0;i<busy;i++) {
      const power=(room.pc[i]-1)*15;
      const {output}=roles[staff[i]];
      for (let k=0;k<total.length;k++) total[k]+=output[k]*(boost[k]+power);
    }
  }
  return total.map(n=>Math.round(n/100));
}

export function totals(s) {
  const studio=1+s.team+(hasPip(s)?1:0);
  const result={people:studio,seats:studio,rate:[0,0,0]};
  for (const o of s.company.sites) {
    result.people+=people(o);
    result.seats+=capacity(o);
    rates(s,o).forEach((n,i)=>result.rate[i]+=n);
  }
  return result;
}

// Keep fractional output as sixtieths. Settle using the old workforce and
// bonuses BEFORE any change, so hiring never earns retroactive income.
function elapsed(c,now) {
  return c.stamp ? Math.min(86400,Math.max(0,Math.floor(now/1000)-c.stamp)) : 0;
}
function earnings(c,rate,now) {
  const seconds=elapsed(c,now);
  return c.bank.map((n,i)=>sum(n,seconds*rate[i]));
}
export function pending(c,rate,now=Date.now()) {
  return earnings(c,rate,now).map(n=>Math.floor(n/60));
}
export function settle(s,now=Date.now()) {
  const c=s.company;
  c.bank=earnings(c,totals(s).rate,now);
  c.stamp=Math.max(c.stamp,Math.floor(now/1000));
}

export const officePrice = (c,type)=>{
  const n=c.sites.length;
  return Math.round(buildings[type].price*(1+.5*n+.04*n*n));
};
export const floorPrice = o=>Math.round(buildings[o.type].price*(.6+.23*(o.floors-1)**2));
export const gearPrice = o=>1200*(1+o.gear)**2*o.floors;
export const techPrice = (c,i)=>150*(1+c.tech[i])**2;
export function hirePrice(o,i,n) {
  // Each successive hire of the same profession costs 30 more.
  return n*(roles[i].price+30*o.crew[i]+15*(n-1));
}
export const releaseBonus = s=>unlocked(s) ?
  25*s.company.tech[2]+Math.floor(10*Math.sqrt(s.company.sites.reduce((n,o)=>n+working(o),0)))+audienceBonus(s.fans) : 0;

// One prize closes a round. The studio can always play the launch route,
// independently of branch purchases, focus, or research.
export function contracts(s) {
  const c=s.company,r=c.round,scale=1+r*.45+r*r*.04;
  return [
    {resource:r%3,target:Math.ceil([450,240,65][r%3]*scale),prize:0,amount:Math.round(1800*scale)},
    {resource:(r+1)%3,target:Math.ceil([600,300,80][(r+1)%3]*scale),prize:2,amount:Math.round(90*scale)},
    {genre:(r*5+1)%genres.length,target:1+Math.floor(Math.sqrt(r)),prize:1,amount:Math.round(1200*scale)}
  ].map(deal=>({...deal,current:deal.genre==null?c.progress[deal.resource]:c.launches}));
}
export function recordLaunch(s,genre,now) {
  if (!unlocked(s)) return;
  settle(s,now);
  if (genre===contracts(s)[2].genre) s.company.launches++;
}

function credit(s,i,n) {
  if (i===0) s.coins=sum(s.coins,n);
  if (i===1) s.fans=sum(s.fans,n);
  if (i===2) s.company.science=sum(s.company.science,n);
}

export function manage(s,action,index=0,value=0,quantity=1,now=Date.now()) {
  if (!playable(s) || !valid(index)) return false;
  const c=s.company,o=c.sites[index];
  function invest(price,apply) {
    if (!valid(price) || s.coins<price) return false;
    settle(s,now);
    s.coins-=price;
    apply();
    if (action==='acquire' || action==='hire') recordCompany(s,now);
    return true;
  }
  switch(action) {
    case 'acquire':
      if (!buildings[index]) return false;
      return invest(officePrice(c,index),()=>c.sites.push({
        type:index,floors:1,rooms:[newFloor()],crew:[0,0,0],focus:-1,changes:0,gear:0,plan:0,color:index
      }));
    case 'hire': {
      const room=index===c.active && o?.rooms[c.floor];
      if (!room || !valid(value,2) || !quantity || !valid(quantity,freeSeats(room))) return false;
      return invest(hirePrice(o,value,quantity),()=>{
        room.staff=staffCode(roster(room)+String(value).repeat(quantity));
        o.crew[value]+=quantity;
      });
    }
    case 'expand':
      return !!o && invest(floorPrice(o),()=>{o.floors++;o.rooms.push(newFloor());});
    case 'upgrade':
      return !!o && invest(gearPrice(o),()=>o.gear++);
    case 'distribute': {
      if (!markets[index]) return false;
      const offer=marketOffer(s,index);
      return offer.ready && invest(offer.price,()=>{s.fans-=offer.fans;c.markets[index]++;});
    }
    case 'focus':
      if (!o || !valid(value,2) || value===o.focus || s.fans<focusPrice(o)) return false;
      settle(s,now);
      s.fans-=focusPrice(o);
      o.focus=value;
      o.changes++;
      return true;
    case 'research': {
      if (!valid(index,2) || c.science<techPrice(c,index)) return false;
      settle(s,now);
      c.science-=techPrice(c,index);
      c.tech[index]++;
      return true;
    }
    case 'payout': {
      const amounts=pending(c,totals(s).rate,now);
      if (!amounts.some(Boolean)) return false;
      settle(s,now);
      amounts.forEach((n,i)=>{
        c.bank[i]%=60;
        c.progress[i]=sum(c.progress[i],n);
        credit(s,i,n);
      });
      return true;
    }
    case 'deal': {
      const d=contracts(s)[index];
      if (!d || d.current<d.target) return false;
      settle(s,now);
      credit(s,d.prize,d.amount);
      c.round++;
      recordCompany(s,now);
      c.progress=[0,0,0];
      c.launches=0;
      return true;
    }
    default:return false;
  }
}

// Exchange one pair, including when both floors are full. Desks and
// equipment stay put. A swap can change which roles have a working PC.
export function exchange(s,otherFloor,here,there,now=Date.now()) {
  const c=s.company,o=c.sites[c.active];
  if (!playable(s) || !o || !valid(otherFloor,o.floors-1) || otherFloor===c.floor ||
      !valid(here,2) || !valid(there,2) || here===there) return false;
  const a=o.rooms[c.floor],b=o.rooms[otherFloor];
  if (!roster(a).includes(here) || !roster(b).includes(there)) return false;
  settle(s,now);
  a.staff=staffCode(roster(a).replace(here,there));
  b.staff=staffCode(roster(b).replace(there,here));
  return true;
}

export function supply(s,action,sku=0,n=1,slot=-1,now=Date.now()) {
  return order(s,action,sku,n,slot,()=>{if(unlocked(s)) settle(s,now);});
}
