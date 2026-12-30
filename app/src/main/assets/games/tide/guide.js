import {guideDiagram} from '../../shared/control-guide.js';
import {label} from './catalog.js';

const route=guideDiagram(`
  <rect width="160" height="76" rx="15" fill="#6de2e7"/>
  <path d="M7 17h16m-6 5h14m75 37h19m-6 5h20M65 9h15" stroke="#dffff8" stroke-width="3" stroke-linecap="round"/>
  <g stroke="#fff5ce" stroke-width="4">
    <path fill="#1677df" d="M6 50L21 29L42 28L57 46L46 65L17 68Z"/>
    <path fill="#e95947" d="M102 29L119 9L145 10L154 31L138 46L110 43Z"/>
  </g>
  <g font-size="20" font-weight="900" font-family="sans-serif" text-anchor="middle" fill="#fff">
    <text x="31" y="55">20</text><text x="129" y="35">8</text>
  </g>
  <path d="M51 42L98 26" stroke="#123461" stroke-width="5" stroke-dasharray="6 4"/>
  <path d="M87 20L107 23L94 38Z" fill="#123461"/>
  <path d="M67 57L60 37Q59 30 66 33L74 48Q78 42 82 46Q85 42 90 46Q97 43 98 53L97 67L76 73L56 62Q52 56 59 55Z"
    fill="#ffe2b5" stroke="#123461" stroke-width="3" stroke-linejoin="round"/>
`);

const icon=content=>`<svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="#14365d" stroke-linejoin="round" stroke-linecap="round" stroke-width="2">${content}</svg>`;
const duel=guideDiagram(`
  <rect width="160" height="76" rx="15" fill="#1b9db0"/>
  <path d="M8 17h21m-10 6h19m79 39h14m-4 -6h22M56 65h17" stroke="#9df5f2" stroke-width="3" stroke-linecap="round"/>
  <g stroke="#fff8e3" stroke-width="2.5">
    <path d="M11 39L47 24 41 39 47 54Z" fill="#1554be" transform="rotate(180 29 39)"/>
    <path d="M149 39L113 24 119 39 113 54Z" fill="#cc2839" transform="rotate(180 131 39)"/>
    <path d="M81 10L88 27 103 18 97 35 113 42 94 46 98 61 82 52 71 65 70 49 51 52 64 39 53 26 72 29Z" fill="#ffb428"/>
  </g>
  <path d="M70 38L79 34 82 23 86 35 97 41 85 42 81 52 78 43Z" fill="#fff8d0"/>
  <g font-size="16" font-weight="900" font-family="sans-serif" text-anchor="middle" fill="#fff">
    <text x="31" y="18">18</text><text x="130" y="18">11</text>
  </g>`);
const clash=icon(`
  <path d="M3 2L10 5 29 27 26 30 4 9Z" fill="#6cdaff"/>
  <path d="M33 2L26 5 7 27 10 30 32 9Z" fill="#ff8474"/>
  <path d="M4 22L14 32M32 22L22 32M9 27L4 32M27 27L32 32" stroke="#ba6a20" stroke-width="4"/>`);
const even=icon(`
  <circle cx="18" cy="18" r="15" fill="#f8edc9"/>
  <path d="M10 14H26M10 22H26" stroke-width="4"/>`);
const tap=icon(`
  <circle cx="14" cy="12" r="10" fill="#54d4ff"/>
  <path fill="#ffdbaf" d="M12 32L4 23Q3 18 8 20L11 22V11Q14 6 17 11V18Q19 15 22 17Q25 15 27 18Q32 17 32 23L29 32Z"/>`);
const group=icon(`
  <path d="M8 8L10 28L28 17M27 24L28 17L21 16" stroke="currentColor" stroke-width="3"/>
  <circle cx="8" cy="8" r="6" fill="#369fff"/><circle cx="10" cy="28" r="6" fill="#369fff"/>`);
const half=icon(`
  <rect x="1" y="6" width="34" height="24" rx="7" fill="#0b65b0"/>
  <text x="18" y="23" font-size="14" font-weight="bold" font-family="sans-serif" text-anchor="middle" fill="white" stroke="none">50%</text>`);
const sail=icon(`
  <path d="M16 4V25M4 24H33L26 32H10Z" fill="#f18a37"/>
  <path d="M16 4L16 21H3ZM20 7L31 20H20Z" fill="#fff0b1"/>`);
const flag=icon(`
  <path d="M9 28V5Q17 0 24 5L33 4L29 11L33 18Q27 21 21 17Q15 14 9 18Z" fill="#178ee1"/>
  <path d="M1 30L8 24L20 26L26 31L12 34Z" fill="#ffe19b"/>`);
const light=icon(`
  <path d="M12 15L9 32H27L24 15V9H12Z" fill="#fff6da"/>
  <path d="M11 19L24 16L25 22L10 26ZM8 9L18 2L28 9Z" fill="#f05647"/>
  <path d="M10 15H26M18 10V15M5 32H31"/>`);
const victory=icon(`
  <path d="M9 8H3Q3 20 13 18M27 8H33Q33 20 23 18" fill="#ffb837"/>
  <path d="M8 4H28Q28 19 21 22L20 28H26V32H10V28H16L15 22Q8 19 8 4Z" fill="#ffda52"/>
  <path d="M14 13L17 16L23 10"/>`);

export const controls=[
  {label:label('Флот','Fleet'),example:[route,label('Проведи від синього порту до сусіднього вздовж пунктиру.',
    'Follow a dotted route from a blue port to its neighbor.')],rows:[
    [tap,label('Два дотики','Two taps'),label('Торкнися свого порту, потім сусіда в білому кільці. Синій сусід отримає підкріплення.',
      'Tap your port, then a neighbor with a white ring. A blue neighbor receives reinforcements.')],
    [group,label('Спільна атака','Joint attack'),label('Проведи через кілька синіх портів до цілі. Кораблі вийдуть лише з портів, що мають прямий шлях до неї.',
      'Drag through several blue ports to a target. Only ports linked directly to the target send ships.')],
    [half,label('Розмір флоту','Fleet size'),label('Кнопкою під картою обери, чи відправити з кожного порту всі кораблі, чи лише половину.',
      'Use the button below the map to send all the ships from each port or just half.')]
  ]},
  {label:label('Бій','Battle'),example:[duel,label('18 проти 11. До цілі пливуть 7 синіх кораблів.',
    '18 against 11. Seven blue ships sail on.')],rows:[
    [clash,label('Зустрічна атака','Head-on attack'),label('Ворожі флоти на зустрічних курсах між двома островами зупиняються для бою. Кожен корабель знищує один ворожий.',
      'Opposing fleets sailing between the same two islands stop to fight. Each ship takes out one enemy ship.')],
    [even,label('Рівні сили','Equal forces'),label('Якщо кораблів порівну, обидва флоти тонуть. Порти залишаються у своїх власників.',
      'If the fleets are equal, both sink. Neither port changes hands.')],
    [sail,label('Оборона','Defence'),label('Щоб перехопити напад, надішли кораблі до порту, звідки вийшов ворог.',
      'To intercept an attack, send ships back towards the port it came from.')]
  ]},
  {label:label('Острови','Islands'),rows:[
    [group,label('Морські шляхи','Sea routes'),label('Усі флоти ходять лише між сусідами. Щоб дістатися далі, захопи проміжний порт і відправ флот звідти.',
      'All fleets sail only between neighbors. To go farther, capture a port along the way and sail from there.')],
    [sail,label('Захоплення','Capture'),label('Кожен корабель знищує одного захисника. Коли їх не лишиться, наступний корабель захопить порт.',
      'Each ship takes out one defender. Once all defenders are gone, the next ship takes the port.')],
    [flag,label('Поповнення','Shipbuilding'),label('Зайняті порти будують до 50 кораблів. З підкріпленням їх може бути більше. Нейтральні порти не будують кораблів.',
      'Claimed ports build up to 50 ships. Reinforcements can raise that number. Neutral ports build no ships.')],
    [light,label('Маяк','Lighthouse'),label('З рівня 3 шукай маяки. У таких портах кораблі будують удвічі швидше.',
      'Look for lighthouses from level 3 onward. These ports build ships twice as fast.')],
    [victory,label('Перемога','Victory'),label('Захопи всі ворожі порти й відбий останні атаки. Нейтральні острови можна пропустити.',
      'Take all enemy ports and repel the remaining fleets. Neutral islands are optional.')]
  ]}
];
