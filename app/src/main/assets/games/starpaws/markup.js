import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {progressTask} from '../../shared/game-markup.js';
import {stamp} from '../../shared/scene.js';
import {starpaws,label} from './catalog.js';
import {vector,landmark,platforms as terrain} from './art.js';
import {sectors} from './sectors.js';

const pulse=menuIcon('M2 7Q12 0 22 7M5 11Q12 6 19 11M8 15L12 12L16 15M12 12V21');
const badge=key=>`<svg width="34" height="34" viewBox="0 0 100 100" aria-hidden="true">
  <g transform="${{wall:'translate(34 0) scale(.32 1)',spring:'translate(10 19) scale(.8 .65)',trampoline:'translate(0 28) scale(1 .46)'}[key] ?? (['plain','move','lift','crack'].includes(key) ? 'translate(0 36)' : '')}">${vector(key)}</g>
</svg>`;

export const scenes=sectors.map((sector,i)=>{
  const {id,light,night,dawn,name,en}=sector;
  label(name,en);
  return {
    x:[214,288,294,218,127,90,126,210,283,273],
    paint(scene,t){
      scene.style.backgroundImage=`radial-gradient(circle at 74% 42%,${dawn},transparent 49%),linear-gradient(${night},${dawn}99,${night})`;
      const sky=Array.from({length:55},(_,j)=>stamp(vector('spark'),j*139%400,j*213%800,3+j%9)).join('');
      scene.innerHTML=`<svg viewBox="0 0 400 800">
        <g opacity=".54">${sky}</g>
        <circle cx="295" cy="356" r="91" fill="${light}" opacity=".16"/>
        ${stamp(vector(landmark(sector)),295,356,180,-18)}
        <g transform="translate(48 678) scale(1.13)">${vector(terrain(id).plain)}</g>
        ${stamp(vector(i===0 ? 'cat' : i===9 ? 'crown' : i%2 ? 'crystal' : 'shield'),104,642,69,12)}
        <text x="93" y="738" fill="white" text-anchor="middle" font-size="17" font-weight="bold">${t(name)}</text>
        <text x="93" y="764" fill="${light}" text-anchor="middle" font-size="18" font-weight="bold">${i*10+1}–${i*10+10}</text>
      </svg>`;
    }
  };
});

const platforms=[
  ['move',label('Ковзні','Gliders'),label('Блакитні острови рухаються вбік. Цілься туди, де острів буде під час приземлення.','Blue islands slide sideways. Aim for where the island will be when you land.')],
  ['lift',label('Ліфти','Lifts'),label('Бузкові острови плавають угору й униз.','Violet islands float up and down.')],
  ['crack',label('Крихкі','Fragile'),label('Кораловий острів витримає один стрибок і розколеться.','Coral islands break after one bounce.')],
  ['spring',label('Пружини','Springs'),label('Приземлися на пружину, щоб злетіти вдвічі вище. З краю острова стрибок звичайний.','Land on the spring to jump twice as high. The edges give a regular bounce.')],
  ['trampoline',label('Батути','Trampolines'),label('Стрибни на рожевий батут, щоб зробити сальто й злетіти втричі вище.','Land on the pink trampoline to flip and jump three times as high.')],
  ['wall',label('Стінки','Walls'),label('З рівня 31 торкайся смугастої стінки збоку. Вона відкине тебе вгору й у протилежний бік.','From level 31, touch the side of a striped wall to rebound up and away.')]
];
const power=[
  ['crystal',label('Кристали','Crystals'),label('Збери три кристали для польоту. У польоті можна збивати дронів.','Collect three crystals to fly. Knock drones away as you soar.')],
  ['shield',label('Щити','Shields'),label('Блакитна сфера захищає від одного зіткнення з дроном.','A blue bubble protects against one drone hit.')],
  ['drone',label('Дрони','Drones'),label('Стрибай на дрон згори або збий його імпульсом. Дотик збоку без щита завершує гру.','Bounce on a drone from above or hit it with a pulse. A side hit ends the run without a shield.')]
];
const row=([key,name,text])=>[badge(key),name,text];
const pulseName=label('Імпульс','Pulse');
export const altitude=label('Висота, м','Height, m');
export const currentAltitude=label('Висота {height} м','Height {height} m');
export const markup={
  title:starpaws.title,
  campaignTitle:label('Зоряна мандрівка','Star Voyage'),mapClass:'paws-map',
  levelDetail:'<small id="paws-zone"></small>',
  newFree:label('Новий маршрут','New route'),
  surface:`<div id="starpaws-area" class="play-area"><canvas id="starpaws-board" aria-label="${starpaws.title}"></canvas></div>`,
  actions:`<button type="button" id="paws-left" aria-label="${label('Ліворуч','Left')}">${menuIcon('M20 12H4m7-7-7 7 7 7')}</button>
    <button type="button" id="paws-pulse" aria-label="${pulseName}">${pulse}</button>
    <button type="button" id="paws-right" aria-label="${label('Праворуч','Right')}">${menuIcon('M4 12h16m-7-7 7 7-7 7')}</button>`,
  tasks:progressTask('height',altitude,'M3 20h18M12 16V3M5 10l7-7 7 7'),
  showResult:true,
  sizeLabel:label('Цільова висота','Target height'),
  resumeLabel:'Продовжити збережену гру',
  freeFields:`<label class="field-row" for="paws-sector"><span>${label('Сектор','Sector')}</span>
    <select id="paws-sector">
      <option value="-1">${label('Випадковий','Random')}</option>
      ${sectors.map(({name},i)=>`<option value="${i}">${name}</option>`).join('')}
    </select></label>
  <fieldset id="paws-elements">
    <legend>${label('Елементи рівня','Level elements')}</legend>
    <div>${[...platforms,...power].map(([key,name])=>
      `<label><input type="checkbox" value="${key}">${badge(key)}<span>${name}</span></label>`).join('')}</div>
    <small>${label('Звичайні острови є завжди.','Regular islands are always included.')}</small>
  </fieldset>`,
  controls:[
    {label:label('Стрибки','Jumping'),example:[guideDiagram(`
      <rect width="160" height="76" rx="12" fill="#393274"/>
      <g transform="translate(6 61) scale(.49)">${vector('plain')}</g>
      <g transform="translate(104 42) scale(.49)">${vector('plain')}</g>
      <path d="M30 57Q57 -12 126 37m-4-10 5 11-12 1" stroke="#ffe08c" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 5" fill="none"/>
      ${stamp(vector('cat'),69,21,37,10)}`),
      label('Кіт стрибає сам. Утримуй ліву або праву половину поля.','The cat bounces automatically. Hold the left or right half of the field.')],
      rows:[
        [actionIcons.tap,label('Як керувати','Steering'),label('Відпусти палець, щоб загальмувати. Також працюють кнопки зі стрілками й клавіші ← →.','Release to brake. You can also use the arrow buttons or the ← → keys.')],
        [actionIcons.swap,label('Краї з’єднані','Wrap around'),label('Вийди за край і з’явишся з іншого боку. Не падай нижче екрана.','Cross an edge to appear on the other side. Stay above the bottom of the screen.')],
        [actionIcons.hint,'Підказка',label('Лампочка сповільнює час і підсвічує острів для приземлення.','The bulb slows time and highlights a landing spot.')],
        [actionIcons.stars,'Три зірки',label('Досягни цілі без підказок. Одна підказка дає дві зірки, більше — одну.','Reach the target without hints. One hint earns two stars, more earn one.')]
      ]},
    {label:label('Острови','Islands'),rows:[
      [badge('plain'),label('Три розміри','Three sizes'),label('Спочатку острови широкі. З рівня 6 з’являються середні, з рівня 16 — вузькі.','Start on wide islands. Medium islands appear at level 6 and narrow ones at level 16.')],
      ...platforms.map(row)
    ]},
    {label:label('Політ','Flight'),example:[guideDiagram(`
      <rect width="160" height="76" rx="12" fill="#393274"/>
      <path d="M79 49L48 9Q81 -2 112 9L81 49Z" stroke="#72f6fe" stroke-width="2" fill="#61eeff55"/>
      <path d="M57 20Q80 10 103 20M65 31Q80 24 95 31" stroke="#fff497" stroke-width="3" fill="none"/>
      ${stamp(vector('aim'),80,57,36)}${stamp(vector('drone'),94,14,25)}${stamp(vector('spark'),81,18,22)}${stamp(vector('drone'),26,46,25)}`),
      label('Вистріли вгору. Хвиля збиває лише дронів у межах конуса.','Fire upwards. Only drones inside the cone are hit.')],
      rows:[
      [pulse,pulseName,label('Натисни кнопку між стрілками або пробіл. Імпульс відновиться за 2,4 с.','Press the middle button or Space. The pulse recharges in 2.4 seconds.')],
      ...power.map(row)
    ]}
  ]
};
