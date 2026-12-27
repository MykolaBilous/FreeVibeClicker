import {guideDiagram} from '../../shared/control-guide.js';
import {actionIcons} from '../../shared/game-icons.js';
import {stamp} from '../../shared/scene.js';
import {label} from './catalog.js';
import {actors,foes,icons,iconIndex,landmarks,night,portraits,relicArt,runeArt,runeIndex} from './sprites.js';
import {evolved,partner,recipes,runes,unfused,weapons} from './powers.js';

const icon=(source,index)=>`<svg aria-hidden="true" viewBox="0 0 100 100" width="38" height="38">${source.icon(index)}</svg>`;
const backdrop='<rect width="160" height="76" rx="12" fill="#102131"/>';
const arrows='<path d="M13 12 24 24 13 36M25 12 36 24 25 36" stroke="currentColor" stroke-width="5" stroke-linejoin="round" fill="none"/>';
const dashIcon='<svg aria-hidden="true" width="38" height="38" viewBox="0 0 48 48"><circle cx="24" cy="24" r="23" fill="#184542"/><g color="#aeffee">'+arrows+'</g></svg>';
const dashName=label('Ривок','Dash');
const recharging=label('Ривок за {n} с','Dash in {n}s');
const joystick='<g transform="translate(58 40)"><circle r="23" fill="#123e3b" stroke="#a1e9bb" stroke-width="2"/><path d="M-7 7 20-20m-12 0h12v12" fill="none" stroke="#fcda94" stroke-width="4"/><circle cx="14" cy="-14" r="7" fill="#ffdf88"/></g>';
export const controls=[
  {label:label('Рух','Move'),example:[guideDiagram(backdrop+stamp(actors.icon(2),113,34,67)+joystick),
    label('Притисни палець і веди в бік руху. Герой атакує сам.','Hold and drag to move. Your hero attacks automatically.')],
    rows:[
      [actionIcons.tap,label('Біг','Run'),label('Джойстик з’явиться під пальцем. Відпусти, щоб зупинитися. На клавіатурі працюють WASD і стрілки.','The joystick appears under your finger. Release to stop. On a keyboard, use WASD or the arrow keys.')],
      [icon(landmarks,1),label('Перешкоди','Obstacles'),label('Оминай стіни, скелі й зарості. Вони зупиняють навіть ривок. Вороги шукають прохід, а стріли й магія долають перешкоди.','Go around walls, rocks and thickets. They stop even a dash. Enemies look for a path, while bolts and magic pass through.')],
      [dashIcon,dashName,label('Натисни стрілки праворуч або пробіл. Однією рукою відпусти джойстик під час бігу й одразу торкнися того ж місця. Ривок діє в напрямку бігу. Базова перезарядка — 5 секунд.','Tap the chevrons on the right or press Space. With one hand, release the stick while running and immediately tap the same spot. Dash in your running direction. Base recharge is 5 seconds.')],
      [icon(icons,2),label('Вогняна відповідь','Fire counter'),label('Під час ривка тебе не можна поранити. Проскочи крізь ворога чи його атаку, щоб випустити вогняні стріли по колу.','You are invulnerable during a dash. Pass through an enemy or an attack to fire a ring of blazing bolts.')],
      [icon(icons,10),label('Кристали досвіду','Experience crystals'),label('Пробігай біля кристалів. Фіолетові й золоті дають більше досвіду за блакитні. Коли смуга заповниться, обери підсилення.','Run near crystals to collect them. Purple and gold crystals give more experience than blue ones. Choose an upgrade when the bar fills.')],
      [icon(foes,1),label('Прорив','Break through'),label('Веди орду по дузі та уникай зіткнень. Вовк завмирає перед ривком уздовж червоної лінії.','Lead the horde in a curve and avoid contact. Wolves stop before lunging along a red line.')]
    ]},
  {label:label('Зброя','Weapons'),example:[guideDiagram(backdrop+stamp(icons.icon(0),32,38,55)+
    '<path d="M72 38h16M80 30v16" stroke="#ffdb99" stroke-width="4"/>'+stamp(icons.icon(4),128,38,55)),
    label('Арбалет III + рубін = Драконів подих','Crossbow III + ruby = Dragon breath')],
    rows:[
      [icon(icons,0),label('Еволюція','Evolution'),label('Збери три ранги зброї і хоча б одну парну руну в будь-якому порядку. Еволюція спрацює відразу.','Collect three weapon ranks and a matching rune in either order. The weapon evolves immediately.')],
      [icon(icons,1),label('Серпи + Крилаті чоботи','Sickles + Winged boots'),label('Буревій додає другу орбіту лез.','Tempest adds a second orbit of blades.')],
      [icon(icons,2),label('Вогняне кільце + Магніт','Fire ring + Magnet'),label('Сонячна буря випускає другу, ширшу хвилю.','Solar storm sends out a second, wider pulse.')],
      [icon(icons,3),label('Блискавка + Пісочний годинник','Lightning + Hourglass'),label('Гроза вражає до дев’яти ворогів за раз.','Thunderstorm hits up to nine enemies at once.')],
      [icon(runeArt,runeIndex.meteor),label('Небесний молот + Знак мисливця','Sky hammer + Hunter’s mark'),label('Зорепад охоплює вдвічі більшу площу й завдає подвійної шкоди в центрі.','Starfall covers twice the area and deals double damage at the center.')],
      [icon(runeArt,runeIndex.frostRay),label('Крижаний промінь + Броня','Ice ray + Armor'),label('Полярне сяйво пробиває ворогів і перед тобою, і позаду.','Aurora pierces enemies both ahead of you and behind you.')]
    ]},
  {label:label('Злиття','Fusion'),example:[guideDiagram(backdrop+stamp(icons.icon(0),25,38,40)+
    '<path d="M49 38h14M56 31v14m58-7h18l-7-7m7 7-7 7" stroke="#ffdb99" stroke-width="4" fill="none"/>'+
    stamp(icons.icon(4),88,38,40)+'<path d="m145 20 4 13 9 5-9 5-4 13-4-13-9-5 9-5Z" fill="#eca7ff"/>'),
    label('Арбалет III + Рубін III = Спис полум’я','Crossbow III + Ruby III = Lance of Flame')],rows:[
    [icon(icons,4),label('Два предмети III рангу','Two rank III items'),label('Доведи будь-які дві навички до III рангу. Підійдуть навіть дві руни. Порядок не має значення.','Raise any two skills to rank III. Even two runes work. The order does not matter.')],
    [icon(foes,5),label('Фіолетова картка','Purple card'),label('З кожним новим рівнем або відкритою скринею маєш 60% шансу на злиття випадкової пари. Можеш пропустити його й зачекати на іншу пару.','Each level or chest has a 60% chance to offer a random eligible pair. You can skip it and wait for another pairing.')],
    [icon(icons,0),label('Суперпредмет','Super item'),label('Одна іконка замінить дві. Обидві навички діятимуть далі, а суперпредмет атакуватиме ще й сам кожні 3 с. Кожен складник можна використати лише раз за забіг.','One icon replaces two. You keep both skills and the new item attacks on its own every 3s. Each ingredient can be used once per run.')],
    [icon(icons,3),label('Арбалет + Блискавка','Crossbow + Lightning'),label('Спис грому пробиває стрій і б’є ще по п’яти найближчих ворогах.','Lance of Thunder pierces a line of foes and strikes the five closest enemies.')],
    [icon(runeArt,runeIndex.armor),label('Броня + Чаша життя','Armor + Chalice of life'),label('Панцир зцілення вибухає біля цілі, знищує кулі поруч і відновлює 5 здоров’я.','Carapace of Healing blasts the target area, clears nearby orbs and restores 5 health.')]
  ]},
  {label:label('Здобич','Loot'),example:[guideDiagram(backdrop+stamp(night.icon(0),37,48,52)+
    stamp(foes.icon(5),37,15,27)+'<path d="M72 39h22l-8-8m8 8-8 8" fill="none" stroke="#ffdb99" stroke-width="4"/>'+stamp(foes.icon(5),126,38,55)),
    label('Значок над ворогом гарантує цю нагороду.','An icon above a foe guarantees that drop.')],rows:[
    [icon(foes,5),label('Скрині','Chests'),label('Скриня дає ще один вибір. Шукай золотий покажчик. Скрині й святині зрідка випадають навіть зі звичайних ворогів.','Follow the gold pointer to a chest for another choice. Even unmarked enemies can occasionally drop chests and shrines.')],
    [icon(foes,6),label('Святині','Shrines'),label('Зелений покажчик веде до святині. Вона лікує на 35 і притягує всі кристали.','Follow the green pointer to a shrine. It heals 35 and draws in every crystal.')],
    [icon(icons,3),label('Навичка +1','Skill +1'),label('Іди за фіолетовим значком, щоб вивчити навичку чи підняти її ранг. Якщо вже маєш III ранг, отримаєш додатковий вибір.','Follow the purple icon to learn a skill or raise it one rank. If it is already at III, you get another choice.')],
    [icon(icons,4),label('Три картки','Three choices'),label('Картки випадкові. Вивчені навички трапляються трохи частіше, доки не досягнуть III рангу.','Cards are random. Skills you know appear a little more often until they reach rank III.')],
    [icon(relicArt,0),label('Реліквії','Relics'),label('Відкрий «Реліквії» перед стартом або в меню паузи. Виконуй завдання за один забіг. Обери до двох реліквій на наступний забіг. Відкриті речі зберігаються навіть після поразки.','Open Relics before starting or from the pause menu. Complete each task in one run. Equip up to two relics for the next run. Unlocks survive defeat.')],
    [actionIcons.hint,'Підказка',label('Зупиняє час і показує шлях до здобичі. Торкнися поля, щоб продовжити.','Stops time and marks the way to loot. Touch the field to continue.')]
  ]},
  {label:label('Ніч','Night'),rows:[
    ['<svg aria-hidden="true" viewBox="0 0 100 100" width="38" height="38">'+portraits.dancer+'</svg>',label('Герої кампанії','Campaign heroes'),label('Кожен герой починає зі своєю зброєю. Дійди до рівня його першої появи в кампанії, щоб обирати цього героя у вільному забігу.','Each hero starts with a different weapon. Reach their first campaign level to choose them in free runs.')],
    [icon(icons,9),label('Рекордна гра','Record run'),label('Набирай очки за перемоги над ворогами. Боси приходять кожні 10 хвилин. Після бою з босом продовжуй забіг з усіма здібностями. Рекорд зберігається окремо від вільного забігу.','Earn points by defeating foes. A boss arrives every 10 minutes. Keep all your skills and continue after each boss. Your best score is separate from free runs.')],
    [icon(night,4),label('Вільний забіг','Free run'),label('Грай до поразки. Боси приходять кожні 10 хвилин. Після перемоги над босом забери скриню й продовжуй бій.','Survive as long as you can. A boss arrives every 10 minutes. Defeat it, collect the chest and keep fighting.')],
    [icon(night,1),label('Хвилі','Waves'),label('Після повільних слимаків з’являються скелети, кажани та павуки. Оминай павуків по широкій дузі, вони заходять збоку.','Slow slugs give way to skeletons, bats and spiders. Give spiders a wide berth as they swerve sideways.')],
    [icon(night,2),label('Крижаний лучник','Frost archer'),label('Лучник випускає три стріли віялом. Відійди вбік, доки він цілиться.','An archer shoots three arrows in a fan. Sidestep while it takes aim.')],
    [icon(night,3),label('Броньований вепр','Armored boar'),label('Зійди з червоної смуги. У кінці ривка вепр б’є по площі.','Step out of the red stripe. A boar slams the ground at the end of its charge.')],
    [icon(foes,3),label('Вартовий жарини','Ember warden'),label('На парних хвилях з’являється лицар із короною. Здолай його й підбери жарину за 8 секунд. Отримаєш ривок і 6 вогняних залпів по колу.','A crowned knight arrives on even waves. Defeat it and collect the ember within 8 seconds. Your dash recharges and you fire six circular volleys.')],
    [icon(foes,4),label('Боси кампанії','Campaign bosses'),label('Переживи хвилі по 15 секунд і здолай боса. Уникай кіл і смуг, шукай просвіти між снарядами. Після втрати третини здоров’я бос ненадовго отримує щит.','Survive the 15-second waves and defeat the boss. Avoid circles and stripes and slip between projectiles. The boss shields briefly after losing each third of its health.')],
    [actionIcons.stars,'Три зірки',label('Не перевищ ліміт влучань по тобі та підказок. Щит блокує влучання.','Stay within the limit of hits taken plus hints. A shield blocks a hit.')]
  ]}
];

export const names={
  bolt:label('Арбалет','Crossbow'),sickle:label('Серпи','Sickles'),nova:label('Вогняне кільце','Fire ring'),
  chain:label('Блискавка','Lightning'),ruby:label('Рубін','Ruby'),boots:label('Крилаті чоботи','Winged boots'),
  magnet:label('Магніт','Magnet'),sand:label('Пісочний годинник','Hourglass'),
  life:label('Еліксир життя','Elixir of life'),shield:label('Оберіг','Ward'),
  meteor:label('Небесний молот','Sky hammer'),frostRay:label('Крижаний промінь','Ice ray'),
  hunter:label('Знак мисливця','Hunter’s mark'),armor:label('Броня','Armor'),
  regen:label('Чаша життя','Chalice of life'),haste:label('Перо вітру','Wind feather'),
  frost:label('Крижаний туман','Frost mist'),blaze:label('Поклик жарини','Ember call'),
  heal:label('Відновлення','Recovery'),storm:label('Вогняний шквал','Firestorm'),vacuum:label('Поклик лісу','Forest call')
};
const info={
  bolt:label('Ще одна стріла в залпі, сильніші влучання.','One more bolt per volley and harder hits.'),
  sickle:label('Додає леза, які обертаються навколо тебе.','Adds blades that orbit you.'),
  nova:label('Випускає хвилю вогню навколо тебе.','Releases a pulse of fire around you.'),
  chain:label('Б’є струмом і перескакує на сусідні цілі.','Arcs from one enemy to the next.'),
  ruby:label('+23% до сили всієї зброї.','+23% damage to all weapons.'),
  boots:label('Швидкість бігу зростає на 14% від базової.','Gain 14% of base speed.'),
  magnet:label('Збирай кристали з більшої відстані.','Collect crystals from farther away.'),
  sand:label('На 16% швидше спрацьовує вся зброя.','All weapons attack 16% faster.'),
  life:label('+25 до межі здоров’я. Відновлює 45.','Gain 25 max health and heal 45.'),
  shield:label('Блокує одне влучання, потім заряджається.','Blocks one hit, then recharges.'),
  meteor:label('Б’є по найближчому ворогу та всіх навколо нього.','Smashes the nearest foe and those around it.'),
  frostRay:label('Пробиває всіх ворогів на лінії пострілу.','Pierces all enemies in a straight line.'),
  hunter:label('+12% шкоди вартовим і босам.','Deal 12% more damage to wardens and bosses.'),
  armor:label('Отримуй на 1 менше шкоди від кожного удару.','Take 1 less damage per hit.'),
  regen:label('Відновлюй ще 1 здоров’я кожні 5 секунд.','Recover 1 more health every 5 seconds.'),
  haste:label('Ривок заряджається на 0,5 с швидше.','Dash recharges 0.5 seconds faster.'),
  frost:label('Сповільни всіх ворогів, крім босів, на 5 секунд.','Slow all enemies except bosses for 5 seconds.'),
  blaze:label('Віднови ривок і зроби 6 вогняних залпів.','Refresh your dash and fire six burning volleys.'),
  heal:label('Повністю відновлює здоров’я.','Fully restores health.'),
  storm:label('Спали ворогів одним потужним спалахом.','Scorch enemies with a powerful pulse.'),
  vacuum:label('Притягни всі кристали.','Draw in all crystals.')
};
export const evolutions={
  bolt:label('Драконів подих','Dragon breath'),sickle:label('Буревій','Tempest'),
  nova:label('Сонячна буря','Solar storm'),chain:label('Гроза','Thunderstorm'),
  meteor:label('Зорепад','Starfall'),frostRay:label('Полярне сяйво','Aurora')
};
const effects={
  bolt:label('П’ять вогняних стріл пробивають до шести цілей.','Five fiery bolts pierce up to six enemies.'),
  sickle:label('Дві зустрічні орбіти гострих лез.','Two rings of blades spin in opposite directions.'),
  nova:label('Друга вогняна хвиля б’є ще далі.','A second pulse reaches even farther.'),
  chain:label('Блискавка перескакує на дев’ять цілей.','Lightning arcs through nine targets.'),
  meteor:label('Удвічі більша площа й подвійна шкода в центрі.','Twice the area and double damage at the center.'),
  frostRay:label('Промінь б’є у двох протилежних напрямках.','The beam fires in two opposite directions.')
};
const rank=['','I','II','III'];
// A pair has the same name and effects regardless of acquisition order.
// Each part supplies a noun, a suffix and the effect it adds to the cast.
const parts={
  bolt:[label('Спис','Lance'),null,label('Пробиває стрій.','Pierces a line of foes.')],
  sickle:[label('Серп','Sickle'),label('жнив','of Harvest'),label('Ріже півколом.','Slashes a wide arc.')],
  nova:[label('Вінець','Crown'),label('світанку','of Dawn'),label('Б’є по колу.','Hits all around you.')],
  chain:[label('Жезл','Rod'),label('грому','of Thunder'),label('Б’є по 5 цілях.','Strikes 5 targets.')],
  meteor:[label('Молот','Hammer'),label('комети','of the Comet'),label('Громить групу ворогів.','Smashes a group of foes.')],
  frostRay:[label('Призма','Prism'),label('зими','of Winter'),label('4 промені сповільнюють ворогів.','4 rays slow foes.')],
  ruby:[label('Серце','Heart'),label('полум’я','of Flame'),label('Підпалює на 2 с.','Burns foes for 2s.')],
  boots:[label('Крила','Wings'),label('бурі','of Storms'),label('Відштовхує ворогів.','Knocks foes back.')],
  magnet:[label('Вир','Vortex'),label('тяжіння','of Gravity'),label('Притягнуті кристали додають до 40 шкоди.','Draws in gems for up to 40 extra damage.')],
  sand:[label('Маятник','Pendulum'),label('часу','of Time'),label('Спрацьовує вдвічі частіше.','Fires twice as often.')],
  hunter:[label('Лук','Bow'),label('прокляття','of Curses'),label('На 2 с цілі стають на 30% вразливішими.','Foes take 30% more damage for 2s.')],
  armor:[label('Панцир','Carapace'),label('розсіювання','of Dispersal'),label('Знищує кулі поруч.','Clears nearby orbs.')],
  life:[label('Кубок','Chalice'),label('велета','of Giants'),label('Додає до шкоди 25% твого макс. здоров’я.','Adds 25% of your max health as damage.')],
  shield:[label('Егіда','Aegis'),label('захисту','of Protection'),label('Дає 0,6 с невразливості.','Grants 0.6s of immunity.')],
  regen:[label('Джерело','Spring'),label('зцілення','of Healing'),label('Відновлює 5 здоров’я.','Restores 5 health.')],
  haste:[null,label('вітру','of Wind'),label('Скорочує зарядку ривка на 1 с.','Cuts dash cooldown by 1s.')]
};
const detonate=label('Вибух біля цілі.','Blasts the target area.');
export function fusionText(id,t){
  const [a,b]=recipes.get(id);
  const name=t(parts[a][0])+' '+t(parts[b][1]);
  const effect=(weapons.includes(a)?'':t(detonate)+' ')+t(parts[a][2])+' '+t(parts[b][2]);
  return {name,effect,ingredients:t(names[a])+'\u00a0III + '+t(names[b])+'\u00a0III'};
}
const fusion=label('Злиття','Fusion');
const unlockFusion=label('Відкриє шанс на злиття','Unlocks a chance to fuse');
const upgrade=label('Рівень {n} · Обери підсилення','Level {n} · Choose a power');
const treasure=label('Додатковий вибір','Bonus upgrade');
const evo=label('Еволюція','Evolution');
const pair=label('Пара','Pair');
const element=(root,tag,attrs={})=>root.appendChild(Object.assign(document.createElement(tag),attrs));
export function dashButton(canvas,t,trigger){
  const button=element(canvas.parentElement,'button',{id:'ember-dash',type:'button'});
  button.innerHTML=dashIcon;
  const count=element(button,'span');
  button.onpointerdown=e=>{
    if(e.button!==0) return;
    e.preventDefault();
    trigger();
  };
  button.onclick=e=>{if(!e.detail) trigger();};
  let last;
  return (visible,seconds,language)=>{
    if(button.hidden===visible) button.hidden=!visible;
    if(!visible || last===language+seconds) return;
    last=language+seconds;
    button.dataset.ready=String(seconds===0);
    button.disabled=seconds>0;
    count.textContent=seconds ? String(seconds) : '';
    button.setAttribute('aria-label',t(seconds ? recharging : dashName,{n:seconds}));
  };
}
function cardIcon(image,id){
  const rune=id in runeIndex,index=rune?runeIndex[id]:iconIndex[id],cols=rune?3:4;
  image.classList.toggle('rune-art',rune);
  image.style.backgroundPosition=(index%cols*100/(cols-1))+'% '+Math.floor(index/cols)*(rune?100:50)+'%';
}
export function choices(canvas,t,choose){
  const pane=element(canvas.parentElement,'section',{id:'ember-pane',hidden:true});
  const title=element(pane,'h2',{id:'ember-title'});
  pane.setAttribute('aria-labelledby',title.id);
  const list=element(pane,'div');
  // Prevent the touch that earned an upgrade from accepting a card on release.
  let pressed;
  list.onpointerdown=e=>{
    if(e.button!==0) return;
    pressed={button:e.target.closest('button'),id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  list.onpointercancel=e=>{if(pressed?.id===e.pointerId) pressed=null;};
  // WebView can suppress click for either finger when touches overlap.
  // Resolve touch taps on release. Clearing pressed also ignores a later
  // compatibility click if a bonus draft has already reused the button.
  list.onpointerup=e=>{
    if(e.pointerType==='mouse' || pressed?.id!==e.pointerId) return;
    const {button,x,y}=pressed;
    pressed=null;
    if(button && Math.hypot(x-e.clientX,y-e.clientY)<15) button.click();
  };
  const rows=[0,1,2].map(i=>{
    const item=element(list,'button',{type:'button',id:'ember-choice-'+i});
    const image=element(item,'span',{className:'ember-art'});
    const inset=element(image,'span',{className:'ember-art'});
    const words=element(item,'span');
    const badge=element(words,'span',{className:'ember-fusion'});
    const name=element(words,'strong'),desc=element(words,'small'),note=element(words,'em');
    item.onclick=event=>{
      const accept=!event.detail || pressed?.button===item;
      pressed=null;
      if(accept) choose(i);
    };
    return {item,image,inset,badge,name,desc,note};
  });
  return (s,enabled)=>{
    pane.hidden=!s.offer.length;
    pressed=null;
    if(pane.hidden) return;
    title.textContent=t(s.reward==='chest'?treasure:upgrade,{n:s.level});
    const ready=unfused(s).length>0;
    rows.forEach(({item,image,inset,badge,name,desc,note},i)=>{
      item.disabled=!enabled;
      const id=s.offer[i],ingredients=recipes.get(id);
      item.dataset.fusion=String(!!ingredients);
      badge.hidden=inset.hidden=!ingredients;
      cardIcon(image,ingredients?.[0]??id);
      if(ingredients){
        const text=fusionText(id,t);
        item.dataset.evolution='false';
        cardIcon(inset,ingredients[1]);
        badge.textContent=t(fusion);
        name.textContent=text.name;
        desc.textContent=text.effect;
        note.hidden=false;
        note.textContent=text.ingredients;
        return;
      }
      const w=weapons.includes(id) ? id : weapons[runes.indexOf(id)];
      const r=partner(w);
      const now=w && !evolved(s,w) && s.skills[w]+(id===w)===3 && s.skills[r]+(id===r)>0;
      item.dataset.evolution=String(!!now);
      name.textContent=now ? t(evolutions[w]) : t(names[id])+' '+(rank[s.skills[id]+1] ?? '');
      desc.textContent=t(now?effects[w]:info[id]);
      const merge=ready && s.skills[id]===2;
      note.hidden=!w && !merge;
      note.textContent=now ? t(evo)+' · '+t(names[id]) : merge ? t(unlockFusion) :
        w ? t(pair)+' · '+t(names[id===w?r:w])+(id===r?' III':'') : '';
    });
  };
}
