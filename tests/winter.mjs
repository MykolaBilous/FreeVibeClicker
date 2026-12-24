import assert from 'node:assert/strict';
import {createProfile} from '../app/src/main/assets/shared/profile.js';
import {gameKey} from '../app/src/main/assets/shared/storage.js';
import {restore,train,tickPower} from '../app/src/main/assets/tycoon/model.js';
import {manage,supply,totals} from '../app/src/main/assets/tycoon/company.js';
import {pieces,saveLayout} from '../app/src/main/assets/tycoon/room.js';
import {multiplier,hasPip} from '../app/src/main/assets/winter/catalog.js';
import {seasonBilling} from '../app/src/main/assets/winter/billing.js';
import {createWinter,endTime,prizes,available,readyMissions,tier} from '../app/src/main/assets/winter/model.js';

const games=['arrow-cube','shop','starpaws'].map(id=>({id}));
const db=new Map();
const storage={
  read:key=>structuredClone(db.get(key)),
  write(key,value) {db.set(key,structuredClone(value));return true;}
};
const studio=gameKey('studio');
let now=endTime-1000;
const load=()=>createWinter(storage,profile,games,()=>now);
const profile=createProfile(storage,games);
assert.equal(load().read().coins,120);
assert.equal(db.has(studio),false);
storage.write(studio,{collected:1,coins:345,chapter:2,software:1,hardware:1});
profile.recordWin('shop');
profile.recordWin('arrow-cube');
storage.write(gameKey('shop'),{stars:{1:1,2:2,999:3}});
storage.write(gameKey('arrow-cube'),{campaign:{stars:{1:2,2:4}}});
let wallet=load();
const data=()=>wallet.read();
const winter=()=>data().winter;
assert.equal(data().coins,395);
assert.equal(winter().flakes,5);
assert.equal(winter().xp,0);
assert.equal(wallet.purchase('gold'),true);
assert.equal(wallet.purchase('tree'),false);
assert.equal(wallet.purchase('unknown'),false);
wallet=load();
assert.equal(winter().flakes,0);
assert.equal(data().coins,895);

function win(id,level,score) {
  profile.recordWin(id);
  return wallet.win(id,level,score);
}
assert.deepEqual(win('shop',1,3),{coins:50,flakes:2,xp:20});
assert.equal(wallet.win('shop',1,3),undefined);
assert.deepEqual(win('shop',1,1),{coins:50,flakes:0,xp:10});
assert.equal(tier(winter()),1);
assert.equal(wallet.claim('p1',false),undefined);
assert.equal(wallet.claim('f5',true),undefined);
assert.deepEqual(win('arrow-cube',null,3),{coins:50,flakes:0,xp:10});
assert.equal(winter().perfect,1);
assert.deepEqual(win('starpaws',1,3),{coins:50,flakes:3,xp:25});
assert.deepEqual(readyMissions(winter()).map(m=>m.id),['stalls']);
assert.deepEqual(wallet.claim('stalls',false),{coins:0,flakes:3});
assert.equal(wallet.claim('stalls',true),undefined);
for(let i=2;i<=40;i++) win('starpaws',i,3);
assert.equal(tier(winter()),30);
assert.equal(winter().xp,900);
assert.equal(prizes.filter(p=>p.paid).length,30);
assert.deepEqual(available(winter(),false).map(p=>p.n),[5,10,15,20,25,30]);
assert.equal(readyMissions(winter()).length,4);
const first=wallet.claim('f5',false);
assert.equal(first.coins,300);
assert.equal(first.flakes,3);
assert.equal(first.items[0].id,'lantern');
assert.equal(winter().decor,8);
assert.equal(wallet.claim('f5',true),undefined);
assert.deepEqual(wallet.claim('all',false).items.map(i=>i.id),['globe','pip']);
assert.equal(winter().decor,24);
assert.ok(hasPip(data()));
assert.equal(wallet.purchase('cocoa'),false);
assert.equal(wallet.claim('p20',false),undefined);
assert.equal(available(winter(),false).length,0);
assert.equal(readyMissions(winter()).length,0);
assert.equal(available(winter(),true).length,30);
assert.deepEqual(wallet.claim('p1',true),{coins:100,flakes:0});
assert.equal(wallet.claim('p2',false),undefined);

const before=data();
now=endTime;
assert.deepEqual(win('shop',3,3),{coins:50,flakes:0,xp:0});
assert.deepEqual(winter(),before.winter);
assert.equal(data().coins,before.coins+50);
assert.ok(wallet.claim('all',true).coins>0);
assert.equal(wallet.claim('all',true),undefined);
assert.equal(winter().claimed.length,41);
for(const id of ['tree','snowman','sleigh']) {
  assert.ok(wallet.purchase(id));
  assert.equal(wallet.purchase(id),false);
}
assert.equal(winter().displayed,63);
wallet.toggle('snowman');
assert.equal(winter().displayed,61);
const balance=data();
storage.write(studio,restore(balance));
wallet=load();
assert.equal(data().coins,balance.coins);
assert.deepEqual(winter(),balance.winter);
assert.equal(wallet.claim('all',true),undefined);

// An existing subscriber keeps the earned exclusives and receives only
// the difference once, even after expiry and with no current subscription.
const company={office:3,hardware:4,software:4,team:5,releases:12,chapter:20,line:-1,finale:1,
  collected:profile.totalWins,coins:100000,company:{sites:[{type:0,floors:2,crew:[5,3,2]}]}};
storage.write(studio,{...company,winter:{season:1,claimed:['f5','f15','p20','f30'],xp:900,flakes:12,decor:1,displayed:0}});
wallet=load();
const upgraded=data();
assert.equal(upgraded.coins,100000+20*(300+600+1250+1050)-(80+120+200+180));
assert.equal(winter().flakes,12);
assert.equal(winter().decor,57);
assert.equal(winter().displayed,56);
assert.equal(winter().staff,0);
assert.equal(wallet.claim('p20',true),undefined);
assert.deepEqual(load().read(),upgraded);
wallet.toggle('lantern');
assert.equal(load().read().winter.displayed,48);
wallet.toggle('lantern');
assert.equal(multiplier(data()),20);
assert.equal(win('shop',3,3).coins,1000);
const coins=data().coins;
assert.ok(wallet.purchase('gold'));
assert.equal(data().coins,coins+10000);
const s=restore(data()),originalTeam=s.team;
assert.equal(totals(s).people,17);
assert.equal(pieces(s).filter(x=>x.helper).length,1);
assert.equal(train(restore(company),'pip'),false);
const power=tickPower(s);
assert.ok(train(s,'pip'));
assert.ok(train(s,'pip'));
assert.equal(train(s,'pip'),false);
assert.equal(tickPower(restore(s)),power+2);
assert.equal(s.team,originalTeam);
assert.ok(supply(s,'movers'));
assert.ok(supply(s,'rack'));
assert.ok(supply(s,'send',14));
storage.write(studio,s);
wallet.toggle('cocoa');
assert.equal(winter().displayed,56);
s.company.active=0;s.company.floor=1;
assert.ok(supply(s,'take',14));
const office=s.company.sites[0],items=pieces(s,{office,floor:1});
const kiosk=items.find(x=>x.sku===14);
assert.equal(kiosk.id,42);
kiosk.flip=true;
assert.ok(saveLayout(s,{items,changed:true,plan:office.plan,color:office.color}));
assert.ok(restore(s).company.sites[0].rooms[1].layout[42][3]);
assert.equal(pieces(s).some(x=>x.sku===14),false);

// Company progress is frozen at season end, but earned rewards remain claimable.
now=endTime-10000;
storage.write(studio,{...company,winter:{decor:7,displayed:5}});
wallet=load();
assert.equal(winter().displayed,5);
assert.equal(winter().xp,90);
assert.equal(load().read().winter.xp,90);
assert.deepEqual(readyMissions(winter()).map(m=>m.id),['branches','staff']);
const live=restore(data());
live.company.progress[0]=450;
assert.ok(manage(live,'deal',0,0,1,now));
storage.write(studio,live);
assert.equal(winter().xp,150);
now=endTime;
assert.equal(wallet.claim('all',false).coins,20*(300+600+450+300));
assert.equal(wallet.claim('all',false),undefined);
assert.equal(available(winter(),true).length,5);
assert.equal(winter().flakes,live.winter.flakes+23+3);

// Production ignores a debug marker and grants only active Play purchases.
let status='available',orders=0,updates=0;
const mock={
  location:{hostname:'127.0.0.1'},
  localStorage:{getItem:()=>'on',setItem(){}},
  addEventListener(name,callback) {assert.equal(name,'winter-billing');this.update=callback;},
  WinterBilling:{
    isDemo:()=>false,
    status:()=>JSON.stringify({status,price:'€1.99'}),
    refresh:()=>mock.update(),
    subscribe:()=>orders++
  }
};
const paid=seasonBilling(()=>updates++,mock);
assert.equal(paid.state().active,false);
assert.equal(paid.state().price,'€1.99');
paid.subscribe();
for(status of ['pending','loading','unavailable','active']) {
  paid.refresh();
  paid.subscribe();
  assert.equal(paid.state().active,status==='active');
}
assert.equal(orders,1);
assert.equal(updates,4);
mock.WinterBilling.isDemo=()=>true;
const demo=seasonBilling(()=>updates++,mock);
assert.ok(demo.state().active);
demo.subscribe();
assert.equal(demo.state().active,false);
assert.equal(orders,1);
assert.equal(seasonBilling(()=>{},{location:{hostname:'example.org'}}).state().active,false);
console.log('Winter Fair rewards, migration, replay, expiry and Premium access passed');
