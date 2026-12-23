import assert from 'node:assert/strict';
import {createProfile} from '../app/src/main/assets/shared/profile.js';
import {gameKey} from '../app/src/main/assets/shared/storage.js';
import {restore} from '../app/src/main/assets/tycoon/model.js';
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
assert.equal(data().coins,360);
assert.equal(winter().flakes,5);
assert.equal(winter().xp,0);
assert.equal(wallet.purchase('gold'),true);
assert.equal(wallet.purchase('tree'),false);
assert.equal(wallet.purchase('unknown'),false);
wallet=load();
assert.equal(winter().flakes,0);
assert.equal(data().coins,435);

function win(id,level,score) {
  profile.recordWin(id);
  return wallet.win(id,level,score);
}
assert.deepEqual(win('shop',1,3),{coins:15,flakes:2,xp:20});
assert.equal(wallet.win('shop',1,3),undefined);
assert.deepEqual(win('shop',1,1),{coins:15,flakes:0,xp:10});
assert.equal(tier(winter()),1);
assert.equal(wallet.claim('p1',false),undefined);
assert.equal(wallet.claim('f5',true),undefined);
assert.deepEqual(win('arrow-cube',null,3),{coins:15,flakes:0,xp:10});
assert.equal(winter().perfect,1);
assert.deepEqual(win('starpaws',1,3),{coins:15,flakes:3,xp:25});
assert.deepEqual(readyMissions(winter()).map(m=>m.id),['stalls']);
assert.deepEqual(wallet.claim('stalls',false),{coins:0,flakes:3});
assert.equal(wallet.claim('stalls',true),undefined);
for(let i=2;i<=40;i++) win('starpaws',i,3);
assert.equal(tier(winter()),30);
assert.equal(winter().xp,900);
assert.equal(prizes.filter(p=>p.paid).length,30);
assert.deepEqual(available(winter(),false).map(p=>p.n),[5,10,15,20,25,30]);
assert.equal(readyMissions(winter()).length,4);
assert.deepEqual(wallet.claim('f5',false),{coins:80,flakes:3});
assert.equal(wallet.claim('f5',true),undefined);
wallet.claim('all',false);
assert.equal(available(winter(),false).length,0);
assert.equal(readyMissions(winter()).length,0);
assert.equal(available(winter(),true).length,30);
assert.deepEqual(wallet.claim('p1',true),{coins:25,flakes:0});
assert.equal(wallet.claim('p2',false),undefined);

const before=data();
now=endTime;
assert.deepEqual(win('shop',3,3),{coins:15,flakes:0,xp:0});
assert.deepEqual(winter(),before.winter);
assert.equal(data().coins,before.coins+15);
assert.ok(wallet.claim('all',true).coins>0);
assert.equal(wallet.claim('all',true),undefined);
assert.equal(winter().claimed.length,41);
for(const id of ['tree','snowman','sleigh']) {
  assert.ok(wallet.purchase(id));
  assert.equal(wallet.purchase(id),false);
}
assert.equal(winter().displayed,7);
wallet.toggle('snowman');
assert.equal(winter().displayed,5);
const balance=data();
storage.write(studio,restore(balance));
wallet=load();
assert.equal(data().coins,balance.coins);
assert.deepEqual(winter(),balance.winter);
assert.equal(wallet.claim('all',true),undefined);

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
