import {label} from './catalog.js';
import {equip,relicGoals,relicIds,unlocked} from './model.js';

export const relics={
  fang:[label('Вовче ікло','Wolf fang'),label('Здолай 6 ворогів.','Defeat 6 foes.'),
    label('+35% шкоди ворогам, у яких лишилося до 40% здоров’я.','Deal 35% more damage to enemies at 40% health or less.')],
  spur:[label('Сталева шпора','Steel spur'),label('Пробіжи загалом 12 секунд.','Run for 12 seconds in total.'),
    label('Через 2 секунди безперервного бігу швидкість зростає на 14%.','After 2 seconds of continuous running, gain 14% speed.')],
  feather:[label('Вороняче перо','Raven feather'),label('Уникай ушкоджень 15 секунд поспіль.','Avoid damage for 15 seconds straight.'),
    label('Захист після влучання триває на 0,3 секунди довше.','Stay invulnerable for an extra 0.3 seconds after getting hit.')],
  lens:[label('Кришталева лінза','Crystal lens'),label('Доведи арбалет до III рангу.','Reach crossbow rank III.'),
    label('Арбалет бачить ціль на 39% далі. Стріли летять довше.','Crossbow targeting range increases by 39%. Bolts fly farther.')],
  hammer:[label('Громовий молот','Thunder hammer'),label('Здолай 24 важких лицарів.','Defeat 24 heavy knights.'),
    label('+22% шкоди по лицарях і босах.','Deal 22% more damage to knights and bosses.')],
  crown:[label('Крижана корона','Frost crown'),label('Отримай еволюцію зброї або злиття.','Evolve a weapon or fuse two items.'),
    label('Кожні 10 секунд сповільнює звичайних ворогів на 54% на 1,8 секунди.','Every 10 seconds, slow regular enemies by 54% for 1.8 seconds.')],
  cup:[label('Багряна чаша','Crimson chalice'),label('Здолай 650 ворогів.','Defeat 650 enemies.'),
    label('Відновлюй 4 здоров’я за кожні 30 переможених ворогів.','Recover 4 health for every 30 kills.')],
  lantern:[label('Ліхтар душ','Soul lantern'),label('Активуй 5 святинь.','Activate 5 shrines.'),
    label('Кожні 12 секунд притягує кристали з усієї карти.','Draw all crystals on the map to you every 12 seconds.')],
  totem:[label('Кістяний тотем','Bone totem'),label('Збери будь-які 4 види зброї.','Collect any 4 weapons.'),
    label('На початку хвилі випускає 12 вогняних стріл у різні боки.','Fire 12 burning bolts in a circle at the start of each wave.')],
  ring:[label('Перстень змії','Serpent ring'),label('Здолай 80 вовків.','Defeat 80 wolves.'),
    label('Стріли отруюють на 2 секунди. Отрута б’є двічі на секунду.','Bolts poison enemies for 2 seconds. Poison strikes twice per second.')],
  shoe:[label('Золота підкова','Gold horseshoe'),label('Відкрий 4 скрині.','Open 4 chests.'),
    label('Перша скриня дає два вибори поспіль.','Your first chest offers two upgrades in a row.')],
  mirror:[label('Обсидіанове дзеркало','Obsidian mirror'),label('Заблокуй оберегом 5 влучань.','Block 5 hits with a ward.'),
    label('Відбиває магічну кулю у відповідь. Заряджається 5 секунд.','Return an incoming orb as a burning bolt. Recharges in 5 seconds.')],
  heart:[label('Серце фенікса','Phoenix heart'),label('Здолай боса.','Defeat a boss.'),
    label('Один раз за забіг повертає до життя із 30 здоров’я.','Revive with 30 health once per run.')],
  horn:[label('Ріг варти','Watch horn'),label('Досягни 18-го рівня мисливця.','Reach hunter level 18.'),
    label('Після вибору підсилення відштовхує ворогів поблизу, крім боса й тих, що роблять ривок.','After an upgrade, push back nearby enemies except the boss and charging foes.')],
  moon:[label('Місячний клинок','Moon blade'),label('Здійсни загалом 3 еволюції зброї чи злиття.','Reach a total of 3 weapon evolutions or fusions.'),
    label('Від початку забігу тебе прикриває додаткове лезо на ближній орбіті.','An extra blade orbits close to you from the start of the run.')],
  compass:[label('Зоряний компас','Star compass'),label('Переможи після 8 хвиль.','Win after 8 waves.'),
    label('Кожен п’ятий кристал дає подвійний досвід.','Every fifth crystal grants double experience.')]
};
const title=label('Реліквії','Relics');
const challenge=label('За один забіг','In one run');
const locked=label('Ще не відкрито','Still locked');
const obtained=label('Відкрито','Unlocked');
const active=label('Споряджено','Equipped');
const add=label('Спорядити','Equip');
const remove=label('Зняти','Unequip');
const full=label('Спершу зніми одну реліквію','Unequip a relic first');
const loadout=label('На наступний забіг','For the next run');
const empty=label('Вільне місце','Empty slot');
const atlas=(node,id)=>{
  const i=relicIds.indexOf(id);
  node.style.backgroundPosition=i%4*100/3+'% '+Math.floor(i/4)*100/3+'%';
};
function el(root,tag,props={}){
  return root.appendChild(Object.assign(document.createElement(tag),props));
}

export function bindCollection({get,campaign,save},t,showDialog){
  const collection=campaign.collection;
  const dialog=el(get('launch').parentElement,'dialog',{id:'ember-vault'});
  dialog.setAttribute('aria-labelledby','ember-vault-title');
  const header=el(dialog,'header');
  const heading=el(header,'h2',{id:'ember-vault-title'});
  const count=el(header,'strong');
  const close=el(header,'button',{className:'close-button',type:'button'});
  close.dataset.close='';
  const body=el(dialog,'div',{className:'relic-body'});
  const grid=el(body,'div',{className:'relic-grid'});
  const details=el(body,'div',{className:'relic-details'});
  details.setAttribute('aria-live','polite');
  const name=el(details,'h3');
  const effect=el(details,'p');
  const task=el(details,'div',{className:'relic-task'});
  const objective=el(task,'span');
  const row=el(task,'div');
  const bar=el(row,'progress');
  const tally=el(row,'strong');
  const button=el(details,'button',{id:'ember-equip',type:'button'});
  const footer=el(dialog,'footer');
  const note=el(footer,'strong');
  const slots=[0,1].map(i=>{
    const slot=el(footer,'button',{type:'button',className:'relic-icon'});
    slot.onclick=()=>select(collection.equipped[i]);
    return slot;
  });
  let selected='fang';
  const tiles=relicIds.map(id=>{
    const tile=el(grid,'button',{type:'button',className:'relic-icon'});
    atlas(tile,id);
    tile.dataset.relic=id;
    tile.onclick=()=>select(id);
    return tile;
  });
  const links=['ember-collection','ember-menu-collection'].map((id,i)=>{
    const host=i ? get('tools').querySelector('.menu-actions') : get('launch-form').querySelector('.sheet-body');
    const entry=document.createElement('button');
    entry.type='button';entry.id=id;entry.className='ember-link';
    entry.setAttribute('aria-haspopup','dialog');
    entry.setAttribute('aria-controls',dialog.id);
    const picture=el(entry,'i',{className:'relic-icon'});
    const caption=el(entry,'span'),score=el(entry,'strong');
    host.prepend(entry);
    entry.onclick=()=>{
      select(collection.equipped[0] ?? relicIds.find(key=>unlocked(collection,key)) ?? 'fang');
      showDialog(dialog);
      dialog.scrollTop=0;
      tiles[relicIds.indexOf(selected)].focus({preventScroll:true});
    };
    return {picture,caption,score};
  });

  function refresh(){
    const badge=relicIds.filter(id=>unlocked(collection,id)).length+' / '+relicIds.length;
    for(const {picture,caption,score} of links){
      atlas(picture,collection.equipped[0]??'heart');
      caption.textContent=t(title);score.textContent=badge;
    }
    count.textContent=badge;
  }
  function select(id){
    selected=id;
    refresh();
    heading.textContent=t(title);
    close.setAttribute('aria-label',t('Закрити'));
    note.textContent=t(loadout);
    slots.forEach((slot,i)=>{
      const key=collection.equipped[i];
      slot.disabled=!key;
      slot.textContent=key?'':i?'II':'I';
      slot.setAttribute('aria-label',key?t(relics[key][0]):t(empty));
      if(key) atlas(slot,key);
    });
    tiles.forEach((tile,i)=>{
      const key=relicIds[i],open=unlocked(collection,key),worn=collection.equipped.includes(key);
      tile.dataset.unlocked=open;
      tile.dataset.equipped=worn;
      tile.setAttribute('aria-pressed',String(key===id));
      tile.setAttribute('aria-label',t(relics[key][0])+', '+t(worn?active:open?obtained:locked));
    });
    const [label,goal,description]=relics[id];
    name.textContent=t(label);
    effect.textContent=t(description);
    objective.textContent=t(challenge)+' · '+t(goal);
    bar.max=relicGoals[id];
    bar.value=collection.progress[id]??0;
    bar.setAttribute('aria-label',t(goal));
    tally.textContent=bar.value+' / '+bar.max;
    const open=unlocked(collection,id),worn=collection.equipped.includes(id);
    button.disabled=!open || (!worn && collection.equipped.length===2);
    button.textContent=t(!open?locked:worn?remove:button.disabled?full:add);
  }
  button.onclick=()=>{
    if(!equip(collection,selected)) return;
    save();
    select(selected);
  };
  refresh();
  return refresh;
}
