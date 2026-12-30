import {canvasSession} from '../../shared/canvas-session.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {mosaic,label} from './catalog.js';
import * as model from './model.js';
import {patterns} from './patterns.js';
import {thumbnail} from './art.js';
import {view} from './view.js';

const gem='M3 9l5-6h8l5 6-9 12Zm0 0h18M8 3l4 18 4-18';
const eye=menuIcon('M2 12Q12-3 22 12Q12 27 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z');
const preview=label('Зразок','Preview');
const undo=label('Скасувати хід','Undo move');
const zoom=menuIcon('M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16 16l6 6M6 10h8m-4-4v8');
const diagram=guideDiagram(`
  <path d="M32 62C-26 21 21 5 32 23C43 5 90 21 32 62Z" fill="#ffe4e6" stroke="#272441" stroke-width="3"/>
  <circle cx="32" cy="35" r="13" fill="#fff" stroke="#302354" stroke-width="2"/>
  <path d="M28 32l5-5v16M68 37h24m-9-9 9 9-9 9" fill="none" stroke="#302354" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M128 62C70 21 117 5 128 23C139 5 186 21 128 62Z" fill="#ff405d" stroke="#272441" stroke-width="3"/>
  <path d="M109 30Q111 24 118 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`);

const controls=[
  {label:label('Малювання','Coloring'),example:[diagram,label('Торкнися цифри на малюнку. Колір з’явиться сам.',
    'Tap a number in the picture. The color fills in automatically.')],rows:[
    [actionIcons.tap,label('Один дотик','One tap'),
      label('Торкайся ділянок із цифрами в будь-якому порядку. Коли всі цифри зникнуть, малюнок готовий.',
        'Tap numbered areas in any order. Finish the picture by clearing all the numbers.')],
    [menuIcon(gem),label('Палітра','Palette'),
      label('Торкнися самоцвіта, щоб підсвітити його цифри. Галочка означає, що цей колір готовий.',
        'Tap a gem to highlight its numbers. A check mark means the color is complete.')],
    [actionIcons.notes,label('Одним рухом','One stroke'),
      label('Проведи пальцем від однієї цифри до такої самої. Ділянки з іншими цифрами не зафарбуються.',
        'Swipe from one number to another of the same kind. Other numbers stay untouched.')]
  ]},
  {label:label('Огляд','View'),rows:[
    [eye,preview,label('Око показує готовий малюнок. Торкнися його, щоб повернутися до гри.',
      'The eye shows the finished picture. Tap the picture to return.')],
    [zoom,'Масштаб',label('Натисни лупу або розведи два пальці. Посунь збільшений малюнок двома пальцями.',
      'Tap the magnifier or spread two fingers. Pan with two fingers.')],
    [actionIcons.recenter,'Відцентрувати',label('Натисни рамку, щоб знову бачити весь малюнок.',
      'Tap the frame to see the entire picture again.')]
  ]},
  {label:'Поради',rows:[
    [actionIcons.stars,'Три зірки',label('Зафарбуй усі однакові цифри поспіль. Якщо повернешся до пропущеної цифри пізніше, втратиш зірку.',
      'Finish one number before starting another. Coming back to an unfinished number costs a star.')],
    [actionIcons.hint,'Підказка',label('Лампочка покаже наступну цифру. Це не впливає на зірки.',
      'The bulb points to the next number without costing a star.')],
    [actionIcons.undo,undo,label('Скасуй останній дотик, щоб виправити помилку й повернути зірку.',
      'Undo the last stroke to correct a mistake and recover a star.')]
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
    ...mosaic,model,view,controls,reviewWin:true,
    actions:`<button id="mosaic-zoom" type="button" aria-label="${label('Збільшити','Zoom in')}">${zoom}</button>
      <button id="mosaic-fit" hidden type="button" aria-label="Відцентрувати">${actionIcons.recenter}</button>
      <button id="mosaic-preview" type="button" aria-pressed="false" aria-label="${preview}">${eye}</button>
      <button id="mosaic-undo" type="button" aria-label="${undo}">${actionIcons.undo}</button>`,
    sizeLabel:label('Складність','Difficulty'), freeFields:picker,
    readFreeOptions:()=>({pattern:Number(context.root.querySelector('[name=picture]:checked').value)}),
    goal:label('Зафарбовано','Colored'),icon:gem,
    rating:label('Зірки','Stars'),
    win:label('Малюнок готовий!','Picture complete!')
  });
  context.root.querySelectorAll('#mosaic-picker canvas').forEach((canvas,i)=>thumbnail(canvas,patterns[i]));
  return session;
}
