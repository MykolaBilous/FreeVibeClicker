import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {actors,siege,gear,hornPath} from './art.js';
import {label} from './catalog.js';
import {maxArchers,shooters} from './model.js';

const volley=shooters({archers:maxArchers});
const art=(i,x,y,size,sheet=siege)=>stamp(sheet.icon(i),x,y,size);
const icon=(i,sheet=siege)=>`<svg aria-hidden="true" viewBox="0 0 100 100" width="38" height="38">${sheet.icon(i)}</svg>`;
const slide=menuIcon('M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5');
const double=menuIcon('M7 21V3m-4 6 4-6 4 6m6 12V3m-4 6 4-6 4 6');
const horn=`<svg aria-hidden="true" viewBox="0 0 24 24" width="35" height="35"><path d="${hornPath}" fill="#f1ae36" stroke="#79421c" stroke-width="1.25"/></svg>`;
const bridge='<rect width="160" height="76" rx="9" fill="#60c5dc"/>'+
  '<path d="M24 1H136L158 75H2Z" fill="#eed6ac" stroke="#ac8455" stroke-width="2"/>'+
  '<path d="M51 2H109L121 74H39Z" fill="#fdefcf"/><path d="M51 2L39 74M109 2L121 74" stroke="#a67d4d" stroke-width="2"/>';
const line=[4,5,6].map((pose,i)=>art(pose,63+i*17,14,26,actors)).join('');
const archers=[[72,49],[88,49],[64,62],[80,62],[96,62]].map(([x,y],i)=>art(i%2+1,x,y,24,actors)).join('');
const standard='<path d="M2 3H34L33 19L18 22L3 19Z" fill="#0874db" stroke="#ffc964" stroke-width="2"/>'+
  '<path d="M7 12H17M12 7V17M21 10L25 7V17" fill="none" stroke="white" stroke-width="3"/>';
const banner=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})">${standard}</g>`;
const example=guideDiagram(bridge+banner(19,5,.8)+banner(9,24,1)+art(3,130,34,38)+line+
  art(6,63,31,19)+art(6,97,31,19)+
  '<path d="M74 23L76 39M86 23L84 39M80 24V40" stroke="#126391" stroke-width="2.4"/>'+archers+
  '<circle cx="21" cy="60" r="9" fill="#fff" stroke="#074b72" stroke-width="3"/>'+
  '<path d="M21 60H50M43 53L50 60L43 67" stroke="#074b72" fill="none" stroke-width="4" stroke-linecap="round"/>');
const barrels=guideDiagram(bridge+line+art(3,27,42,45)+art(3,133,42,45)+
  art(0,35,15,24,gear)+art(1,125,15,24,gear)+art(1,80,56,35,actors)+
  '<path d="M60 57L44 49M47 58L44 49L53 46M100 57L116 49M113 58L116 49L107 46" stroke="#074b72" fill="none" stroke-width="3"/>');

export const weaponNames={
  power:label('Скорпіон','Scorpion'),speed:label('Самостріл','Repeater'),pierce:label('Баліста','Ballista'),
  bow:label('Лук','Bow'),recruit:label('Лучники','Archers'),fire:label('Вогонь','Fire'),
  shield:label('Щит','Shield'),double:label('Залп ×2','Volley ×2'),horn:label('Сурма','Horn')
};
export const controls=[
  {label:label('Рух','Move'),example:[example,
    label('Збери загін ліворуч. Веди в центр і стримуй орду.',
      'Recruit on the left. Drag to the center to stop the horde.')],rows:[
    [actionIcons.tap,label('Початок','Start'),label('Торкнися лівої смуги. Кожен синій штандарт +1 додає лучника. На першій хвилі загін може зрости з 1 до 28 бійців.',
      'Tap the left lane. Each blue +1 banner adds an archer. Grow your squad from 1 to 28 in the first wave.')],
    [slide,label('Приціл','Aim'),label('Веди пальцем ліворуч або праворуч. У центрі загін сам стріляє по орді. На клавіатурі тримай ← або →, A або D.',
      'Drag left or right. In the center, your archers fire at the horde automatically. On a keyboard, hold ← or →, A or D.')],
    [`<svg aria-hidden="true" viewBox="0 0 36 24" width="38" height="38">${standard}</svg>`,label('Штандарти','Banners'),label('Під час набору лучники обстрілюють ближній фланг орди. Коли смуга спорожніє, стрільба припиниться. Повертайся в центр.',
      'While recruiting, archers fire at the nearest flank of the horde. Once the lane is empty, they stop firing. Drag back to the center.')],
    [actionIcons.hint,label('Підказка','Hint'),label('Лампочка зупиняє бій. Золоте вістря показує, куди навести приціл. Торкнися мосту, щоб продовжити.',
      'The bulb pauses combat. A gold arrow shows where to aim. Tap the bridge to resume.')]
  ]},
  {label:label('Зброя','Gear'),example:[barrels,
    label('З двох бочок зі зброєю обери одну. Розбий її, щоб одразу змінити зброю.',
      'Pick one of the two weapon barrels. Break it to switch weapons immediately.')],rows:[
    [icon(0,gear),weaponNames.power,label('Важкі болти вибухають. Ранг скорпіона підсилює удар, а пробиття збільшує радіус вибуху.',
      'Heavy bolts explode. Scorpion ranks increase damage. Piercing makes the blast wider.')],
    [icon(1,gear),weaponNames.speed,label('Стріляє чергами. Кожен третій болт посилений. Кожен ранг прискорює стрільбу.',
      'Fires in bursts with a stronger bolt in every three. Each rank increases firing speed.')],
    [icon(2,gear),weaponNames.pierce,label('Довгі списи пробивають шеренги. Кожен ранг дозволяє вразити більше цілей.',
      'Long spears pierce enemy ranks. Each rank lets you hit more targets.')],
    [icon(3,gear),label('Зміна зброї','Switching weapons'),label('Починаєш із лука. Діє остання взята зброя. Силу, темп і пробиття можна підняти до IV рангу. Вони зберігаються до кінця битви.',
      'Start with a bow. The last weapon you picked up is active. Keep your power, speed and piercing ranks until the battle ends. Each goes up to IV.')]
  ]},
  {label:label('Здобич','Loot'),rows:[
    [icon(3),label('Бочки','Barrels'),label('На смузі з бочкою загін стріляє тільки в неї. Число показує, скільки влучань залишилось. За хвилю можна розбити дві бочки з припасами.',
      'In a barrel lane, your archers target only the barrel. Its number counts down the hits left. If neither barrel holds a weapon, you can break both.')],
    [icon(1,actors),weaponNames.recruit,label(`Збери до ${maxArchers} лучників. У повному строю наступний штандарт подвоїть темп стрільби на 3 секунди.`,
      `Recruit up to ${maxArchers} archers. At full strength, the next banner doubles your firing rate for 3 seconds.`)],
    [icon(7),weaponNames.fire,label('На 6 секунд потроює шкоду. Ворожі щитоносці й полководець захищені від вогню.',
      'Triple your damage for 6 seconds. Enemy shield bearers and the warlord resist fire.')],
    [double,weaponNames.double,label('На 6 секунд стрільба стає вдвічі частішою. Поєднуй із вогнем.',
      'Fire twice as often for 6 seconds. Combine with fire.')],
    [icon(6),weaponNames.shield,label('Відновлює обох щитоносців і блокує один удар по лучниках. Можна нести лише один щит.',
      'Restore both shield bearers and block one hit on your archers. Shields do not stack.')],
    [horn,weaponNames.horn,label('Відкидає орду, перериває замахи та ритуали. Повернись у центр, поки вороги оговтуються.',
      'Push the horde back and interrupt attacks and rituals. Return to the center while enemies recover.')]
  ]},
  {label:label('Бій','Fight'),rows:[
    [icon(6),label('Союзні щитоносці','Allied shield bearers'),label('Кожен тримає свою позицію й витримує шість ударів. Цілься туди, де орда відтісняє щитоносця. Полководець проходить повз них.',
      'Each holds a separate position for six hits. Aim where the horde is pushing a shield bearer back. The warlord walks past them.')],
    [icon(2,actors),label('Стрій','Formation'),label(`За один залп стріляють до ${volley} бійців. У більшому загоні лучники стріляють по черзі. Нові хвилі підходять без пауз.`,
      `Up to ${volley} archers fire per volley. In larger squads, archers take turns. New waves arrive without a break.`)],
    [icon(5,actors),label('Ближній бій','Melee'),label('Ворог, що дістався до строю, б’є знову й знову. Повертайся в центр, щойно почнеться замах.',
      'Enemies that reach your ranks keep striking. Return to the center as soon as they wind up.')],
    [icon(0),label('Ворожі щитоносці','Enemy shield bearers'),label('Щит затримує стріли й болти. Баліста пробиває його та вражає бійців позаду.',
      'Shields stop arrows and bolts. The ballista can pierce them and hit the ranks behind.')],
    [icon(1),label('Некромант','Necromancer'),label('Знищ некроманта, поки фіолетове коло не заповнилося. Інакше він викличе трьох скелетів.',
      'Defeat the necromancer before the violet ring fills or it will summon three skeletons.')],
    [icon(2),label('Полководець','Warlord'),label('Спершу добий варту, тоді переведи вогонь на полководця. Його удар забирає 4 бійців. На половині здоров’я він прискорюється і забирає вже 6.',
      'Finish off the guards, then focus fire on the warlord. A strike costs 4 archers. At half health he speeds up and takes 6 per hit.')],
    [actionIcons.stars,'Три зірки',label('Переможи без втрат серед лучників. Перший удар із втратами залишає дві зірки, другий — одну. Загибель останнього лучника означає поразку.',
      'Win without losing archers. One hit that costs archers leaves two stars, a second leaves one. Lose your last archer and the battle ends.')]
  ]}
];
