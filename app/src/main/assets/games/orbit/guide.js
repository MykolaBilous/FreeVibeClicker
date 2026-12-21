import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {pieces,fleet,fx,icons,symbols} from './art.js';
import {label} from './catalog.js';

const badge=kind=>fx.icon(icons[kind]);
const icon=kind=>guideDiagram(stamp(badge(kind),80,38,72));
const tile=kind=>guideDiagram(stamp(pieces.icon(5,45),80,38,144)+
  `<circle cx="80" cy="38" r="28" fill="#18367f"/><text x="80" y="51" fill="#fff" font-size="40" text-anchor="middle">${symbols[kind]}</text>`);
const example=guideDiagram(stamp(fleet.icon(1,28),80,61,96)+
  '<path stroke="#5746a3" stroke-width="3" fill="none" d="M5 60h21M5 60l7-7m-7 7 7 7M155 60h-21m21 0-7-7m7 7-7 7M30 6l44 38 35-29"/>'+
  stamp(badge('ball'),74,42,14)+stamp(pieces.icon(0,45),114,12,48));

export const controls=[
  {label:'Правила',example:[example,label('Веди корабель під кулю. Краї крил дають гостріший кут.','Slide under the ball. Wing tips send it farther sideways.')],rows:[
    [actionIcons.tap,label('Запуск','Launch'),label('Веди пальцем убік, щоб прицілитися. Відпусти й рухай корабель. Розбий усі кристали.','Drag sideways to aim. Release to launch, then steer the ship. Break every crystal.')],
    [icon('star'),label('Орбітальний удар','Orbital strike'),label('П’ять відбиттів заряджають автоматичний удар по блоку, найближчому по горизонталі.','Five returns trigger a strike on the block closest to your horizontal position.')],
    [actionIcons.stars,'Три зірки',label('Кожна втрата останньої кулі забирає життя. Заверши рівень із трьома життями. Серія до відбиття множить очки до ×5.','Losing the last ball costs a life. Finish with three lives. Break blocks between returns for up to ×5 points.')],
    [actionIcons.hint,label('Підказка','Hint'),label('Лампочка зупиняє гру й показує шлях головної кулі. Торкнися поля, щоб продовжити.','The bulb pauses play and traces the main ball. Tap the field to continue.')]
  ]},
  {label:label('Корабель','Ship'),rows:[
    [icon('wide'),label('Широкі крила','Wide wings'),label('З блоків із зіркою падають капсули. Злови зелену, щоб розширити крила на 18 с. Смужка під значком показує час.','Starred blocks drop capsules. Catch green to spread your wings for 18s. The bar under the icon shows time left.')],
    [icon('guns'),label('Спарені лазери','Twin lasers'),label('Протягом 10 с крила стріляють автоматично. Веди їх під цілі.','Your wings fire automatically for 10s. Line them up under targets.')],
    [icon('magnet'),label('Магніт','Magnet'),label('Протягом 14 с лови останню кулю. Прицілься й відпусти або зачекай 2 с до автозапуску.','Catch the last ball for 14s. Aim and release or wait 2s for automatic launch.')],
    [icon('shield'),label('Щит','Shield'),label('Нижній бар’єр поверне одну пропущену кулю.','The barrier below your ship returns one missed ball.')],
    [icon('heart'),label('Ремонт','Repair'),label('Повертає життя. Якщо вже є три, дає 500 очок.','Restores one life or adds 500 points at full health.')]
  ]},
  {label:label('Кулі','Balls'),rows:[
    [icon('split'),label('Розділення','Split'),label('Додає дві кулі, до п’яти на полі. Для продовження достатньо втримати одну.','Adds two balls, up to five in play. Keep one alive to continue.')],
    [icon('slow'),label('Холод','Frost'),label('Уповільнює всі кулі на 14 с і скасовує прискорення.','Slows all balls for 14s and cancels the speed boost.')],
    [icon('fire'),label('Вогонь','Fire'),label('Влуч у полум’я або злови його. Три удари зачеплять сусідні блоки. Новий заряд замінює попередній.','Hit or catch a flame. Three hits damage nearby blocks. A new charge replaces the previous one.')],
    [icon('arc'),label('Розряд','Arc'),label('Влуч у блискавку або злови її. Три удари вражають ще по дві найближчі цілі.','Hit or catch lightning. Three hits each strike two nearby targets.')]
  ]},
  {label:label('Загрози','Risks'),rows:[
    [icon('shrink'),label('Малі крила','Short wings'),label('Ухиляйся від червоних капсул. Стрілки всередину дають малий корабель на 12 с. Зелена капсула замінює його широким.','Dodge red capsules. Inward arrows give you a small ship for 12s. Green replaces it with the wide ship.')],
    [icon('fast'),label('Розгін','Overdrive'),label('Кулі летять швидше 10 с. Сніжинка скасовує розгін.','Balls speed up for 10s. A snowflake cancels the boost.')],
    [icon('tiny'),label('Мікрокулі','Micro balls'),label('На 10 с кулі стають меншими. Відбивай їх ближче до центру.','Balls shrink for 10s. Aim to return them near the center.')]
  ]},
  {label:label('Блоки','Blocks'),rows:[
    [tile('armor'),label('Броня','Armor'),label('Потрібні два удари або один пробій плазмою.','Takes two hits or one plasma strike.')],
    [tile('plasma'),label('Плазма','Plasma'),label('Влуч кулею у стрілку. Наступні чотири удари пробивають блоки без відскоку.','Hit the arrow with a ball. The next four hits pierce blocks without bouncing.')],
    [tile('bomb'),label('Вибух','Blast'),label('Пошкоджує сусідів і запускає ланцюгову реакцію.','Damages neighbors and triggers chain reactions.')],
    [tile('laser'),label('Промінь','Beam'),label('Вражає весь горизонтальний ряд.','Strikes the entire horizontal row.')]
  ]}
];
