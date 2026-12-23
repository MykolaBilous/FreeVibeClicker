import {staff,shops} from './catalog.js';

// Coordinates are in thousandths of a room tile. Each office remembers its
// own arrangement. IDs 0–5 are desks, 6–9 furnishings and 10–12 winter gifts.
const desks = [
  [[514,810,366]],
  [[510,812,277],[277,688,207],[729,688,207]],
  [[498,838,239],[338,647,174],[633,647,174],[220,748,169],[774,748,169]],
  [[411,830,205],[306,654,170],[661,654,170],[194,751,157],[789,751,157],[585,830,187]]
];
const extras=['Нагорода|Trophy','Ялинка|Fir tree','Сніговик|Snowman','Сани|Sleigh'];

export function restoreLayouts(raw) {
  return desks.map((_,i)=>{
    const layout={};
    for (let id=0;id<13;id++) {
      const pos=raw?.[i]?.[id];
      if (Array.isArray(pos) && Number.isInteger(pos[0]) && Number.isInteger(pos[1])) {
        layout[id]=[pos[0],pos[1],!!pos[2] && id>=6 && id<=9,!!pos[3]];
      }
    }
    return layout;
  });
}

function clamp(item,x,y) {
  const margin=item.size*(item.id<6?.47:.34);
  x=Math.round(Math.min(964-margin,Math.max(36+margin,x)));
  const edge=Math.abs(x-500);
  const back=520+edge*.37+margin*.36,front=986-edge*.54-margin*.19;
  return {x,y:Math.round(Math.max(back,Math.min(front,y)))};
}
function fits(items,item,pos) {
  return items.every(other=>other===item || other.hidden ||
    Math.hypot(pos.x-other.x,(pos.y-other.y)*1.45)>(other.size+item.size)*.36);
}
export function moveItem(items,item,x,y) {
  const pos=clamp(item,x,y);
  if (!fits(items,item,pos)) return false;
  Object.assign(item,pos);
  item.hidden=false;
  return true;
}

export function pieces(s,layout=s.layouts[s.office]) {
  const items=[];
  function place(id,x,y,size) {
    const name=id<6?staff[id][0]:id<9?shops.decor[id-6][0]:extras[id-9];
    const saved=layout[id];
    const item={id,x,y,size,name,hidden:!!saved?.[2],flip:!!saved?.[3]};
    if (saved) Object.assign(item,clamp(item,saved[0],saved[1]));
    items.push(item);
  }
  desks[s.office].slice(0,s.team+1).forEach((desk,id)=>place(id,...desk));
  const large=s.office>=2,edge=large?803:788;
  if (s.decor&1) place(6,large?326:118,large?856:727,104);
  if (s.decor&2) place(7,large?672:881,large?856:727,113);
  if (s.decor&4) place(8,506,623,161);
  if (s.finale) place(9,506,942,124);
  const winter=s.winter?.displayed??0;
  if (winter&1) place(10,large?233:209,edge,large?116:147);
  if (winter&2) place(11,large?770:790,edge,large?101:119);
  if (winter&4) place(12,s.finale?420:505,s.finale?917:928,large?117:135);

  // A new teammate or gift may arrive on a spot the player already uses.
  const placed=items.filter(item=>layout[item.id]);
  if (placed.length) for (const item of items) {
    if (layout[item.id]) continue;
    if (!fits(placed,item,item)) {
      let best=Infinity,pos;
      for(let y=550;y<=950;y+=25) for(let x=75;x<=925;x+=25) {
        const p=clamp(item,x,y),d=Math.hypot(x-item.x,y-item.y);
        if (d<best && fits(placed,item,p)) {best=d;pos=p;}
      }
      if (pos) Object.assign(item,pos);
    }
    placed.push(item);
  }
  return items;
}

export function saveLayout(s,items) {
  const layout=s.layouts[s.office];
  for(const {id,x,y,hidden,flip} of items) layout[id]=[x,y,hidden,flip];
}
