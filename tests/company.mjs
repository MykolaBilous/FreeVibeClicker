import assert from 'node:assert/strict';
import {restore,start,work,decide,deciding,publish,advance} from '../app/src/main/assets/tycoon/model.js';
import {chapters} from '../app/src/main/assets/tycoon/story.js';
import * as biz from '../app/src/main/assets/tycoon/company.js';
import {roster,staffCode} from '../app/src/main/assets/tycoon/inventory.js';
import {pieces,saveLayout,moveItem} from '../app/src/main/assets/tycoon/room.js';

const legacy={hardware:4,software:4,team:5,office:3,chapter:chapters.length-1,line:0,
  coins:9000000,finale:1,releases:8,fans:2200,decor:7,winter:{displayed:7,decor:7}};
function reload(s) {
  const saved=restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(saved,s);
  return saved;
}
const s=restore(legacy);
let now=1000000;
const act=(action,i,v,n)=>biz.manage(s,action,i,v,n,now);
const c=s.company;
assert.equal(act('acquire',0),false);
advance(s,true);
assert.ok(biz.unlocked(s));
assert.equal(biz.totals(s).people,6);
assert.equal(act('acquire',3),false);
const cash=s.coins,price=biz.officePrice(c,0);
assert.ok(act('acquire',0));
assert.equal(s.coins,cash-price);
assert.ok(biz.officePrice(c,0)>price);
const port=c.sites[0];
assert.equal(biz.capacity(port),0);
assert.equal(biz.people(port),0);
assert.equal(act('hire',0,0,1),false);
const supply=(action,sku,n)=>biz.supply(s,action,sku,n,-1,now);
c.active=0;
assert.ok(supply('seat',0,12));
assert.equal(act('hire',0,0,1),false);
assert.ok(supply('install',1,12));
assert.ok(act('hire',0,0,1));
assert.ok(act('focus',0,0));
const initial=biz.rates(s,port);
assert.equal(act('distribute',0),false);
assert.equal(act('hire',0,1,12),false);
assert.equal(act('hire',0,3,1),false);
assert.equal(act('hire',0,1,-1),false);
assert.equal(act('hire',0,1,0),false);
now+=60000;
assert.ok(act('hire',0,1,4));
assert.ok(act('hire',0,2,7));
assert.equal(biz.people(port),12);
assert.equal(biz.freeSeats(port.rooms[0]),0);
assert.equal(act('hire',0,2,1),false);
assert.deepEqual(biz.pending(c,biz.totals(s).rate,now),initial);
const base=biz.rates(s,port);
now+=60000;
assert.ok(act('focus',0,2));
const focused=biz.rates(s,port);
assert.ok(focused[0]<base[0] && focused[2]>base[2]);
assert.equal(act('focus',0,2),false);
assert.equal(act('focus',0,3),false);
assert.deepEqual(biz.pending(c,focused,now),base.map((n,i)=>n+initial[i]));
const before=s.coins;
assert.ok(act('payout'));
assert.equal(s.coins,before+initial[0]+base[0]);
assert.equal(c.science,base[2]);
assert.equal(act('payout'),false);
assert.equal(act('research',2),false);
assert.ok(act('upgrade',0));
assert.ok(biz.rates(s,port).every((n,i)=>n>focused[i]));
assert.ok(act('expand',0));
assert.equal(biz.capacity(port),12);
assert.equal(port.rooms[1].desks,0);
assert.ok(act('acquire',1));
assert.ok(act('acquire',2));
c.active=2;
assert.ok(supply('seat',0,10));
assert.ok(supply('install',2,10));
assert.ok(act('hire',2,2,10));
assert.equal(biz.totals(s).people,28);
assert.equal(biz.totals(s).seats,28);
const rate=biz.totals(s).rate;
assert.deepEqual(biz.pending(c,rate,now-1000),[0,0,0]);
now+=3*86400000;
assert.deepEqual(biz.pending(c,rate,now),rate.map(n=>n*1440));
assert.ok(act('payout'));
assert.equal(act('payout'),false);
const points=c.science;
assert.ok(act('research',2));
assert.equal(c.science,points-150);
assert.ok(biz.totals(s).rate[2]>rate[2]);
assert.ok(act('deal',1));
assert.equal(act('deal',0),false);
assert.equal(c.round,1);
assert.ok(biz.contracts(s).every(d=>d.current===0));
assert.equal(act('distribute',5),false);
const fans=s.fans;
assert.ok(act('distribute',0));
assert.equal(s.fans,fans-2000);
assert.equal(biz.distribution(c,0),2);
assert.equal(act('distribute',2),false);
assert.equal(biz.distribution(c,1),1);
c.active=0;c.floor=1;
reload(s);

function launch(s,genre) {
  assert.ok(start(s,genre,1,0));
  while (s.project.phase<3) {
    if (deciding(s.project)) assert.ok(decide(s,1));
    else assert.ok(work(s,s.project.slot));
  }
  assert.ok(publish(s,now));
  assert.ok(!biz.manage(s,'expand',0));
  s.report=false;
  return s.portfolio[0].sales;
}
const copy=reload(s);
copy.company.markets[0]=0;
assert.ok(Math.abs(launch(s,0)-2*launch(copy,0))<=1);
assert.equal(c.launches,1);
launch(s,0);
assert.ok(act('deal',2));
assert.equal(c.round,2);
assert.equal(c.launches,0);
reload(s);

// In old saves, the first PCs across all floors were filled in role order.
const migrated=restore({...legacy,line:-1,company:{active:0,floor:1,sites:[{
  type:0,floors:2,crew:[1,2,1],rooms:[{desks:3,pc:[1,1]},{desks:2,pc:[2,2]}]
}]}});
const oldOffice=migrated.company.sites[0];
assert.deepEqual(oldOffice.rooms.map(roster),['01','12']);
assert.equal(biz.manage(migrated,'hire',0,0),false);
assert.ok(biz.supply(migrated,'seat'));
assert.ok(biz.supply(migrated,'install',1));
const actors=(s,floor)=>pieces(s,{office:s.company.sites[0],floor}).filter(x=>x.desk).map(x=>x.actor);
assert.ok(biz.manage(migrated,'hire',0,0));
assert.deepEqual(actors(migrated,0),[1,2,undefined]);
assert.deepEqual(actors(reload(migrated),1),[2,5,1]);
assert.equal(migrated.company.floor,1);
assert.equal(biz.exchange(migrated,1,0,2),false);
assert.equal(biz.exchange(migrated,0,0,2),false);
const earnings=biz.rates(migrated,oldOffice);
assert.ok(biz.exchange(migrated,0,0,1));
assert.deepEqual(actors(migrated,0),[1,1,undefined]);
assert.deepEqual(actors(reload(migrated),1),[2,5,2]);
assert.deepEqual(biz.rates(migrated,oldOffice),earnings);
// Even a paid, vacant computer downstairs must never absorb a hire upstairs.
migrated.company.floor=0;
assert.ok(biz.supply(migrated,'install',1));
migrated.company.floor=1;
const snapshot=structuredClone(migrated);
assert.equal(biz.manage(migrated,'hire',0,2),false);
assert.deepEqual(migrated,snapshot);
assert.deepEqual(actors(reload(migrated),0),[1,1,undefined]);
assert.deepEqual(actors(migrated,1),[2,5,2]);

const waiting=restore({...legacy,line:-1,company:{active:0,sites:[{type:0,floors:2,crew:[1,1,1],
  rooms:[{desks:2,pc:[1],staff:'bad'},{desks:1,pc:[1]}]}]}});
assert.deepEqual(waiting.company.sites[0].rooms.map(roster),['02','1']);
assert.equal(biz.rates(waiting,waiting.company.sites[0])[2],0);
reload(waiting);

// A new basic PC upstairs must not dilute a researcher’s bonuses downstairs.
const mixed=restore({...legacy,line:-1,company:{active:0,floor:1,sites:[{type:0,floors:2,crew:[0,0,12],
  rooms:[{desks:12,pc:Array(12).fill(4),props:[5]},{desks:12,pc:Array(12).fill(1)}]}]}});
const multi=mixed.company.sites[0];
const original=biz.rates(mixed,multi);
assert.equal(original[2],72);
assert.ok(biz.manage(mixed,'hire',0,0,12));
assert.equal(biz.rates(mixed,multi)[2],original[2]);
assert.deepEqual(multi.rooms.map(roster),['2'.repeat(12),'0'.repeat(12)]);
assert.ok(biz.exchange(mixed,0,0,2));
assert.equal(biz.rates(mixed,multi)[2],70);
assert.deepEqual(reload(mixed).company.sites[0].rooms.map(roster),['0'+'2'.repeat(11),'2'+'0'.repeat(11)]);

// A batch stays on one floor, even in a large network.
for (const role of ['0','1','2']) assert.equal(roster({staff:staffCode(role.repeat(30))}),role.repeat(30));
const big=restore({...legacy,line:-1,coins:1e12,fans:1e8});
for (let i=0;i<20;i++) {
  assert.ok(biz.manage(big,'acquire',2));
  big.company.active=i;
  for (let f=0;f<10;f++) {
    if(f) assert.ok(biz.manage(big,'expand',i));
    big.company.floor=f;
    assert.ok(biz.supply(big,'seat',0,30));
    assert.ok(biz.supply(big,'install',1,30));
    for (let k=0;k<3;k++) assert.ok(biz.manage(big,'hire',i,k,10));
  }
}
assert.equal(biz.totals(big).people,6006);
for(let i=0;i<6;i++) assert.ok(biz.manage(big,'distribute',i));
assert.ok(biz.totals(big).rate.every(n=>n>0));
reload(big);
assert.ok(JSON.stringify(big).length<30000);
const bad=restore({...legacy,line:-1,coins:0,company:{sites:[{},null,{type:0,floors:1,crew:[15,2,9]}],active:4,bank:[-1]}});
assert.deepEqual(bad.company.sites,[]);
assert.equal(bad.company.active,-1);
assert.equal(biz.manage(bad,'acquire',0),false);
assert.equal(biz.manage(bad,'focus',0,1),false);

const room=restore({chapter:2,line:-1,hardware:1,software:1,coins:500});
const items=pieces(room);
assert.ok(moveItem(items,items[0],310,694));
items[0].flip=true;
assert.equal(saveLayout(room,{items,changed:true}),false);
assert.ok(biz.supply(room,'movers'));
assert.ok(saveLayout(room,{items,changed:true}));
assert.deepEqual(pieces(reload(room)),items);
assert.equal(pieces(room,{index:1}).length,0);
c.active=-1;c.floor=0;
const furnished=pieces(s);
assert.equal(furnished.length,13);
assert.equal(moveItem(furnished,furnished[0],furnished[1].x,furnished[1].y),false);
furnished[9].hidden=true;
assert.ok(supply('movers'));
assert.ok(saveLayout(s,{items:furnished,changed:true}));
assert.ok(pieces(reload(s))[9].hidden);
assert.equal(s.decor,7);
assert.equal(s.winter.displayed,7);
console.log('Company expansion, offline income, research, contracts, distribution, room editor and legacy saves passed');
