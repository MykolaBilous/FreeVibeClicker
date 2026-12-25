import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {actors,siege,gear,hornPath} from './art.js';
import {label} from './catalog.js';

const art=(i,x,y,size,sheet=siege)=>stamp(sheet.icon(i),x,y,size);
const icon=(i,sheet=siege)=>`<svg aria-hidden="true" viewBox="0 0 100 100" width="38" height="38">${sheet.icon(i)}</svg>`;
const slide=menuIcon('M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5');
const double=menuIcon('M7 21V3m-4 6 4-6 4 6m6 12V3m-4 6 4-6 4 6');
const horn=`<svg aria-hidden="true" viewBox="0 0 24 24" width="35" height="35"><path d="${hornPath}" fill="#f1ae36" stroke="#79421c" stroke-width="1.25"/></svg>`;
const bridge='<rect x="1" y="1" width="158" height="74" rx="9" fill="#eed6ac" stroke="#ac8455" stroke-width="2"/>'+
  '<path d="M40 2H120V74H40Z" fill="#fdefcf"/><path d="M40 2V74M120 2V74" stroke="#a67d4d" stroke-width="2" stroke-dasharray="5 4"/>';
const line=[4,5,6].map((pose,i)=>art(pose,60+i*20,16,32,actors)).join('');
const archers=[1,2,1].map((pose,i)=>art(pose,65+i*15,57,35,actors)).join('');
const example=guideDiagram(bridge+art(3,20,28,42)+art(3,140,28,42)+line+
  '<path d="M66 45L54 26H106L94 45" fill="#0088bb32"/>'+
  '<path d="M66 31L71 42M94 31L89 42M80 29V42" stroke="#126391" stroke-width="2.4"/>'+archers+
  '<path d="M49 58H12M20 50L12 58L20 66M111 58H148M140 50L148 58L140 66" stroke="#074b72" fill="none" stroke-width="4"/>');
const barrels=guideDiagram(bridge+line+art(3,22,42,49)+art(3,138,42,49)+
  art(0,22,15,24,gear)+art(1,138,15,24,gear)+art(1,80,56,35,actors)+
  '<path d="M59 57L41 49M44 58L41 49L50 46M101 57L119 49M116 58L119 49L110 46" stroke="#074b72" fill="none" stroke-width="3"/>');

export const weaponNames={
  power:label('Скорпіон','Scorpion'),speed:label('Самостріл','Repeater'),pierce:label('Баліста','Ballista'),
  bow:label('Лук','Bow'),recruit:label('Лучники','Archers'),fire:label('Вогонь','Fire'),
  shield:label('Щит','Shield'),double:label('Залп ×2','Volley ×2'),horn:label('Сурма','Horn')
};
export const controls=[
  {label:label('Рух','Move'),example:[example,
    label('У центрі стріляй по орді. Веди вбік до бочки й назад у центр.',
      'Shoot down the middle. Slide to a barrel, then back to the center.')],rows:[
    [actionIcons.tap,label('Початок','Start'),label('Торкнися мосту. Загін стріляє сам. Нова хвиля підходить, поки ти б’єшся з попередньою.',
      'Tap the bridge. Your archers fire automatically. The next wave can arrive while you fight the last one.')],
    [slide,label('Приціл','Aim'),label('Веди пальцем ліворуч або праворуч. На краю загін стріляє тільки по бочках. На клавіатурі тримай ← або →, A або D.',
      'Drag left or right. On either side, your archers fire only at barrels. On a keyboard, hold ← or →, A or D.')],
    [icon(3),label('Коли повертатися','When to return'),label('Число на бочці падає з кожним влучанням. Щойно бочка розбита, веди загін назад. Якщо вороги вже близько, пропусти здобич.',
      'Each hit lowers the barrel count. Move back as soon as it breaks. Skip the loot if enemies are close.')],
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
  {label:label('Бочки','Loot'),rows:[
    [icon(3),label('Дві нагороди','Two rewards'),label('Звичайні бочки можна розбити обидві. На старті ліворуч чекають 12 лучників, праворуч — вогонь.',
      'You can break both supply barrels. The first pair offers 12 archers on the left and fire on the right.')],
    [icon(1,actors),weaponNames.recruit,label('Поповни загін до 48 бійців. Якщо стрій уже повний, отримаєш подвійний залп на 3 секунди.',
      'Recruit up to 48 archers. At full strength, gain double volleys for 3 seconds instead.')],
    [icon(7),weaponNames.fire,label('На 6 секунд потроює шкоду. Щитоносці й полководець захищені від вогню.',
      'Triple your damage for 6 seconds. Shield bearers and the warlord resist the fire bonus.')],
    [double,weaponNames.double,label('На 6 секунд стрільба стає вдвічі частішою. Поєднуй із вогнем.',
      'Fire twice as often for 6 seconds. Combine with fire.')],
    [icon(6),weaponNames.shield,label('Зупиняє один удар. Можна нести лише один щит. На хвилі перед полководцем завжди є щит і лучники.',
      'Block one hit. The wave before the warlord always offers a shield and archers. Shields do not stack.')],
    [horn,weaponNames.horn,label('Відкидає орду, перериває замахи та ритуали. Повернись у центр, поки вороги оговтуються.',
      'Push the horde back and interrupt attacks and rituals. Return to the center while enemies recover.')]
  ]},
  {label:label('Бій','Fight'),rows:[
    [icon(5,actors),label('Ближній бій','Melee'),label('Ворог, що дістався до строю, б’є знову й знову. Повертайся в центр, щойно почнеться замах.',
      'Enemies that reach your ranks keep striking. Return to the center as soon as they wind up.')],
    [icon(0),label('Щитоносці','Shield bearers'),label('Щит затримує стріли й болти. Баліста пробиває його та вражає бійців позаду.',
      'Shields stop arrows and bolts. The ballista can pierce them and hit the ranks behind.')],
    [icon(1),label('Некромант','Necromancer'),label('Знищ некроманта, поки фіолетове коло не заповнилося. Інакше він викличе трьох скелетів.',
      'Defeat the necromancer before the violet ring fills or it will summon three skeletons.')],
    [icon(2),label('Полководець','Warlord'),label('Спершу добий варту, тоді переведи вогонь на полководця. Його удар забирає 4 бійців. На половині здоров’я він прискорюється і забирає вже 6.',
      'Finish off the guards, then focus fire on the warlord. A strike costs 4 archers. At half health he speeds up and takes 6 per hit.')],
    [actionIcons.stars,'Три зірки',label('Переможи без втрат. Один удар із втратами залишає дві зірки, наступний — одну. Втрата останнього бійця означає поразку.',
      'Win without losses. One hit that costs archers leaves two stars, a second leaves one. Lose your last archer and the battle ends.')]
  ]}
];
