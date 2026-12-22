import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {progressTask} from '../../shared/game-markup.js';
import {stamp} from '../../shared/scene.js';
import {starpaws,label} from './catalog.js';
import {vector} from './art.js';

const pulse=menuIcon('M12 16a4 4 0 1 0 0-8 4 4 0 1 0 0 8ZM6 5Q0 12 6 19M18 5Q24 12 18 19M9 2Q-3 12 9 22M15 2Q27 12 15 22');
const badge=key=>`<svg width="34" height="34" viewBox="0 0 100 100" aria-hidden="true">
  <g transform="translate(0 ${['crystal','shield','drone'].includes(key) ? 0 : 36})">${vector(key)}</g>
</svg>`;

const platforms=[
  ['move',label('Ковзні','Gliders'),label('Блакитні острови рухаються вбік. Цілься туди, де острів буде під час приземлення.','Blue islands slide sideways. Aim for where the island will be when you land.')],
  ['lift',label('Ліфти','Lifts'),label('Бузкові острови плавають угору й униз.','Violet islands float up and down.')],
  ['crack',label('Крихкі','Fragile'),label('Кораловий острів витримає один стрибок і розколеться.','Coral islands break after one bounce.')],
  ['spring',label('Пружини','Springs'),label('Золотий острів підкине тебе вдвічі вище.','Gold islands launch you twice as high.')]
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
  newFree:label('Новий маршрут','New route'),
  surface:`<div id="starpaws-area" class="play-area"><canvas id="starpaws-board" aria-label="${starpaws.title}"></canvas></div>`,
  actions:`<button type="button" id="paws-left" aria-label="${label('Ліворуч','Left')}">${menuIcon('M20 12H4m7-7-7 7 7 7')}</button>
    <button type="button" id="paws-pulse" aria-label="${pulseName}">${pulse}</button>
    <button type="button" id="paws-right" aria-label="${label('Праворуч','Right')}">${menuIcon('M4 12h16m-7-7 7 7-7 7')}</button>`,
  tasks:progressTask('height',altitude,'M3 20h18M12 16V3M5 10l7-7 7 7'),
  showResult:true,
  sizeLabel:label('Цільова висота','Target height'),
  resumeLabel:'Продовжити збережену гру',
  freeFields:`<fieldset id="paws-elements">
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
    {label:label('Острови','Islands'),rows:platforms.map(row)},
    {label:label('Політ','Flight'),rows:[
      ...power.map(row),
      [pulse,pulseName,label('Кнопка між стрілками або пробіл збиває дронів поруч. Дочекайся перезарядки.','Use the middle button or Space to clear nearby drones. Wait for it to recharge.')]
    ]}
  ]
};
