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
const tray=menuIcon('M3 6h18v13H3zM7 10h2m6 0h2M7 15h2m6 0h2');
const diagram=guideDiagram(`
  <rect x="101" y="10" width="57" height="55" rx="10" fill="#fff9ee" stroke="#ad90b7" stroke-width="3"/>
  ${[0,25].map(x=>[0,25].map(y=>`<g transform="translate(${x} ${y})">
    <rect x="107" y="16" width="20" height="19" rx="6" fill="#dfd2e7" stroke="#aa94bf" stroke-width="1.5"/>
    <path d="M13 14h11l6 6v10l-6 6H13l-6-6V20Z" fill="#ff2343" stroke="#751241" stroke-width="2"/>
    <path d="M10 22l5-6h7l-6 6Z" fill="#ffafaf"/>
    <path d="M15 33h8l5-5v-5Z" fill="#b00038"/>
  </g>`).join('')).join('')}
  <path d="M65 38h26m-10-10 10 10-10 10" fill="none" stroke="#462764" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);

const controls=[
  {label:label('Ходи','Moves'),example:[diagram,label('Торкнися групи з білим краєм, потім вільного місця в лотку.',
    'Tap a white-rimmed group, then an empty tray slot.')],rows:[
    [actionIcons.tap,label('Вибери камінці','Pick up gems'),
      label('Сусідні камінці одного кольору піднімуться разом. Торкнися їх ще раз, щоб зняти вибір.',
        'Touch one gem to lift its neighbors of the same color. Tap again to cancel.')],
    [tray,label('Звільни гнізда','Uncover sockets'),
      label('Відклади групу в лоток. На її місці побачиш, який колір тут потрібен.',
        'Park a group in the tray. The exposed sockets show which color belongs there.')],
    [menuIcon(gem),label('Поверни колір','Match the color'),
      label('Візьми потрібні камінці з поля чи лотка й торкнися підсвіченого місця. Можна також перетягнути групу.',
        'Pick matching gems from the picture or tray, then tap the highlighted sockets. You can also drag a group there.')]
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
    [actionIcons.stars,'Три зірки',label('Вкладися в кількість ходів біля зірки. Перенесення групи займає один хід.',
      'Stay within the move count by the star. Moving a group takes one move.')],
    [actionIcons.hint,'Підказка',label('Лампочка вибирає групу й показує, куди її перенести. Підказки безкоштовні.',
      'The bulb picks a group and points to its destination. Hints are free.')],
    [actionIcons.undo,undo,label('Поверни камінці на попереднє місце. Можеш скасувати кілька ходів поспіль.',
      'Return the last group to its previous spot. You can undo multiple moves.')]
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
      <button id="mosaic-undo" type="button" aria-label="${undo}">${actionIcons.undo}</button>
      <button id="mosaic-finish" hidden type="button">${label('Далі','Continue')}</button>`,
    sizeLabel:label('Складність','Difficulty'), freeFields:picker,
    readFreeOptions:()=>({pattern:Number(context.root.querySelector('[name=picture]:checked').value)}),
    goal:label('На місці','Placed'),icon:gem,
    rating:label('Ходи','Moves'),
    win:label('Мозаїку зібрано!','Mosaic complete!')
  });
  context.root.querySelectorAll('#mosaic-picker canvas').forEach((canvas,i)=>thumbnail(canvas,patterns[i]));
  return session;
}
