import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {svg} from './sprites.js';
import {label} from './catalog.js';

const icon=id=>`<svg width="36" height="36" viewBox="0 0 100 100" aria-hidden="true">${svg(id)}</svg>`;
const wait=menuIcon('M6 3h12M6 21h12M7 3v5l8 8 2 2v3M17 3v5L7 18v3');
const bag=menuIcon('M4 10a8 6 0 0 1 16 0v10H4ZM9 5V2h6v3M7 13h10v4H7Z');
export const packTitle=label('Реліквії','Relics');
export const burst=label('Спалах','Flare');
export const actions=`
  <button id="ember-pack" type="button" aria-label="${packTitle}">${bag}<span id="ember-count">0</span></button>
  <button id="ember-wait" type="button" aria-label="${label('Чекати','Wait')}">${wait}<span>${label('Чекати','Wait')}</span></button>
  <button id="ember-flare" type="button">${icon('flame')}<span>${burst}</span></button>`;

export const controls=[
  {label:'Ходи',example:[guideDiagram(
    '<rect width="160" height="76" rx="14" fill="#323458"/><path d="M53 4v68M107 4v68" stroke="#171525" stroke-width="3"/>'+
    stamp(svg('fox'),27,36,53)+stamp(svg('chest'),133,38,48)+
    '<path d="M59 38h39L88 28m10 10L88 48" fill="none" stroke="#87ffc9" stroke-width="5"/>'),
    label('Змахни праворуч або торкнися скрині. Лисеня зробить один крок.','Swipe right or tap the chest. The fox takes one step.')],
    rows:[
      [actionIcons.tap,label('Один жест — один хід','One gesture, one turn'),
        label('Рухайся в чотирьох напрямках. До дальньої цілі лисеня саме знайде шлях. Вороги рухаються після тебе.','Move in four directions. The fox finds a path to distant targets. Enemies move after you.')],
      [icon('key'),label('Ключ і брама','Key and gate'),
        label('Підбери золотий ключ і стань на сходи у відкритій брамі. Можна втекти від ворогів.','Pick up the gold key and step onto the stairs in the open gate. You can leave enemies behind.')],
      [wait,label('Чекати','Wait'),
        label('Пропусти хід, щоб підманити ворога. Ліхтар за цей хід не заряджається.','Let enemies come closer without moving. Waiting does not charge your lantern.')]
    ]},
  {label:'Бій',rows:[
    [icon('knight'),label('Удар','Strike'),label('Торкнися ворога на сусідній клітинці, щоб завдати 2 шкоди. Лисеня лишиться на місці.','Tap an enemy one step away to deal 2 damage. The fox stays put.')],
    [icon('danger'),label('Червоні клітинки','Red tiles'),label('Після твого ходу вороги вдарять по червоних клітинках. Відійди, добий ворога або перерви атаку спалахом.','Enemies hit the red tiles after your turn. Dodge, finish the foe or interrupt it with a flare.')],
    [icon('flame'),burst,label('Крок або удар дає 1 заряд. За 4 заряди вдар усіх ворогів у золотих рамках на відстані до 2 клітинок. Спалах завдає 3 шкоди й зупиняє їх на хід.','Steps and strikes add 1 charge. Spend 4 to hit all gold-framed foes within 2 tiles. A flare deals 3 damage and stops them for a turn.')],
    [icon('king'),label('Король попелу','Ash King'),label('Останній бос б’є навколо себе або навхрест. На половині здоров’я він кличе підмогу і завдає 3 шкоди замість 2.','The final boss strikes around him or in a cross. At half health he calls for help and deals 3 damage instead of 2.')]
  ]},
  {label:packTitle,rows:[
    [icon('chest'),label('Вибір зі скрині','Chest choice'),label('Обери одну з трьох реліквій. Поєднуй їхні властивості до кінця забігу. Відкрий наплічник, щоб переглянути їх.','Pick one of three relics. Combine their powers for this run. Open your pack to review them.')],
    [icon('potion'),label('Зілля','Potion'),label('Зілля відновлює до 3 одиниць здоров’я. Після загибелі почнеш з першого поверху без реліквій.','A potion restores up to 3 health. Death takes you back to the first floor without your relics.')],
    [actionIcons.hint,'Підказка',label('Лампочка позначить наступний крок, удар або спалах.','The bulb highlights a step, strike or flare.')],
    [actionIcons.stars,'Три зірки',label('Вкладися в ліміт втраченого здоров’я та підказок біля зірки. Лікування не скасовує поранень.','Keep health lost plus hints within the limit by the star. Healing does not erase wounds.')]
  ]}
];

export const relicInfo={
  fang:['#fea362','M5 18 15 4l4-1v5L7 20m-4-6 7 7',label('Ікло рисі','Lynx fang'),label('Удар завдає на 1 більше шкоди.','Strikes deal 1 extra damage.')],
  glass:['#e499ff','M6 3h12l4 6-10 12L2 9ZM9 4l5 5-4 3 3 5',label('Кришталевий клинок','Glass blade'),label('+2 до удару, але −2 до межі здоров’я.','+2 strike damage, but −2 max health.')],
  sun:['#fff078','M7 12a5 5 0 1 0 10 0 5 5 0 0 0-10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',label('Сонячне скло','Sun glass'),label('Спалах дістає всіх ворогів на поверсі.','Flares reach the entire floor.')],
  wick:['#ffab66','M9 3h7l-3 7h7L8 22l2-9H4Z',label('Короткий ґніт','Short wick'),label('Для спалаху досить 3 зарядів.','A flare costs just 3 charges.')],
  torch:['#ff9863','M6 10c1 4 3 3 4 1S11 6 9 2c7 4 10 8 10 13a7 7 0 0 1-14-1Z',label('Живий вогонь','Wildfire'),label('Спалах завдає на 2 більше шкоди.','Flares deal 2 extra damage.')],
  leech:['#ff95aa','M12 3c0 4-7 8-7 12a7 7 0 0 0 14 0c0-4-7-8-7-12ZM9 15l2 2 4-4',label('Крапля життя','Lifedrop'),label('Кожен переможений ворог відновлює 1 здоров’я.','Heal 1 health for every enemy defeated.')],
  plate:['#93dfff','M12 2 3 6l2 11 7 5 7-5 2-11ZM12 3v18',label('Місячний щит','Moon shield'),label('Щит поглинає 2 шкоди зараз і на кожному новому поверсі.','Block 2 damage now and on each new floor.')],
  rose:['#fb839e','M12 21 4 13Q-2 4 8 4l4 4 4-4q10 0 4 9ZM9 12h6m-3-3v6',label('Дика троянда','Wild rose'),label('+3 до здоров’я та його межі.','Gain 3 health and 3 max health.')],
  storm:['#65eeec','M3 8l6 5 5-8 7 5M3 18l6-5 5 5 7-8',label('Грозова дуга','Storm arc'),label('Удар завдає ще й 2 шкоди сусідам цілі.','Strikes also deal 2 damage to foes next to the target.')],
  chain:['#ffcc62','M12 2l2 7 7-2-5 6 5 6-7-2-2 5-2-5-7 2 5-6-5-6 7 2Z',label('Іскра вибуху','Blast spark'),label('Здоланий ворог вибухає і завдає сусідам 2 шкоди.','Defeated foes explode for 2 damage to nearby enemies.')],
  crown:['#ffce58','M3 6l5 5 4-8 4 8 5-5-2 13H5ZM6 16h12',label('Бурштиновий вінець','Amber crown'),label('Кожен переможений ворог дає 1 заряд.','Gain 1 charge per enemy defeated.')],
  feather:['#86edab','M4 21 15 9M7 18C1 7 15 1 21 3l-2 9-6 1 4 2Q14 19 7 18Z',label('Перо фенікса','Phoenix feather'),label('На кожному новому поверсі віднови 2 здоров’я.','Heal 2 health on each new floor.')]
};
