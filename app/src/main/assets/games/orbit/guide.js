import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {stamp} from '../../shared/scene.js';
import {pieces,fleet,fx,icons,steel} from './art.js';
import {crystal,bombColor,prismColor} from './formations.js';
import {label} from './catalog.js';

const badge=kind=>fx.icon(icons[kind]);
const icon=kind=>guideDiagram(stamp(badge(kind),80,38,72));
export const fireIcon=menuIcon('M12 20V3m-7 7 7-7 7 7M4 20h16');
const slide=menuIcon('M5 8l-4 4 4 4m14-8 4 4-4 4M9 8v8m3-9v10m3-9v8');
const keyboard=menuIcon('M2 5h20v14H2zM5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M7 16h10');
const large=guideDiagram('<circle cx="80" cy="38" r="34" fill="#00965d"/><circle cx="75" cy="38" r="21" fill="#cefdff"/><circle cx="97" cy="53" r="16" fill="#008a56"/><path d="M86 53h22M97 42v22" stroke="white" stroke-width="6"/>');
const tile=color=>guideDiagram(stamp(pieces.icon(color,45),80,38,144));
const wall=guideDiagram('<g transform="translate(12 8) scale(5)">'+
  steel.map(([color,path])=>`<path fill="${color}" d="${path}"/>`).join('')+'</g>');
const example=guideDiagram(stamp(fleet.icon(2,28),80,61,96)+
  '<path stroke="#5746a3" stroke-width="3" fill="none" d="M5 60h21M5 60l7-7m-7 7 7 7M155 60h-21m21 0-7-7m7 7-7 7M30 6l44 38 35-29"/>'+
  stamp(badge('ball'),74,42,14)+stamp(pieces.icon(0,45),114,12,48));

export const controls=[
  {label:'Правила',example:[example,label('Веди корабель під кулю. Краї крил дають гостріший кут.','Slide under the ball. Wing tips send it farther sideways.')],rows:[
    [slide,label('На телефоні','Touch'),label('Веди пальцем по синій смузі або полю. Можеш почати в будь-якому місці. Рух угору чи вниз змінює кут пуску.','Slide anywhere on the blue pad or the field to steer. Drag up or down to aim.')],
    [fireIcon,label('Запуск куль','Launch balls'),label('Торкнися смуги або поля. Під час руху можна натиснути «Пуск» другим пальцем.','Tap the pad or field. While steering, tap Launch with a second finger.')],
    [keyboard,label('На ПК','Keyboard'),label('A/D або ←/→ рухають корабель. W/S або ↑/↓ змінюють кут. Пробіл запускає кулі.','A/D or ←/→ move the ship. W/S or ↑/↓ adjust aim. Space launches balls.')],
    [icon('wide'),label('Капсули','Capsules'),label('З деяких розбитих кристалів падають капсули. Лови їх крилами, оминай червоні.','Some crystals drop capsules when broken. Catch them with your wings and dodge red ones.')],
    [actionIcons.stars,'Три зірки',label('Кожна втрата останньої кулі забирає життя. Заверши рівень із трьома життями.','Losing the last ball costs a life. Finish with three lives.')],
    [actionIcons.hint,label('Підказка','Hint'),label('Лампочка зупиняє гру й показує шлях головної кулі. Торкнися поля, щоб продовжити.','The bulb pauses play and traces the main ball. Tap the field to continue.')]
  ]},
  {label:label('Корабель','Ship'),example:[
    guideDiagram(stamp(fleet.icon(0,45),31,11,34)+stamp(fleet.icon(1,34),112,11,55)+
      stamp(fleet.icon(2,29),79,35,72)+stamp(fleet.icon(3,25),34,62,66)+stamp(fleet.icon(4,22),115,62,88)),
    label('П’ять розмірів від −2 до +2. Старт і нове життя — розмір 0.','Five sizes from −2 to +2. Each life starts at size 0.')],rows:[
    [icon('wide'),label('Розширення','Expand'),label('Зелена капсула додає один розмір. Дві поспіль від старту дають найбільший корабель. Розмір не зникає з часом.','Green adds one size. Catch two from the starting size to reach the widest ship. Size changes do not expire.')],
    [icon('guns'),label('Спарені лазери','Twin lasers'),label('Обидва крила автоматично стріляють 10 с, навіть коли магніт тримає кулі.','Both wings fire automatically for 10s, even while the magnet holds balls.')],
    [icon('magnet'),label('Магніт','Magnet'),label('Протягом 14 с крила ловлять кожну кулю. Рухайся вільно. Пробіл або «Пуск» випускає всі спіймані кулі разом.','Catch every returning ball for 14s. Keep steering. Space or Launch releases all caught balls together.')],
    [icon('shield'),label('Щит','Shield'),label('Нижній бар’єр поверне одну пропущену кулю.','The barrier below your ship returns one missed ball.')],
    [icon('heart'),label('Ремонт','Repair'),label('Повертає життя. Якщо вже є три, дає 500 очок.','Restores one life or adds 500 points at full health.')]
  ]},
  {label:label('Кулі','Balls'),rows:[
    [icon('split'),label('Потроєння','Triple'),label('Кожна куля стає трьома, навіть на магніті. Дві капсули поспіль дають 1 → 3 → 9 куль.','Each ball becomes three, even when caught. Two pickups in a row give 1 → 3 → 9 balls.')],
    [large,label('Збільшення куль','Grow balls'),label('Збільшує всі кулі на один крок. Є п’ять розмірів від −2 до +2. Після втрати життя знову буде 0.','Grows all balls one step. Five sizes range from −2 to +2. Losing a life resets the size to 0.')],
    [icon('slow'),label('Холод','Frost'),label('Уповільнює всі кулі на 14 с і скасовує прискорення.','Slows all balls for 14s and cancels the speed boost.')],
    [icon('fire'),label('Вогняна куля','Fireball'),label('Злови полум’я. Протягом 8 с кулі проходять крізь розбиті блоки без відскоку.','Catch the flame. For 8s balls pass through shattered blocks without bouncing.')]
  ]},
  {label:label('Загрози','Risks'),rows:[
    [icon('shrink'),label('Зменшення','Shrink'),label('Червоні стрілки зменшують корабель на один розмір. Щоб повернутися з −2 до 0, злови дві зелені капсули.','Inward arrows reduce your ship by one size. Catch two green capsules to go from −2 back to 0.')],
    [icon('fast'),label('Розгін','Overdrive'),label('Кулі летять швидше 10 с. Сніжинка скасовує розгін.','Balls speed up for 10s. A snowflake cancels the boost.')],
    [icon('tiny'),label('Зменшення куль','Shrink balls'),label('Зменшує всі кулі на один крок до −2. Зелена капсула з плюсом повертає один крок.','Shrinks all balls one step down to −2. A green plus capsule reverses one step.')]
  ]},
  {label:label('Блоки','Blocks'),example:[
    guideDiagram([4,3,2,1].map((hp,i)=>stamp(pieces.icon(crystal[hp],45),20+i*40,38,36)).join('')),
    label('Після удару колір показує, скільки влучань залишилося.','After each hit, the color shows how many hits remain.')],rows:[
    [tile(crystal[1]),label('Синій · 1 удар','Blue · 1 hit'),label('Розбивається з першого влучання.','Breaks on contact.')],
    [tile(crystal[2]),label('Червоний · 2 удари','Red · 2 hits'),label('Після удару стає синім.','Turns blue after one hit.')],
    [tile(crystal[3]),label('Зелений · 3 удари','Green · 3 hits'),label('Після удару стає червоним.','Turns red after one hit.')],
    [tile(crystal[4]),label('Золотий · 4 удари','Gold · 4 hits'),label('Після удару стає зеленим.','Turns green after one hit.')],
    [tile(bombColor),label('Помаранчевий · вибух','Orange · blast'),label('Вибух пошкоджує сусідні кристали й підриває інші помаранчеві.','The blast damages nearby crystals and sets off other orange ones.')],
    [tile(prismColor),label('Фіолетовий · здібності','Purple · powers'),label('Лише лазер або вогняна куля руйнує цей блок. Якщо немає зброї, влуч звичайною кулею й злови капсулу лазерів.','Only lasers and fireballs break this block. If unarmed, hit it with a regular ball and catch the laser capsule.')],
    [wall,label('Срібний · незламний','Silver · indestructible'),label('Відбиває кулі та зупиняє лазери. Не входить до цілі рівня.','Reflects balls and stops lasers. It does not count toward the goal.')]
  ]}
];
