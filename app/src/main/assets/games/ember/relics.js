import {label} from './catalog.js';
import {relicGoals,relicIds,unlocked} from './model.js';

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
  crown:[label('Крижана корона','Frost crown'),label('Обери картку еволюції в скрині.','Pick an evolution card from a chest.'),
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
    label('Наступна скриня дає щонайменше два вибори.','Your next chest gives at least two picks.')],
  mirror:[label('Обсидіанове дзеркало','Obsidian mirror'),label('Заблокуй оберегом 5 влучань.','Block 5 hits with a ward.'),
    label('Відбиває магічну кулю у відповідь. Заряджається 5 секунд.','Return an incoming orb as a burning bolt. Recharges in 5 seconds.')],
  heart:[label('Серце фенікса','Phoenix heart'),label('Здолай боса.','Defeat a boss.'),
    label('Один раз за забіг повертає до життя із 30 здоров’я.','Revive with 30 health once per run.')],
  horn:[label('Ріг варти','Watch horn'),label('Досягни 18-го рівня героя.','Reach hero level 18.'),
    label('Після вибору підсилення відштовхує ворогів поблизу, крім боса й тих, що роблять ривок.','After an upgrade, push back nearby enemies except the boss and charging foes.')],
  moon:[label('Місячний клинок','Moon blade'),label('Обери 3 еволюції за забіг.','Choose 3 evolutions in one run.'),
    label('Додаткове лезо обертається поруч із тобою.','An extra blade orbits close to you.')],
  compass:[label('Зоряний компас','Star compass'),label('Переможи після 8 хвиль.','Win after 8 waves.'),
    label('Кожен п’ятий кристал дає подвійний досвід.','Every fifth crystal grants double experience.')]
};
// One short line under the name during combat. Full rules stay in the guide.
export const summaries={
  fang:label('+35% шкоди цілям із ≤40% здоров’я','+35% damage to foes at ≤40% HP'),
  spur:label('+14% швидкості після 2 с бігу','+14% speed after 2s of running'),
  feather:label('+0,3 с захисту після удару','+0.3s protection after a hit'),
  lens:label('+39% дальності арбалета','+39% crossbow range'),
  hammer:label('+22% шкоди лицарям і босам','+22% damage to knights and bosses'),
  crown:label('Сповільнення ворогів кожні 10 с','Slow foes every 10s'),
  cup:label('+4 здоров’я за 30 здоланих ворогів','+4 health every 30 kills'),
  lantern:label('Усі кристали летять до тебе кожні 12 с','Pull in all crystals every 12s'),
  totem:label('12 стріл на початку хвилі','12 bolts at each wave start'),
  ring:label('Стріли отруюють на 2 с','Bolts poison for 2s'),
  shoe:label('Наступна скриня дасть 2–3 вибори','Next chest gives 2–3 picks'),
  mirror:label('Відбиття магічної кулі кожні 5 с','Reflect an orb every 5s'),
  heart:label('Одне відродження з 30 здоров’я','Revive once with 30 health'),
  horn:label('Відштовхування після підсилення','Push foes away after upgrades'),
  moon:label('Додаткове лезо на орбіті','An extra orbiting blade'),
  compass:label('Кожен п’ятий кристал дає ×2 досвіду','Every fifth crystal grants ×2 XP')
};
const title=label('Реліквії','Relics');
const challenge=label('За один забіг','In one run');
const locked=label('Ще не відкрито','Still locked');
const obtained=label('Відкрито','Unlocked');
const carried=label('У цьому забігу','Held this run');
const loot=label('Виконай завдання, щоб відкрити реліквію. Шукай її на мапі, у суперскрині чи біля здоланого вартового. До двох за забіг.','Complete a challenge to unlock a relic. Find it on the map, in a super chest or after defeating a warden. Up to two per run.');
const atlas=(node,id)=>{
  const i=relicIds.indexOf(id);
  node.style.backgroundPosition=i%4*100/3+'% '+Math.floor(i/4)*100/3+'%';
};
function el(root,tag,props={}){
  return root.appendChild(Object.assign(document.createElement(tag),props));
}

export function bindCollection({get,campaign},t,showDialog,current){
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
  const note=el(dialog,'footer');
  let selected='fang',held=[];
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
      held=i ? current().relics : [];
      select(held.at(-1) ?? relicIds.find(key=>unlocked(collection,key)) ?? 'fang');
      showDialog(dialog);
      dialog.scrollTop=0;
      tiles[relicIds.indexOf(selected)].focus({preventScroll:true});
    };
    return {picture,caption,score};
  });

  function refresh(){
    const badge=relicIds.filter(id=>unlocked(collection,id)).length+' / '+relicIds.length;
    for(const {picture,caption,score} of links){
      atlas(picture,'heart');
      caption.textContent=t(title);score.textContent=badge;
    }
    count.textContent=badge;
  }
  function select(id){
    selected=id;
    refresh();
    heading.textContent=t(title);
    close.setAttribute('aria-label',t('Закрити'));
    note.textContent=t(loot);
    tiles.forEach((tile,i)=>{
      const key=relicIds[i],open=unlocked(collection,key);
      tile.dataset.unlocked=open;
      tile.setAttribute('aria-pressed',String(key===id));
      tile.dataset.held=String(held.includes(key));
      tile.setAttribute('aria-label',t(relics[key][0])+', '+t(held.includes(key)?carried:open?obtained:locked));
    });
    const [label,goal,description]=relics[id];
    name.textContent=t(label);
    effect.textContent=t(description);
    objective.textContent=t(held.includes(id)?carried:challenge)+' · '+t(goal);
    bar.max=relicGoals[id];
    bar.value=collection.progress[id]??0;
    bar.setAttribute('aria-label',t(goal));
    tally.textContent=bar.value+' / '+bar.max;
  }
  refresh();
  return refresh;
}
