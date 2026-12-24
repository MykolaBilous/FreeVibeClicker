import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {actors,siege} from './art.js';
import {label} from './catalog.js';

const art=(i,x,y,size,sheet=siege)=>stamp(sheet.icon(i),x,y,size);
const icon=(i,sheet)=>guideDiagram(art(i,80,38,75,sheet));
const slide=menuIcon('M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5');
const double=menuIcon('M7 21V3m-4 6 4-6 4 6m6 12V3m-4 6 4-6 4 6');
const example=guideDiagram(art(4,28,19,40)+art(3,131,18,35)+
  art(5,83,16,30,actors)+art(4,67,17,30,actors)+art(6,96,17,30,actors)+
  art(2,62,54,37,actors)+art(2,99,54,37,actors)+art(2,80,57,37,actors)+
  '<path d="M45 61H27V42M21 49L27 42L33 49" stroke="#795228" fill="none" stroke-width="3"/>');
const rune=guideDiagram(art(4,80,38,73)+
  '<text x="80" y="44" fill="#ffeda6" font-size="15" font-weight="bold" text-anchor="middle">+12</text>');
export const controls=[
  {label:label('Загін','Legion'),example:[example,
    label('Веди загін до синього стяга. Лучники стріляють самі.','Slide to the blue banner. Archers fire automatically.')],rows:[
    [actionIcons.tap,label('Початок битви','Start the battle'),label('Торкнися мосту, щоб вирушити. Загін рухається до місця дотику по ширині мосту.',
      'Tap the bridge to advance. Your archers move across the bridge toward your touch.')],
    [slide,label('Маневр','Steer'),label('Веди пальцем ліворуч або праворуч. На клавіатурі тримай ← або →, A або D.',
      'Drag left or right. On a keyboard hold ← or →, A or D.')],
    [icon(2,actors),label('Залп','Volley'),label('Кожен лучник випускає одну стрілу. Загін б’є прямо перед собою. Випущені стріли не змінюють курсу.',
      'Each archer fires one arrow straight ahead. Arrows already in flight keep their course.')],
    [actionIcons.hint,label('Підказка','Hint'),label('Лампочка зупиняє час. Золота стрілка вказує на безпечний напрямок. Торкнися поля, щоб продовжити.',
      'The bulb pauses time. A gold arrow suggests a safe direction. Tap to resume.')]
  ]},
  {label:label('Здобич','Spoils'),rows:[
    [rune,label('Підкріплення','Reinforcements'),label('Проведи центр загону через синій портал. Він додає вказану кількість лучників або подвоює стрій. Межа — 48.',
      'Guide the center of your formation through a blue portal to add archers or double your ranks. The limit is 48.')],
    [icon(4),label('Заряд порталу','Charge a portal'),label('Сяйво над синім стягом означає, що кожне влучання додає ще одного бійця, аж до +18.',
      'A glow above a blue banner means each hit adds one more recruit, up to +18.')],
    [icon(5),label('Прокляття','Curse'),label('Обходь червоний стяг. Число показує, скільки лучників загине.',
      'Avoid red banners. The number shows how many archers you will lose.')],
    [icon(3),label('Бочки','Barrels'),label('Спершу знищ захисників, потім розбий бочку стрілами. Її дар діє відразу.',
      'Clear the guards and shoot the barrel open. Its reward takes effect immediately.')],
    [icon(7),label('Вогняні стріли','Fire arrows'),label('Сагайдак дає потрійну шкоду на 8 секунд.','A quiver triples arrow damage for 8 seconds.')],
    [double,label('Подвійний залп','Double volley'),label('Дві стріли прискорюють стрільбу вдвічі на 8 секунд. Ефект поєднується з вогнем.',
      'Twin arrows double your fire rate for 8 seconds. Combine them with fire arrows.')],
    [icon(6),label('Щит','Shield'),label('Поглинає один удар або прокляття. Можна взяти лише один щит.',
      'Absorbs one hit or curse. You can carry one shield.')]
  ]},
  {label:label('Бій','Combat'),rows:[
    [icon(5,actors),label('Орда','Horde'),label('Скелети, які прорвуться до центру загону, завдадуть одного удару за хвилю. Розстріляй їх або відійди вбік.',
      'Skeletons that reach your center deal one hit per wave. Shoot them or move aside.')],
    [icon(0),label('Щитоносці','Shield bearers'),label('Тримай вогонь на важких бійцях. Щитоносці й некроманти витримують кілька влучань.',
      'Concentrate fire on armored units. Shield bearers and necromancers withstand multiple hits.')],
    [icon(2),label('Полководець','Warlord'),label('Цілься у ватажка й виходь із червоного кола до удару. Втративши половину здоров’я, він кличе варту й атакує швидше.',
      'Aim at the warlord and leave the red circle before impact. At half health he calls in guards and attacks faster.')],
    [actionIcons.stars,'Три зірки',label('Переможи без втрат. Один удар знижує оцінку до двох зірок, наступний — до однієї. Загибель останнього лучника означає поразку.',
      'Win without losses. One hit leaves two stars, a second leaves one. Lose your last archer and the battle ends.')]
  ]}
];
