import {seats,shops} from './catalog.js';
import {decorations} from '../winter/catalog.js';

// A seat is a paid workstation. The computer on it and each furnishing
// are separate purchases. Stock uses the same IDs as the prop sheet.
export const specials=[8,...decorations.map(d=>d.sku)];
export const goods=[0,1,2,3,4,5,6,7,...specials];
const prizes=['Нагорода|Trophy',...decorations.map(d=>d.name)];
export const moverPrice=180;
export const freight=15;
export const refit=25;
export const shelfSize=10;
export const rackPrice=d=>150+50*Math.floor(d.space/shelfSize);
export const deskPrice=90;
export const starterDesk=30;
export const seatPrice=s=>s.hardware?deskPrice:starterDesk;
export const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
export const used=d=>d.stock.reduce((a,b)=>a+b,0);
export const product=id=>id===0?['Робоче місце|Workstation',deskPrice,0]:
  id<5?shops.hardware[id]:id<8?shops.decor[id-5]:[prizes[id-8]];
export const researchCost=(s,id)=>s.finale?([0,0,0,10,40][id]??0):0;
export const itemPrice=id=>product(id)[1];
export const roomTypes=[12,20,30];
export const branchLimit=type=>({desks:roomTypes[type],decor:4+type});
// Store up to 30 roles as ternary digits. The leading 1 preserves zeroes
// (developers). Even the largest floor fits in a safe JS integer.
export const staffCode=roles=>parseInt('1'+roles,3);
export const roster=room=>room.staff.toString(3).slice(1);
export const studioLimit=i=>({desks:seats[i],decor:[3,4,4,5][i]});
export function emptyRoom() {
  return {desks:0,pc:[],props:[],layout:{}};
}
export function restoreLayout(raw) {
  const layout={};
  for (const [key,pos] of Object.entries(raw??{})) {
    if (!/^(0|[1-9]\d?)$/.test(key) || Number(key)>specialSlot(specials.at(-1),true) || !Array.isArray(pos) ||
        !Number.isInteger(pos[0]) || !Number.isInteger(pos[1])) continue;
    layout[key]=[pos[0],pos[1],key==='9' && !!pos[2],!!pos[3]];
  }
  return layout;
}
export function restoreRoom(raw,max) {
  const room=emptyRoom();
  room.desks=Math.min(max.desks,count(raw?.desks));
  if (Array.isArray(raw?.pc)) room.pc=raw.pc.filter(n=>n>=1 && n<=4 && Number.isInteger(n)).slice(0,room.desks);
  if (Array.isArray(raw?.props)) room.props=raw.props.slice(0,max.decor).map(n=>[5,6,7].includes(n)?n:0);
  room.layout=restoreLayout(raw?.layout);
  return room;
}
export const decorCount=room=>room.props.filter(Boolean).length;
export const countGood=(room,sku)=>(sku<5?room.pc:room.props).filter(n=>n===sku).length;
export const roomSpace=(room,limit,sku)=>sku===0?limit.desks-room.desks:
  sku<5?room.desks-room.pc.length:sku<8?limit.decor-decorCount(room):1;
export const studio=s=>s.depot.studios[s.office];
export function restoreDepot(raw,s) {
  const d=raw.depot;
  const studios=seats.map((_,i)=>restoreRoom(d?.studios?.[i],studioLimit(i)));
  const stock=goods.map(i=>count(d?.stock?.[i]));
  // A keepsake has exactly one address and its own reserved display slot.
  // Ownership stays with the campaign or the seasonal pass.
  const display=specials.map(sku=>{
    const address=d?.display?.[sku-8];
    const stored=address==='stock' && owns(s,sku);
    stock[sku]=Number(stored);
    if (stored) return 'stock';
    if (typeof address==='string' && /^\d+\.\d+$/.test(address)) {
      const [site,floor]=address.split('.').map(Number);
      if (s.company.sites[site]?.rooms[floor]) return address;
    }
    return Number.isInteger(address) && address>=0 && address<=s.office?address:s.office;
  });
  const home=studios[s.office];
  if (!d) {
    // Legacy crew already had computers. Only occupied seats migrate.
    if (s.hardware) {
      home.desks=s.team+1;
      home.pc=[s.hardware,...Array(s.team).fill(Math.max(1,s.hardware-1))];
    }
    for(let i=0;i<studios.length;i++) studios[i].layout=restoreLayout(raw.layouts?.[i]);
    for(let i=0;i<3;i++) if(s.decor & (1<<i)) {
      const pos=raw.layouts?.[s.office]?.[6+i];
      if(pos?.[2]) stock[5+i]++;
      else {
        if (pos) home.layout[30+home.props.length]=home.layout[6+i];
        home.props.push(5+i);
      }
    }
  }
  return {studios,stock,display,movers:d?.movers===true,space:Math.max(count(d?.space),Math.ceil(used({stock})/shelfSize)*shelfSize)};
}

export const activeStudio=s=>s.company.studio>=0?s.company.studio:s.office;
export const owns=(s,sku)=>sku===8?!!s.finale:!!(s.winter?.decor & (1<<(sku-9)));
export const addressId=s=>s.company.active<0?activeStudio(s):s.company.active+'.'+s.company.floor;
export const displayed=(s,sku,address=addressId(s))=>owns(s,sku) && s.depot.display[sku-8]===address;
export const specialSlot=(sku,branch)=>branch?sku+28:sku+1;
export function here(s,sku) {
  const {room,office,studio:index}=location(s);
  if (sku===0) {
    const staff=office?roster(room).length:index===s.office?s.team+1:0;
    return Math.max(0,room.desks-Math.max(staff,room.pc.length));
  }
  return sku>=8?Number(displayed(s,sku)):countGood(room,sku);
}
export function location(s) {
  const c=s.company,office=c.sites[c.active];
  const i=activeStudio(s);
  return office ? {room:office.rooms[c.floor],limit:branchLimit(office.type),office} :
    {room:s.depot.studios[i],limit:studioLimit(i),studio:i};
}
export const maySpend=s=>s.software>0 && s.line===-1 && !s.report;
export const relocationCost=s=>(studio(s).desks+studio(s).pc.length+
  specials.filter(id=>displayed(s,id,s.office)).length)*freight;
export function relocate(s,index) {
  const from=studio(s),to=s.depot.studios[index];
  to.desks=from.desks;
  to.pc=from.pc;
  from.desks=0;
  from.pc=[];
  s.depot.display=s.depot.display.map(a=>a===s.office?index:a);
}

// A quotation is also the validation path for the transaction. A failed
// delivery never removes stock, pays the movers or changes production.
export function quote(s,action,sku=0,n=1,slot=-1) {
  const d=s.depot,{room,limit}=location(s);
  let coins=0,science=0,reason='';
  if (!maySpend(s) && !(action==='seat' && s.line===-1 && !s.report && !s.hardware)) reason='Спершу встанови Pixel Kit|Install Pixel Kit first';
  else if (!room || !count(n) || n>30) reason='Вибери кімнату|Select a room';
  else if (action==='movers') {
    coins=moverPrice;
    if(d.movers) reason='Уже найняті|Already hired';
  } else if (action==='rack') coins=rackPrice(d);
  else if (action==='seat') {
    coins=seatPrice(s)*n;
    if (room.desks+n>limit.desks) reason='Немає місця для столів|No room for desks';
  } else if (!goods.includes(sku)) reason='Вибери предмет|Select an item';
  else if ((action==='stock' || action==='install') && sku<8) {
    const [,price,required]=product(sku);
    coins=price*n;
    science=researchCost(s,sku)*n;
    if (sku<5 && sku>s.hardware) reason='Спершу відкрий цю техніку в студії|Unlock this hardware in the studio first';
    else if (s.releases<required) reason='Релізи · '+s.releases+'/'+required+'|Releases · '+s.releases+'/'+required;
  } else if (action==='send' || action==='take') {
    coins=freight*n;
    if (!d.movers) reason='Потрібні вантажники|Hire movers first';
    else if(action==='send' && here(s,sku)<n) reason=sku===0?'Потрібен вільний стіл|Needs an unoccupied desk':'Немає в кімнаті|Not in this room';
    else if(action==='send' && slot!==-1 && sku>0 && sku<8 && (sku<5?room.pc:room.props)[slot]!==sku)
      reason='Немає в кімнаті|Not in this room';
    else if(action==='take' && d.stock[sku]<n) reason='Немає на складі|Out of stock';
  } else reason='Недоступно|Unavailable';
  if (!reason && (action==='stock'||action==='send') && used(d)+n>d.space)
    reason=d.space?'Розшир склад|Expand storage':'Спочатку купи склад|Buy storage first';
  if (!reason && (action==='install'||action==='take') && n>roomSpace(room,limit,sku))
    reason=sku===0?'Досягнуто ліміту столів|Desk limit reached':sku<5?'Потрібне вільне робоче місце|Needs an empty workstation':'Досягнуто ліміту декору|Décor limit reached';
  if (!reason && coins>s.coins) reason='Бракує монет|Not enough coins';
  if (!reason && science>s.company.science) reason='Бракує балів науки|Not enough research';
  return {coins,science,reason,ok:!reason};
}

export function order(s,action,sku,n,slot,settle) {
  const q=quote(s,action,sku,n,slot);
  if (!q.ok) return false;
  const d=s.depot,{room}=location(s);
  settle();
  s.coins-=q.coins;
  s.company.science-=q.science;
  if (action==='movers') d.movers=true;
  else if(action==='rack') d.space+=shelfSize;
  else if(action==='seat') room.desks+=n;
  else {
    if (sku>=5 && sku<8) s.decor|=1<<(sku-5);
    if (action==='stock'||action==='send') d.stock[sku]+=n;
    if (action==='take') d.stock[sku]-=n;
    if (sku>=8) {
      s.depot.display[sku-8]=action==='send'?'stock':addressId(s);
      delete room.layout[specialSlot(sku,!!location(s).office)];
      if (action==='take' && sku>8) s.winter.displayed|=1<<(sku-9);
    } else if (sku===0) {
      if (action==='send') for (let i=0;i<n;i++) delete room.layout[--room.desks];
      else if(action!=='stock') room.desks+=n;
    } else if (action==='send') {
      const list=sku<5?room.pc:room.props;
      for(let k=0;k<n;k++) {
        const at=k===0 && slot!==-1?slot:list.lastIndexOf(sku);
        if (sku<5) list.splice(at,1);
        else {list[at]=0;delete room.layout[30+at];}
      }
    } else if (action!=='stock') {
      for(let k=0;k<n;k++) {
        if (sku<5) room.pc.push(sku);
        else {
          const free=room.props.indexOf(0);
          if(free<0) room.props.push(sku);
          else room.props[free]=sku;
        }
      }
    }
  }
  return true;
}
