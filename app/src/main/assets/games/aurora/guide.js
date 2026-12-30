import {guideDiagram} from '../../shared/control-guide.js';
import {actionIcons} from '../../shared/game-icons.js';
import {stamp} from '../../shared/scene.js';
import {label} from './catalog.js';
import {sprite} from './art.js';

export const hammer=label('Молоток','Hammer');
export const icon=(kind,id='guide'+kind)=>
  `<svg width="36" height="36" viewBox="0 0 100 100" aria-hidden="true">${sprite(kind,'aurora'+id)}</svg>`;
const gem=(kind,x,y)=>stamp(sprite(kind,'auroraSwap'+x+'y'+y),x,y,30);
const diagram=guideDiagram(`
  <rect x="1" y="2" width="158" height="72" rx="14" fill="#193259"/>
  ${gem(0,21,20)}${gem(1,53,20)}${gem(0,85,20)}
  ${gem(2,21,56)}${gem(0,53,56)}${gem(3,85,56)}
  <path d="M53 49V28m-8 8 8-8 8 8M103 37h15m-6-6 6 6-6 6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  ${gem(0,139,33)}
  <text x="139" y="63" fill="#ffd979" text-anchor="middle" font-size="16" font-weight="bold">×3</text>`);

export const controls=[
  {label:'Ходи',example:[diagram,label('Зсунь серце вгору, щоб зібрати три в ряд.',
    'Swipe the heart up to match three in a row.')],rows:[
    [actionIcons.swap,label('Обмін','Swap'),
      label('Проведи вбік або торкнися двох сусідніх фішок по черзі. Без збігу хід не витратиться.',
        'Swipe or tap two neighbors in turn. If they do not match, you keep the move.')],
    [icon(2),label('Цілі','Goals'),
      label('Збери вказані фішки, поки є ходи. Нові збіги після падіння зараховуються безкоштовно.',
        'Collect the pieces shown before you run out of moves. Falling pieces can make extra matches for free.')],
    [actionIcons.hint,'Підказка',
      label('Лампочка покаже хід. Для трьох зірок вкладися в ліміт біля зірки. Кожна підказка додає один до цього рахунку.',
        'The bulb shows a move. For three stars, stay within the limit by the star. Each hint adds one to that tally.')]
  ]},
  {label:label('Бонуси','Boosts'),rows:[
    [icon(5),label('Ракета','Rocket'),
      label('Чотири в ряд створюють ракету. Торкнися її, щоб прибрати рядок або стовпчик.',
        'Match four in a line to make a rocket. Tap it to clear a row or column.')],
    [icon(7),label('Бомба','Bomb'),
      label('Збери фішки літерою T або L. Бомба прибирає квадрат 3 × 3.',
        'Match a T or L shape. The bomb clears a 3 × 3 square.')],
    [icon(8),label('Призма','Prism'),
      label('П’ять у ряд дають призму. Обміняй її з фішкою, щоб зібрати весь її колір.',
        'Five in a row make a prism. Swap it with a gem to clear that color.')],
    [actionIcons.swap,label('Подвійна сила','Double power'),
      label('Зсунь два сусідні бонуси разом для потужнішої дії.',
        'Swipe two adjacent boosts together for a stronger effect.')]
  ]},
  {label:label('На полі','Board'),rows:[
    [icon(9),label('Ящик','Crate'),
      label('Склади ряд поруч із ящиком або підірви його бонусом.',
        'Match next to a crate or hit it with a boost.')],
    [icon(11),label('Крига','Ice'),
      label('Прибери фішку на крижаній клітинці, щоб розбити кригу.',
        'Clear the piece on an icy tile to break the ice.')],
    [icon(10),label('Ліхтар','Lantern'),
      label('Збирай фішки під ліхтарем. Він має опуститися до нижнього краю поля.',
        'Clear pieces under a lantern to bring it down to the bottom edge.')],
    [icon(12),hammer,
      label('Раз за рівень прибери одну фішку чи ящик без витрати ходу. Повторний дотик до кнопки скасовує вибір.',
        'Once per level, remove a piece or crate for free. Tap the button again to cancel.')],
    [icon(10,'guideTown'),label('Долина','Valley'),
      label('За першу перемогу на кожному рівні кампанії отримаєш вогник. У долині обери споруду, щоб звести або поліпшити її.',
        'Earn a light the first time you beat each campaign level. In the valley, choose a building to construct or upgrade.')]
  ]}
];
