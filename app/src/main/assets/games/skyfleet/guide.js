import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {actors,siege,gear} from './art.js';
import {label} from './catalog.js';

const art=(i,x,y,size,sheet=siege)=>stamp(sheet.icon(i),x,y,size);
const icon=(i,sheet)=>guideDiagram(art(i,80,38,75,sheet));
const slide=menuIcon('M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5');
const double=menuIcon('M7 21V3m-4 6 4-6 4 6m6 12V3m-4 6 4-6 4 6');
const example=guideDiagram(art(4,20,20,39)+art(3,139,20,33)+
  [52,74,96,118].map((x,i)=>art(4+i,x,17,29,actors)).join('')+
  '<path d="M78 50L55 24H111L90 50" fill="#0e9faf44"/>'+
  '<path d="M60 32L68 45M100 32L94 44M80 30V43" stroke="#21757b" stroke-width="2"/>'+
  art(2,65,60,31,actors)+art(2,95,60,31,actors)+art(2,80,61,31,actors)+
  '<path d="M47 60H16M21 55L16 60L21 65M113 60H144M139 55L144 60L139 65" stroke="#7c4b14" fill="none" stroke-width="3"/>');
const rune=guideDiagram(art(4,80,38,73)+
  '<text x="80" y="44" fill="#ffeda6" font-size="15" font-weight="bold" text-anchor="middle">+12</text>');
export const weaponNames=[label('Сила','Power'),label('Темп','Speed'),label('Пробиття','Piercing')];
const barrels=guideDiagram(art(3,42,39,68)+art(3,118,39,68)+
  art(0,42,17,33,gear)+art(1,118,17,33,gear)+
  '<path d="M78 67L53 48M62 48H53V56" stroke="#235d7c" stroke-width="4" fill="none"/>');
export const controls=[
  {label:label('Оборона','Defend'),example:[example,
    label('Веди приціл уздовж шеренги. Лучники стріляють самі.','Slide along the ranks to aim. Archers shoot automatically.')],rows:[
    [actionIcons.tap,label('Міст','Bridge'),label('Торкнися мосту, щоб почати оборону. Орда наступає хвилями. Знищ усіх ворогів хвилі, щоб зустріти наступну.',
      'Tap the bridge to defend it. Hordes advance in waves. Defeat every enemy before the next wave.')],
    [slide,label('Маневр','Steer'),label('Веди пальцем ліворуч чи праворуч або тримай ← чи →, A чи D. Покажи лучникам, який фланг прикривати.',
      'Drag left or right or hold ← or →, A or D. Direct the archers toward the threatened flank.')],
    [icon(2,actors),label('Приціл','Aim'),label('Стріли націлюються на ворогів у вузькому секторі. Веди приціл аж до парапету, щоб уразити крайній ряд.',
      'Archers aim at enemies in a narrow sector. Slide to the parapet to reach the outermost rank.')],
    [actionIcons.hint,label('Підказка','Hint'),label('Лампочка зупиняє час і позначає ціль золотим вістрям. Торкнися поля, щоб продовжити.',
      'The bulb pauses time and marks a target in gold. Tap to resume.')]
  ]},
  {label:label('Зброя','Bow'),rows:[
    [barrels,label('Зброя на мосту','Weapon barrels'),label('Наведи приціл на потрібну бочку й збий число до нуля, поки вона не доїхала до строю. З пари дістанеться лише одна. Кожне покращення має 4 ранги й діє до кінця битви.',
      'Aim at a barrel and shoot its count down to zero before it reaches your ranks. You can take one of each pair. Each upgrade has 4 ranks and lasts for this battle.')],
    [icon(0,gear),weaponNames[0],label('Кожна стріла завдає на 1 більше шкоди. Вогонь потроює нову силу.',
      'Each arrow deals 1 more damage. Fire triples your upgraded damage.')],
    [icon(1,gear),weaponNames[1],label('Між залпами минає приблизно на 0,067 с менше. На четвертому ступені залп лунає кожні 0,2 с.',
      'Shortens the gap between volleys by about 0.067 s. At rank four, archers fire every 0.2 s.')],
    [icon(2,gear),weaponNames[2],label('Стріла проходить крізь ще одного ворога. Кожне невитрачене пробиття дає +1 шкоди полководцю.',
      'Arrows pass through one more enemy. Each unused pierce deals 1 extra damage to the warlord.')]
  ]},
  {label:label('Здобич','Loot'),rows:[
    [rune,label('Підкріплення','Reinforcements'),label('Тримай приціл на синьому стязі, поки шкала не заповниться. Він додає лучників або подвоює стрій. При 48 лучниках стяг натомість прискорює залпи на 3 с.',
      'Aim at a blue banner until its meter fills. Gain archers or double your formation, up to 48. At full strength, fire twice as fast for 3 seconds.')],
    [icon(4),label('Заряд порталу','Charge a portal'),label('Кожне влучання у стяг із сяйвом додає ще одного бійця, аж до +18.',
      'Each arrow hitting a glowing banner adds another recruit, up to +18.')],
    [icon(5),label('Прокляття','Curse'),label('Відведи приціл від червоного стяга до заповнення шкали, інакше втратиш лучників.',
      'Aim away from a red banner before the meter fills or lose archers.')],
    [icon(3),label('Бочки','Barrels'),label('Розбий бочку стрілами. Її дар діє відразу. Забери здобич до кінця хвилі.',
      'Shoot a barrel open for an immediate bonus. Collect your loot before the wave ends.')],
    [icon(7),label('Вогняні стріли','Fire arrows'),label('Сагайдак дає потрійну шкоду на 8 секунд.','A quiver triples arrow damage for 8 seconds.')],
    [double,label('Подвійний залп','Double volley'),label('Дві стріли прискорюють стрільбу вдвічі на 8 секунд. Ефект поєднується з вогнем.',
      'Twin arrows double your fire rate for 8 seconds. Combine them with fire arrows.')],
    [icon(6),label('Щит','Shield'),label('Поглинає один удар або прокляття. Можна взяти лише один щит.',
      'Absorbs one hit or curse. You can carry one shield.')]
  ]},
  {label:label('Бій','Fight'),rows:[
    [icon(5,actors),label('Ближній бій','Melee'),label('Уцілілі вороги заходять із флангів і б’ють знову й знову. Розверни приціл на них до удару.',
      'Survivors close in from the flanks and strike repeatedly. Aim at them before they swing.')],
    [icon(0),label('Щитоносці','Shield bearers'),label('Щити зупиняють пробивні стріли й гасять вогонь. Удари щитоносців і некромантів забирають по двоє бійців.',
      'Shields stop piercing arrows and neutralize fire. Shield bearers and necromancers cost you two archers per hit.')],
    [icon(1),label('Виклик','Summoning'),label('Фіолетове коло навколо некроманта заповнюється. Вбий його до завершення ритуалу, щоб зупинити підкріплення.',
      'Defeat a necromancer before the violet ring fills to prevent reinforcements.')],
    [icon(2),label('Полководець','Warlord'),label('Вийди з червоного кола до удару. Втративши половину здоров’я, полководець кличе варту й атакує швидше. Його синій щит спадає після першого удару.',
      'Leave the red circle before impact. At half health the warlord calls in guards and attacks faster. His blue shield falls after his first strike.')],
    [slide,label('Вчасне ухилення','Perfect dodge'),label('За 0,3 с до удару контур стає золотим. Вийди з кола в цю мить, і лучники стрілятимуть удвічі частіше протягом 2 с.',
      'The ring turns gold 0.3 seconds before impact. Dodge out then to fire twice as fast for 2 seconds.')],
    [actionIcons.stars,'Три зірки',label('Переможи без втрат. Один удар знижує оцінку до двох зірок, наступний — до однієї. Загибель останнього лучника означає поразку.',
      'Win without losses. One hit leaves two stars, a second leaves one. Lose your last archer and the battle ends.')]
  ]}
];
