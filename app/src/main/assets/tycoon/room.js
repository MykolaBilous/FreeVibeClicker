import {staff,shops} from './catalog.js';
import {product,refit,location,displayed,specials,specialSlot,roster} from './inventory.js';
import {buildings,roles} from './company.js';
import {hasPip,pip} from '../winter/catalog.js';

// Positions are stored in thousandths. Desks use IDs 0–29, purchased
// furnishings occupy stable slots starting at 30. In studios, IDs 9–15
// hold the trophy and seasonal gifts, and 16 is Pip's own laptop spot.
const desks = [
  [[514,810,366]],
  [[510,812,277],[277,688,207],[729,688,207]],
  [[498,838,239],[338,647,174],[633,647,174],[220,748,169],[774,748,169]],
  [[411,830,205],[306,654,170],[661,654,170],[194,751,157],[789,751,157],[585,830,187]]
];

function clamp(item,x,y) {
  const margin=item.size*(item.desk?.47:.34);
  if (item.branch) return {
    x:Math.round(Math.min(978-margin,Math.max(22+margin,x))),
    y:Math.round(Math.min(959,Math.max(360,y)))
  };
  x=Math.round(Math.min(964-margin,Math.max(36+margin,x)));
  const edge=Math.abs(x-500);
  const back=520+edge*.37+margin*.36,front=986-edge*.54-margin*.19;
  return {x,y:Math.round(Math.max(back,Math.min(front,y)))};
}

function fits(items,item,pos) {
  return items.every(other=>other===item || other.hidden ||
    Math.hypot(pos.x-other.x,(pos.y-other.y)*1.45)>(other.size+item.size)*(item.branch?.39:.36));
}
export function moveItem(items,item,x,y) {
  const pos=clamp(item,x,y);
  if (!fits(items,item,pos)) return false;
  Object.assign(item,pos);
  item.hidden=false;
  return true;
}

export function grid(o,slot) {
  const {columns,rows}=buildings[o.type];
  const dx=934/columns,dy=580/rows;
  const row=Math.floor(slot/columns),col=slot%columns;
  const x=33+dx*(col+.5)+(o.plan===1?(col%2?-.098:.098):o.plan===2?(row%2?.12:-.12):0)*dx;
  return {x:Math.round(x),y:Math.round(378+(row+1)*dy),size:Math.round(dx*.9),reverse:o.plan===1?col%2===1:x>500};
}

// Resolve a new purchase against the saved positions first so adding a
// second copy never changes the first one's placement.
function arrange(items,layout) {
  const placed=[];
  for(const item of items) {
    const saved=layout[item.id];
    if (!saved) continue;
    Object.assign(item,clamp(item,saved[0],saved[1]),{hidden:saved[2],flip:saved[3]});
    placed.push(item);
  }
  for (const item of items) {
    if(layout[item.id]) continue;
    if (!fits(placed,item,item)) {
      let best=Infinity,pos;
      for(let y=item.branch?360:550;y<=960;y+=25) for(let x=60;x<=945;x+=25) {
        const p=clamp(item,x,y),d=Math.hypot(p.x-item.x,p.y-item.y);
        if (d<best && fits(placed,item,p)) {best=d;pos=p;}
      }
      if (pos) Object.assign(item,pos);
    }
    placed.push(item);
  }
  return items;
}

export function pieces(s,{office=null,floor=0,index=s.office,reset=false}={}) {
  const room=office?office.rooms[floor]:s.depot.studios[index];
  const items=[];
  const branch=!!office,home=!branch && index===s.office;
  const large=index>=2,edge=large?803:788;
  function place(id,name,x,y,size,extra={}) {
    items.push({id,name,x,y,size,hidden:false,flip:false,branch,...extra});
  }
  const assigned=branch?roster(room):'';
  for(let i=0;i<room.desks;i++) {
    const sku=room.pc[i]??0;
    if (branch) {
      const {x,y,size,reverse}=grid(office,i);
      const role=assigned[i];
      place(i,shops.hardware[sku][0],x,y,size,{desk:true,sku,actor:roles[role]?.sprite,reverse});
    } else {
      const [x,y,size]=desks[index][i];
      const actor=home && i<=s.team?i:undefined;
      place(i,actor!=null?staff[i][0]:shops.hardware[sku][0],x,y,size,{desk:true,sku,actor});
    }
  }
  room.props.forEach((sku,i)=>{
    if (!sku) return;
    const name=product(sku)[0];
    if (branch) {
      const slots=4+office.type;
      place(30+i,name,Math.round(94+812*i/(slots-1)),383,sku===7?157:119,{sku});
    } else {
      const [x,y,w]=[[large?326:118,large?856:727,104],[large?672:881,large?856:727,113],[506,623,161]][sku-5];
      const copy=room.props.slice(0,i).filter(id=>id===sku).length;
      const [px,py]=(sku===7?[[x,y],[169,729],[828,729],[355,838],[650,838]]:
        [[x,y],[1000-x,y],[500,600],[355,831],[648,831]])[copy];
      place(30+i,name,px,py,w,{sku});
    }
  });
  if (home && hasPip(s)) place(16,pip.name,large?513:722,large?636:707,large?178:213,{helper:true});
  for (const sku of specials) {
    if (!displayed(s,sku,branch?s.company.active+'.'+floor:index)) continue;
    if (sku>8 && !(s.winter?.displayed & (1<<(sku-9)))) continue;
    const [x,y,w]=branch?[95+(sku-8)*135,352,108]:
      [[506,942,124],[large?233:209,edge,large?116:147],[large?770:790,edge,large?101:119],
        [s.finale?420:505,s.finale?917:928,large?117:135],
        [large?90:150,large?752:747,126],[large?890:850,large?752:755,113],[611,920,141]][sku-8];
    place(specialSlot(sku,branch),product(sku)[0],x,y,w,{sku});
  }
  return arrange(items,reset?{}:room.layout);
}
export function editPrice(s,edit) {
  const {office}=location(s);
  return (edit.changed?refit:0)+(office && office.plan!==edit.plan?90*office.floors:0)+
    (office && office.color!==edit.color?60*office.floors:0);
}
export function saveLayout(s,edit) {
  const {room,office}=location(s);
  const price=editPrice(s,edit);
  if (!s.depot.movers || s.line>=0 || s.report || s.coins<price) return false;
  if (office) {
    if (office.plan!==edit.plan) for(const floor of office.rooms) {
      for(let i=0;i<floor.desks;i++) delete floor.layout[i];
    }
    office.plan=edit.plan;office.color=edit.color;
  }
  if (edit.changed) for(const {id,x,y,hidden,flip} of edit.items) room.layout[id]=[x,y,hidden,flip];
  s.coins-=price;
  return true;
}
