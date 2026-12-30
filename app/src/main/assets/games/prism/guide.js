import {guideDiagram} from '../../shared/control-guide.js';
import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {coin,label,place,saw,ship} from './catalog.js';

const icon=art=>`<svg width="34" height="34" viewBox="-50 -50 100 100">${art}</svg>`;
const keyboard=menuIcon('M2 5h20v14H2ZM5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M7 16h10');
const boost=icon('<path d="M-40-32-11 0-40 32M4-32 33 0 4 32" fill="none" stroke="#106878" stroke-width="22"/><path d="M-40-32-11 0-40 32M4-32 33 0 4 32" fill="none" stroke="#37f9d3" stroke-width="12"/>');
const beacon=icon('<path d="M0 43V-43" stroke="#0092ad" stroke-width="9"/><path d="M0-38 24-14 0 10-24-14Z" fill="#6dfaff" stroke="#05638c" stroke-width="6"/>');
const trophy=menuIcon('M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3q0 6 4 6m10-6h4q0 6-4 6m-5 4v5m-4 1h8');
const finish=menuIcon('M4 22V3h16v12H4m0-6h16M9 3v12m6-12v12');

const flight=guideDiagram(`
  <rect width="160" height="76" rx="9" fill="#221c54"/>
  <path d="M11 57 50 18 90 58 128 20" fill="none" stroke="#3df1ce" stroke-width="6"/>
  <path d="M11 57 50 18 90 58 128 20" fill="none" stroke="#efffff" stroke-width="2"/>
  <path d="M22 32h14v14M60 42h14V28" fill="none" stroke="#ffdb6e" stroke-width="4"/>
  ${place(ship,128,20,38,-45)}
`);

export const controls=[
  {label:label('Політ','Flight'),example:[
    flight,label('Тримай — угору. Відпусти — униз.','Hold to climb. Release to dive.')
  ],rows:[
    [actionIcons.tap,label('На телефоні','Touch'),label(
      'Торкнися поля в будь-якому місці й утримуй палець, щоб злетіти. Відпускай і торкайся знову, щоб летіти зигзагом.',
      'Touch and hold anywhere on the field to take off. Lift your finger and press again to zigzag.')],
    [keyboard,label('На клавіатурі','Keyboard'),label(
      'Утримуй пробіл, щоб злетіти й набирати висоту. Відпусти, щоб летіти вниз.',
      'Hold Space to launch and climb. Release to dive.')],
    [finish,label('Фініш','Finish'),label(
      'Перетни картату лінію в кінці траси.',
      'Cross the checkered line at the end of the course.')],
    [actionIcons.hint,'Підказка',label(
      'Лампочка показує безпечний шлях і ненадовго сповільнює політ.',
      'Tap the bulb to see a safe path and briefly slow down.')]
  ]},
  {label:'Траса',rows:[
    [icon(saw),label('Перешкоди','Hazards'),label(
      'Оминай обертові пилки й тримайся подалі від обох стін.',
      'Dodge spinning saws and keep clear of both walls.')],
    [boost,label('Прискорення','Speed boost'),label(
      'Пролети крізь бірюзові стрілки, щоб ненадовго прискоритися.',
      'Fly through the turquoise arrows for a burst of speed.')],
    [beacon,label('Маяк','Beacon'),label(
      'Після зіткнення натисни ще раз, щоб злетіти з останнього маяка або зі старту. Зберігаються лише монети до маяка.',
      'After a crash, press again to launch from the last beacon or the start. You keep only the coins collected before the beacon.')],
    [trophy,'Рекордна гра',label(
      'Пройди якомога більше трас поспіль. Перше зіткнення завершує серію.',
      'Clear as many courses in a row as you can. The first crash ends your streak.')]
  ]},
  {label:label('Зірки','Stars'),rows:[
    [icon(coin),label('Монети','Coins'),label(
      'Лети крізь золоті монети. Збери щонайменше половину на трасі, щоб отримати додаткову зірку.',
      'Fly through gold coins. Collect at least half the coins on the course for an extra star.')],
    [actionIcons.stars,'Три зірки',label(
      'Збери потрібну кількість монет і фінішуй без підказок. Зіткнення не забирають зірок.',
      'Meet the coin target and finish without hints. Crashes cost no stars.')]
  ]}
];
