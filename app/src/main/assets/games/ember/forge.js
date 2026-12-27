import {label} from './catalog.js';
import {fireFusions} from './fusion.js';
import {fusionText,names,weaponIcon} from './markup.js';
import {nearest} from './model.js';
import {weapons,recipes} from './powers.js';

const title=label('Кузня','Forge');
const hint=label('Обери пару для перегляду. У бою прокачай обидва види зброї до III рангу.',
  'Pick two weapons to preview. Both must reach rank III in battle.');
const replay=label('Повторити атаку','Replay attack');
const total=label('{n} злиттів','{n} fusions');

// Cast the real attack against a separate set of targets. The preview never
// borrows a campaign object, consumes a reward, or advances the run's RNG.
function preview(id){
  const enemies=[[139,0],[207,-89],[235,64],[-126,79],[-181,-57],[323,-24]].map(([x,y])=>
    ({x,y,hp:100,kind:'bone',fromX:x,fromY:y}));
  const state={x:0,y:0,seed:1,tick:1,map:'open',hp:100,maxHp:100,enemies,fusions:[{id,cooldown:0}]};
  const events=[];
  fireFusions(state,events,nearest,(_,e)=>{e.hit=true;});
  for(const event of events){event.age=0;event.life=23;}
  return {events,enemies};
}

export function bindForge(get,t,showDialog,art,reduced){
  const dialog=document.createElement('dialog');
  dialog.id='ember-forge';
  dialog.setAttribute('aria-labelledby','forge-title');
  dialog.innerHTML=`
    <header><h2 id="forge-title"></h2><strong></strong>
      <button class="close-button" data-close type="button"></button></header>
    <div class="forge-body">
      <div class="forge-select"><p></p><div class="forge-grid"></div></div>
      <div class="forge-result">
        <button type="button" class="forge-screen">
          <canvas width="740" height="310" aria-hidden="true"></canvas>
          <svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/></svg>
        </button>
        <div aria-live="polite"><h3></h3><b></b><p></p></div>
      </div>
    </div>`;
  get('launch').after(dialog);
  const grid=dialog.querySelector('.forge-grid');
  const screen=dialog.querySelector('.forge-screen');
  const ctx=screen.querySelector('canvas').getContext('2d');
  const links=['ember-collection','ember-menu-collection'].map((id,i)=>{
    const relics=get(id);
    const row=document.createElement('div');
    row.className='ember-library';
    const button=document.createElement('button');
    button.id=i?'ember-menu-forge':'ember-open-forge';
    button.type='button';
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls',dialog.id);
    button.innerHTML=weaponIcon('quake')+'<span></span>';
    button.onclick=()=>{showDialog(dialog);dialog.scrollTop=0;select();};
    relics.before(row);
    row.append(relics,button);
    return button.querySelector('span');
  });
  const selected=['void','spirit'];
  const tiles=weapons.map(id=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.weapon=id;
    button.innerHTML=weaponIcon(id);
    button.onclick=()=>{
      // Tap one of the current ingredients to keep it for the next pairing.
      const i=selected.indexOf(id);
      if(i!==-1) selected.splice(i,1);
      else selected.shift();
      selected.push(id);
      select();
    };
    grid.append(button);
    return button;
  });
  let demo,frame,progress;
  function redraw(){
    if(!dialog.open || !demo) return;
    ctx.clearRect(0,0,740,310);
    ctx.save();
    ctx.translate(333,155);
    const targets=demo.enemies.map(e=>({
      x:e.fromX+(e.x-e.fromX)*progress,y:e.fromY+(e.y-e.fromY)*progress,
      hit:e.hit && progress>.14 && progress<.55
    }));
    for(const e of demo.events) e.age=progress*e.life;
    art.drawPreview(ctx,demo.events,targets);
    ctx.restore();
  }
  function dispose(){cancelAnimationFrame(frame);}
  function play(){
    dispose();
    const start=performance.now();
    function tick(now){
      if(!dialog.open) return;
      progress=reduced.matches ? .35 : Math.min(1,Math.max(0,now-start)/950);
      redraw();
      if(!reduced.matches && progress<1) frame=requestAnimationFrame(tick);
    }
    tick(start);
  }
  function select(){
    for(const tile of tiles){
      const id=tile.dataset.weapon;
      tile.setAttribute('aria-pressed',String(selected.includes(id)));
    }
    const id=weapons.filter(weapon=>selected.includes(weapon)).join('+');
    const result=fusionText(id,t);
    dialog.querySelector('h3').textContent=result.name;
    dialog.querySelector('.forge-result b').textContent=result.ingredients;
    dialog.querySelector('.forge-result p').textContent=result.effect;
    demo=preview(id);
    play();
  }
  function translate(){
    for(const link of links) link.textContent=t(title);
    dialog.querySelector('h2').textContent=t(title);
    dialog.querySelector('header strong').textContent=t(total,{n:recipes.size});
    dialog.querySelector('.close-button').setAttribute('aria-label',t('Закрити'));
    dialog.querySelector('.forge-select p').textContent=t(hint);
    screen.setAttribute('aria-label',t(replay));
    for(const tile of tiles) tile.setAttribute('aria-label',t(names[tile.dataset.weapon]));
    if(dialog.open) select();
  }
  screen.onclick=play;
  dialog.onclose=dispose;
  translate();
  return {translate,dispose,redraw};
}
