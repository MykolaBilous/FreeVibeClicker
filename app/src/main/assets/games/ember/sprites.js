import {atlas} from '../../shared/scene.js';
import {wildWeapons} from './powers.js';

export const actors=atlas('ember','actors',4,2);
const vanguard=atlas('ember','vanguard',4,3),sentinels=atlas('ember','sentinels',4,2);
export const landmarks=atlas('ember','landmarks',3,2);
export const portraits={
  hunter:actors.icon(1),dancer:vanguard.icon(1),monk:vanguard.icon(5),storm:vanguard.icon(9),
  smith:sentinels.icon(1),queen:sentinels.icon(5)
};
export const foes=atlas('ember','foes',4,2);
export const bestiary=atlas('ember','bestiary',4,3);
export const wardens=atlas('ember','wardens',2,2);
export const wild=atlas('ember','wild',4,2);
export const wildIndex=Object.fromEntries(wildWeapons.map((id,i)=>[id,i]));
export const night=atlas('ember','night',4,2);
export const icons=atlas('ember','skills',4,3);
export const runeArt=atlas('ember','runes',3,2);
export const sniperArt=atlas('ember','sniper',1,1);
export const arsenal=atlas('ember','arsenal',3,2);
export const arsenalIndex={fan:0,quake:1,vine:2,sun:3,void:4,spirit:5};
export const relicArt=atlas('ember','relics',4,4);
const finds=atlas('ember','finds',4,4);
export const iconIndex={bolt:0,sickle:1,nova:2,chain:3,ruby:4,boots:5,magnet:6,sand:7,life:8,
  kills:9,xp:10,shield:11,storm:2,vacuum:6,heal:8,blaze:0};
export const runeIndex={meteor:0,frostRay:1,hunter:2,armor:3,regen:4,haste:5,frost:1};
export const skillKey=id=>id==='sniper'?'sniper':id in wildIndex?'wild'+wildIndex[id]:id in arsenalIndex?'arsenal'+arsenalIndex[id]:id in runeIndex?'rune'+runeIndex[id]:'skill'+iconIndex[id];

function surface(w,h=w){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c;
}
// The first foes tile has both wings raised. Pivot them at the shoulders
// while the body stays centred over its hitbox. Bake both facings once.
function batSheet(source){
  const sheet=surface(8*128,2*128);
  const brush=sheet.getContext('2d');
  const near=new Path2D('M0 0H148V91L135 108L134 135L150 152L128 151L106 174H0Z');
  const far=new Path2D('M142 0H256V132H201L191 109L173 120L158 110L145 132L126 115L142 87Z');
  const body=new Path2D('M0 256V178H92L103 157L126 106L152 127L156 106L174 119L191 107L201 128H256V256Z');
  for(let i=0;i<8;i++){
    const fold=(1-Math.cos(i*Math.PI/4))/2;
    brush.save();
    brush.translate(128*i+64,64);
    brush.scale(.42,.42);
    brush.translate(-140,-150);
    for(const part of [far,body,near]){
      brush.save();
      if(part!==body){
        brush.translate(131,126);
        brush.rotate((part===near?-.61:.48)*fold);
        brush.scale(1-.1*fold,1-.4*fold);
        brush.translate(-131,-126);
      }
      brush.clip(part);
      brush.drawImage(source,0,0,256,256);
      brush.restore();
    }
    brush.restore();
  }
  brush.translate(sheet.width,128);
  brush.scale(-1,1);
  brush.drawImage(sheet,0,0,sheet.width,128,0,0,sheet.width,128);
  return sheet;
}

function makeGlow(color){
  const layer=surface(128),ctx=layer.getContext('2d');
  const radial=ctx.createRadialGradient(64,64,0,64,64,64);
  radial.addColorStop(0,color+'e0');radial.addColorStop(.35,color+'6b');radial.addColorStop(1,color+'00');
  ctx.fillStyle=radial;ctx.fillRect(0,0,128,128);
  return layer;
}

// Keep the original alpha and draw subrectangles directly from each decoded
// sheet. A single session never creates canvases for individual VFX frames.
export const effectSheets=['inferno','arcana','bloom','currents','missiles','impacts','states','summons','rays','weapons','trails'];
export function drawFrame(ctx,cache,key,row,col,x,y,w,h=w){
  const sheet=cache[key];
  if(!sheet || w<=0 || h<=0) return;
  const sw=sheet.naturalWidth/4,sh=sheet.naturalHeight/4;
  ctx.drawImage(sheet,col*sw,row*sh,sw,sh,x-w/2,y-h/2,w,h);
}

// Prepare both facing directions on load. Flipping each sprite on every
// frame would force many canvas transform changes in the middle of a swarm.
export function sprites(redraw){
  const cache={gold:makeGlow('#ff8d22'),ice:makeGlow('#36d6fb'),red:makeGlow('#ff3555'),
    green:makeGlow('#31ffc0'),violet:makeGlow('#c271ff'),shadow:makeGlow('#030910')};
  let live=true;
  function load(url,complete){
    const image=new Image();
    image.onload=()=>{if(live){complete(image);redraw();}};
    image.src=url;
  }
  function sheet(atlas,prefix,count,size,flip,rows){
    load(atlas.url,image=>{
      for(let i=0;i<count;i++) for(let side=0;side<=(flip?1:0);side++){
        const layer=surface(size),ctx=layer.getContext('2d');
        ctx.imageSmoothingQuality='high';
        if(side){ctx.translate(size,0);ctx.scale(-1,1);}
        const pad=atlas===vanguard?12:0;
        atlas.draw(ctx,image,i,pad,pad,size-2*pad,size-2*pad);
        // Build the rim and dark keyline once for each pose. These cached
        // silhouettes preserve the new art's detail against foliage and mobs.
        if(rows || atlas===wardens || prefix==='bestiary' && i!==11 || prefix==='actor' || prefix==='foe' && i<5 || prefix==='night' && i!==2 && i!==5){
          ctx.setTransform(1,0,0,1,0,0);
          ctx.globalCompositeOperation='lighter';
          const hero=!!rows || prefix==='actor' && i<4;
          ctx.globalAlpha=hero?.53:.05;
          ctx.drawImage(layer,0,0);
          const rim=surface(size), brush=rim.getContext('2d');
          brush.drawImage(layer,0,0);
          brush.globalCompositeOperation='source-in';
          ctx.globalCompositeOperation='destination-over';
          ctx.globalAlpha=1;
          for(const [width,color] of [[2.35,hero?'#79f5bc':'#ffcd94b3'],[5.2,'#070916e8']]){
            brush.fillStyle=color;brush.fillRect(0,0,size,size);
            for(let j=0;j<8;j++) ctx.drawImage(rim,width*Math.cos(j*Math.PI/4),width*Math.sin(j*Math.PI/4));
          }
        }
        const key=rows ? rows[Math.floor(i/4)]+(i%4) : prefix+i;
        cache[key+(side?'L':'')]=layer;
      }
      if(atlas===foes) cache.batSheet=batSheet(cache.foe0);
    });
  }
  for(const key of effectSheets) load('games/ember/'+key+'.webp',image=>{cache[key]=image;});
  sheet(actors,'actor',8,164,true);
  sheet(vanguard,'',12,164,true,['dancer','monk','storm']);
  sheet(sentinels,'',8,164,true,['smith','queen']);
  sheet(landmarks,'landmark',6,192,true);
  sheet(foes,'foe',8,204,true);
  sheet(night,'night',8,204,true);
  sheet(bestiary,'bestiary',12,176,true);
  sheet(wardens,'warden',3,192,true);
  sheet(wild,'wild',8,80,false);
  sheet(icons,'skill',12,80,false);
  sheet(runeArt,'rune',6,80,false);
  load(sniperArt.url,image=>{cache.sniper=image;});
  sheet(arsenal,'arsenal',6,80,false);
  sheet(relicArt,'relic',16,68,false);
  sheet(finds,'find',16,82,false);
  // Compose each acquired emblem once, after both source atlases are ready.
  function fusionIcon(id,parts){
    if(cache[id]) return id;
    const layers=parts.map(part=>cache[skillKey(part)]);
    if(layers.some(layer=>!layer)) return skillKey(parts[0]);
    const layer=surface(80),ctx=layer.getContext('2d');
    ctx.fillStyle='#e8acff';ctx.fillRect(0,0,80,80);
    ctx.fillStyle='#30154f';ctx.fillRect(4,4,72,72);
    ctx.drawImage(layers[0],4,4,72,72);
    ctx.beginPath();ctx.arc(56,56,23,0,Math.PI*2);
    ctx.fillStyle='#ffe4af';ctx.fill();
    ctx.beginPath();ctx.arc(56,56,19,0,Math.PI*2);ctx.clip();
    ctx.fillStyle='#131f30';ctx.fill();
    ctx.drawImage(layers[1],36,36,40,40);
    cache[id]=layer;
    return id;
  }
  load('games/ember/moor.webp',image=>{
    const layer=surface(960),ctx=layer.getContext('2d');
    ctx.drawImage(image,0,0,960,960);
    ctx.fillStyle='#03122636';ctx.fillRect(0,0,960,960);
    cache.ground=layer;
  });
  return {cache,fusionIcon,dispose(){live=false;}};
}
