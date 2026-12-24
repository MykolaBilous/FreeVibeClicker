import {guideDiagram} from '../../shared/control-guide.js';
import {actionIcons} from '../../shared/game-icons.js';
import {stamp} from '../../shared/scene.js';
import {label} from './catalog.js';
import {actors,foes,icons,iconIndex,relicArt} from './sprites.js';
import {evolved,partner,runes,weapons} from './model.js';

const icon=(source,index)=>`<svg aria-hidden="true" viewBox="0 0 100 100" width="38" height="38">${source.icon(index)}</svg>`;
const backdrop='<rect width="160" height="76" rx="12" fill="#102131"/>';
const joystick='<g transform="translate(58 40)"><circle r="23" fill="#123e3b" stroke="#a1e9bb" stroke-width="2"/><path d="M-7 7 20-20m-12 0h12v12" fill="none" stroke="#fcda94" stroke-width="4"/><circle cx="14" cy="-14" r="7" fill="#ffdf88"/></g>';
export const controls=[
  {label:label('Рух','Move'),example:[guideDiagram(backdrop+stamp(actors.icon(2),113,34,67)+joystick),
    label('Притисни палець і веди в бік руху. Мисливець стріляє сам.','Hold and drag to move. The hunter fires automatically.')],
    rows:[
      [actionIcons.tap,label('Біг','Run'),label('Джойстик з’явиться під пальцем. Відпусти, щоб зупинитися. На клавіатурі працюють WASD і стрілки.','The joystick appears under your finger. Release to stop. On a keyboard, use WASD or the arrow keys.')],
      [icon(icons,10),label('Кристали досвіду','Experience crystals'),label('Пробігай біля блакитних кристалів, щоб притягнути їх. Коли смуга заповниться, бій зупиниться для вибору.','Run near blue crystals to draw them in. Filling the bar pauses combat for an upgrade.')],
      [icon(foes,1),label('Прорив','Break through'),label('Веди орду по дузі та уникай зіткнень. Вовк завмирає перед ривком уздовж червоної лінії.','Lead the horde in a curve and avoid contact. Wolves stop before lunging along a red line.')]
    ]},
  {label:label('Зброя','Weapons'),example:[guideDiagram(backdrop+stamp(icons.icon(0),32,38,55)+
    '<path d="M72 38h16M80 30v16" stroke="#ffdb99" stroke-width="4"/>'+stamp(icons.icon(4),128,38,55)),
    label('Арбалет III + рубін = Драконів подих','Crossbow III + ruby = Dragon breath')],
    rows:[
      [icon(icons,0),label('Еволюція','Evolution'),label('Збери три ранги зброї і хоча б одну парну руну в будь-якому порядку. Еволюція спрацює відразу.','Collect three weapon ranks and a matching rune in either order. The weapon evolves immediately.')],
      [icon(icons,1),label('Серпи + Крилаті чоботи','Sickles + Winged boots'),label('Буревій додає другу орбіту лез.','Tempest adds a second orbit of blades.')],
      [icon(icons,2),label('Вогняне кільце + Магніт','Fire ring + Magnet'),label('Сонячна буря випускає другу, ширшу хвилю.','Solar storm sends out a second, wider pulse.')],
      [icon(icons,3),label('Блискавка + Пісочний годинник','Lightning + Hourglass'),label('Гроза вражає до дев’яти ворогів за раз.','Thunderstorm hits up to nine enemies at once.')]
    ]},
  {label:label('Ніч','Night'),rows:[
    [icon(relicArt,0),label('Реліквії','Relics'),label('Відкрий «Реліквії» перед стартом або в меню паузи. Виконуй завдання за один забіг. Обери до двох реліквій на наступний забіг. Відкриті речі зберігаються навіть після поразки.','Open Relics before starting or from the pause menu. Complete each task in one run. Equip up to two relics for the next run. Unlocks survive defeat.')],
    [icon(foes,5),label('Скрині','Chests'),label('Золотий покажчик веде до найближчої скрині. Підійди впритул для додаткового вибору.','The gold pointer leads to the nearest chest. Get close for an extra upgrade.')],
    [icon(foes,6),label('Святині','Shrines'),label('Зелений покажчик веде до святині. Вона один раз лікує на 35 і притягує всі кристали.','Follow the green pointer. Each shrine heals 35 and attracts all crystals once.')],
    [icon(foes,4),label('Лісовий демон','Forest demon'),label('Після хвиль по 15 секунд настає бій з демоном. Зміни напрямок, коли бачиш кола або смугу. Шукай просвіт між променями залпу. На межі кожної третини здоров’я демон ненадовго отримує щит.','After the 15-second waves, fight the demon. Change direction when circles or a stripe appear. Dodge between the volley lines. The demon shields briefly after losing each third of its health.')],
    [actionIcons.hint,'Підказка',label('Зупиняє час і показує шлях до здобичі. Торкнися поля, щоб продовжити.','Stops time and marks the way to loot. Touch the field to continue.')],
    [actionIcons.stars,'Три зірки',label('Не перевищ ліміт влучань по тобі та підказок. Щит блокує влучання.','Stay within the limit of hits taken plus hints. A shield blocks a hit.')]
  ]}
];

const names={
  bolt:label('Арбалет','Crossbow'),sickle:label('Серпи','Sickles'),nova:label('Вогняне кільце','Fire ring'),
  chain:label('Блискавка','Lightning'),ruby:label('Рубін','Ruby'),boots:label('Крилаті чоботи','Winged boots'),
  magnet:label('Магніт','Magnet'),sand:label('Пісочний годинник','Hourglass'),
  life:label('Еліксир життя','Elixir of life'),shield:label('Оберіг','Ward'),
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
  heal:label('Повністю відновлює здоров’я.','Fully restores health.'),
  storm:label('Спали ворогів одним потужним спалахом.','Scorch enemies with a powerful pulse.'),
  vacuum:label('Притягни всі кристали.','Draw in all crystals.')
};
export const evolutions={
  bolt:label('Драконів подих','Dragon breath'),sickle:label('Буревій','Tempest'),
  nova:label('Сонячна буря','Solar storm'),chain:label('Гроза','Thunderstorm')
};
const effects={
  bolt:label('П’ять вогняних стріл пробивають до шести цілей.','Five fiery bolts pierce up to six enemies.'),
  sickle:label('Дві зустрічні орбіти гострих лез.','Two rings of blades spin in opposite directions.'),
  nova:label('Друга вогняна хвиля б’є ще далі.','A second pulse reaches even farther.'),
  chain:label('Блискавка перескакує на дев’ять цілей.','Lightning arcs through nine targets.')
};
const rank=['','I','II','III'];
const upgrade=label('Рівень {n} · Обери підсилення','Level {n} · Choose a power');
const treasure=label('Здобич зі скрині','Chest reward');
const evo=label('Еволюція','Evolution');
const pair=label('Пара','Pair');
const element=(root,tag,attrs={})=>root.appendChild(Object.assign(document.createElement(tag),attrs));
export function choices(canvas,t,choose){
  const pane=element(canvas.parentElement,'section',{id:'ember-pane',hidden:true});
  const title=element(pane,'h2',{id:'ember-title'});
  pane.setAttribute('aria-labelledby',title.id);
  const list=element(pane,'div');
  // Prevent the touch that earned an upgrade from accepting a card on release.
  let pressed;
  list.onpointerdown=e=>{pressed=e.target.closest('button');};
  list.onpointercancel=()=>{pressed=null;};
  const rows=[0,1,2].map(i=>{
    const item=element(list,'button',{type:'button',id:'ember-choice-'+i});
    const image=element(item,'span',{className:'ember-art'});
    const words=element(item,'span');
    const name=element(words,'strong'),desc=element(words,'small'),note=element(words,'em');
    item.onclick=event=>{
      const accept=!event.detail || pressed===item;
      pressed=null;
      if(accept) choose(i);
    };
    return {item,image,name,desc,note};
  });
  return (s,enabled)=>{
    pane.hidden=!s.offer.length;
    if(pane.hidden){pressed=null;return;}
    title.textContent=t(s.reward==='chest'?treasure:upgrade,{n:s.level});
    rows.forEach(({item,image,name,desc,note},i)=>{
      item.disabled=!enabled;
      const id=s.offer[i],icon=iconIndex[id];
      const w=weapons.includes(id) ? id : weapons[runes.indexOf(id)];
      const r=partner(w);
      const now=w && !evolved(s,w) && s.skills[w]+(id===w)===3 && s.skills[r]+(id===r)>0;
      item.dataset.evolution=String(!!now);
      image.style.backgroundPosition=(icon%4*100/3)+'% '+Math.floor(icon/4)*50+'%';
      name.textContent=now ? t(evolutions[w]) : t(names[id])+' '+(rank[s.skills[id]+1] ?? '');
      desc.textContent=t(now?effects[w]:info[id]);
      note.hidden=!w;
      if(w) note.textContent=now ? t(evo)+' · '+t(names[id]) :
        t(pair)+' · '+t(names[id===w?r:w])+(id===r?' III':'');
    });
  };
}
