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
const zoom=menuIcon('M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16 16l6 6M6 10h8m-4-4v8');
const diagram=guideDiagram(`
  <circle cx="31" cy="38" r="25" fill="#d91f42" stroke="#822238" stroke-width="3"/>
  <path d="M25 32l7-6v24" fill="none" stroke="white" stroke-linejoin="round" stroke-width="6" stroke-linecap="round"/>
  <rect x="105" y="14" width="48" height="48" rx="9" fill="white" stroke="#9b0b33" stroke-width="4" stroke-dasharray="8 5"/>
  <path d="M122 32l7-6v24" fill="none" stroke="#9b0b33" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M65 38h28m-10-10 10 10-10 10" fill="none" stroke="#244667" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);

const controls=[
  {label:'Ходи',example:[diagram,label('Постав круглий камінець у квадрат з таким самим номером.',
    'Put a round gem in a square with the same number.')],rows:[
    [actionIcons.tap,label('Вибір','Select'),
      label('Торкнися камінця з цифрою. Сусідні камінці одного кольору піднімуться разом. Ще один дотик скасовує вибір.',
        'Tap a numbered gem to lift its group. Tap it again to cancel.')],
    [tray,label('Лоток','Tray'),
      label('Квадратів ще немає? Торкнися «+» у лотку, щоб відкласти групу. Під нею відкриються гнізда.',
        'No squares yet? Tap + in the tray to set a group aside and uncover the sockets underneath.')],
    [menuIcon(gem),label('Збіг номерів','Matching numbers'),
      label('Вибери камінці на полі чи в лотку й торкнися відповідного квадрата. Можна й перетягнути групу. Склади малюнок, щоб зникли всі цифри.',
        'Pick gems on the board or tray and tap a matching square, or drag them there. Clear all the numbers to finish the picture.')]
  ]},
  {label:'Огляд',rows:[
    [eye,preview,label('Око показує готовий малюнок. Торкнися поля, щоб повернутися до гри.',
      'The eye shows the finished picture. Tap the board to return.')],
    [zoom,'Масштаб',label('Натисни лупу або розведи два пальці. Щоб побачити все поле, натисни кнопку з рамкою.',
      'Tap the magnifier or spread two fingers. Tap the frame button to fit the picture.')],
    [menuIcon('M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4'),'Переміщення',
      label('Посунь збільшений малюнок двома пальцями або потягни за закріплений камінець.',
        'Pan a zoomed picture with two fingers or drag a locked gem.')]
  ]},
  {label:'Поради',rows:[
    [actionIcons.hint,'Підказка',label('Лампочка вибирає групу. Стрілка вказує, куди її покласти. На першому рівні стрілка веде тебе безкоштовно.',
      'The bulb picks a group and the arrow shows where to put it. The first level includes free guidance.')],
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
    ...mosaic,model:{...model,progress:model.placements},view,controls,
    actions:`<button id="mosaic-zoom" type="button" aria-label="${label('Збільшити','Zoom in')}">${zoom}</button>
      <button id="mosaic-fit" hidden type="button" aria-label="Відцентрувати">${actionIcons.recenter}</button>
      <button id="mosaic-preview" type="button" aria-pressed="false" aria-label="${preview}">${eye}</button>
      <button id="mosaic-undo" type="button" aria-label="${undo}">${actionIcons.undo}</button>`,
    sizeLabel:label('Складність','Difficulty'), freeFields:picker,
    readFreeOptions:()=>({pattern:Number(context.root.querySelector('[name=picture]:checked').value)}),
    goal:label('Поставлено','Placed'),icon:gem,
    rating:label('Ходи','Moves'),
    win:label('Мозаїку зібрано!','Mosaic complete!')
  });
  context.root.querySelectorAll('#mosaic-picker canvas').forEach((canvas,i)=>thumbnail(canvas,patterns[i]));
  return session;
}
