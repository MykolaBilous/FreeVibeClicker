import {canvasSession} from '../../shared/canvas-session.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {mosaic,label} from './catalog.js';
import * as model from './model.js';
import {patterns} from './patterns.js';
import {thumbnail} from './art.js';
import {view} from './view.js';

const gem='M3 9l5-6h8l5 6-9 12Zm0 0h18M8 3l4 18 4-18';
const tray=menuIcon('M3 6h18v13H3zM7 10h2m6 0h2M7 15h2m6 0h2');
const eye=menuIcon('M2 12Q12-3 22 12Q12 27 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z');
const preview=label('Зразок','Preview');
const undo=label('Скасувати хід','Undo move');
const diagram=guideDiagram(`
  <rect x="4" y="19" width="59" height="38" rx="10" fill="#5ac7e9"/>
  <rect x="98" y="18" width="59" height="40" rx="10" fill="#eee7ff" stroke="#9b8bcc" stroke-width="2"/>
  ${[0,25].map(x=>`<g transform="translate(${x} 0)">
    <path d="M16 25h10l7 7v12l-7 7H16l-7-7V32Z" fill="#ec2050" stroke="white" stroke-width="3"/>
    <path d="M11 33l6-6h9l-4 4-6 2-5 7Z" fill="#ffb6bd"/>
    <path d="M15 47h10l6-8v4l-6 6h-8Z" fill="#ab1042"/>
    <rect x="104" y="26" width="22" height="24" rx="7" fill="#d4ccef" stroke="#a39aca" stroke-width="2"/>
  </g>`).join('')}
  <path d="M70 38h20m-9-9 9 9-9 9" fill="none" stroke="#62389c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);

const controls=[
  {label:'Ходи',example:[diagram,label('Торкнися групи з білим краєм, а потім лотка.',
    'Tap a white-rimmed group, then tap the tray.')],rows:[
    [actionIcons.tap,label('Вибір','Select'),
      label('Сусідні самоцвіти одного кольору піднімуться разом. Торкнися ще раз, щоб зняти вибір.',
        'Nearby gems of the same color lift together. Tap again to deselect.')],
    [tray,label('Лоток','Tray'),
      label('Відклади групу, щоб звільнити гнізда. З лотка можна взяти одразу всі камінці одного кольору.',
        'Park a group to uncover sockets. Pick up all gems of one color from the tray at once.')],
    [menuIcon(gem),label('Збіг кольорів','Match colors'),
      label('Торкнися гнізда такого ж кольору зі знаком «+» або перетягни туди групу. Закріпиться стільки камінців, скільки вміститься.',
        'Tap a matching + socket or drag the group there. As many gems as fit will lock in place.')]
  ]},
  {label:'Огляд',rows:[
    [eye,preview,label('Око показує готовий малюнок. Торкнися поля, щоб повернутися до гри.',
      'The eye shows the finished picture. Tap the board to return.')],
    [actionIcons.recenter,'Масштаб',label('Розведи два пальці або прокрути коліщатко. Щоб побачити все поле, натисни кнопку з рамкою.',
      'Spread two fingers or scroll the wheel. Tap the frame button to fit the picture.')],
    [menuIcon('M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4'),'Переміщення',
      label('Посунь збільшений малюнок двома пальцями або потягни за закріплений камінець.',
        'Pan a zoomed picture with two fingers or drag a locked gem.')]
  ]},
  {label:'Поради',rows:[
    [actionIcons.hint,'Підказка',label('Лампочка вибирає групу. Торкнися місця під золотою стрілкою.',
      'The bulb selects a group. Tap the spot under the gold arrow.')],
    [actionIcons.undo,undo,label('Поверни останню групу на місце. Можна скасувати кілька ходів поспіль.',
      'Put the last group back. You can undo several moves in a row.')],
    [actionIcons.stars,'Три зірки',label('Вкладися в число біля зірки. Підказка додає один хід до рахунку, навіть після скасування.',
      'Stay within the number by the star. Each hint adds one move to the score, even after undo.')]
  ]}
];

const picker=`<fieldset id="mosaic-picker">
  <legend>${label('Малюнок','Picture')}</legend>
  <div><label><input type="radio" name="picture" value="-1" checked>
    <span>${actionIcons.swap}${label('Навмання','Random')}</span></label>
  ${patterns.map(({uk,en},i)=>`<label><input type="radio" name="picture" value="${i}">
    <span><canvas width="120" height="120" aria-hidden="true"></canvas>${label(uk,en)}</span></label>`).join('')}
  </div>
</fieldset>`;

export function createSession(context){
  const session=canvasSession(context,{
    ...mosaic,model,view,controls,
    actions:`<button id="mosaic-fit" hidden type="button" aria-label="Відцентрувати">${actionIcons.recenter}</button>
      <button id="mosaic-preview" type="button" aria-pressed="false" aria-label="${preview}">${eye}</button>
      <button id="mosaic-undo" type="button" aria-label="${undo}">${actionIcons.undo}</button>`,
    sizeLabel:label('Складність','Difficulty'), freeFields:picker,
    readFreeOptions:()=>({pattern:Number(context.root.querySelector('[name=picture]:checked').value)}),
    goal:label('На місці','In place'),icon:gem,
    rating:label('Ходи й підказки','Moves + hints'),
    win:label('Мозаїку зібрано!','Mosaic complete!')
  });
  context.root.querySelectorAll('#mosaic-picker canvas').forEach((canvas,i)=>thumbnail(canvas,patterns[i]));
  return session;
}
