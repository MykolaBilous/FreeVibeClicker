import {canvasSession} from '../../shared/canvas-session.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {jigsaw} from './catalog.js';
import {label,titles} from './locales.js';
import {pictures} from './art.js';
import * as model from './model.js';
import {view} from './view.js';

const piece='M3 5h6a3 3 0 1 1 6 0h5v5a3 3 0 1 0 0 6v5h-5a3 3 0 1 0-6 0H3v-5a3 3 0 1 0 0-6Z';
const preview=menuIcon('M3 5h18v14H3ZM3 16l6-6 6 6 3-3 3 3M16 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0');
const painting=menuIcon('M9 13C12 8 18 2 20 2a2 2 0 0 1 2 2c0 2-6 8-11 11M12 9l3 3M2 21c4-1 1-7 6-8a3.5 3.5 0 0 1 3 6c-2 2-6 3-9 2Z');
const vector=menuIcon('M3 21 6 9 15 4 20 9 15 18 3 21ZM3 21 10 14M9 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 4l2-2 5 5-2 2');
const glass=`<svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <rect x="2" y="2" width="20" height="20" rx="4" fill="#6ee7dc"/>
  <g stroke="#183d54" stroke-width="1.4">
    <path d="M12 2h6q4 0 4 4v6ZM12 22H6q-4 0-4-4v-6Z" fill="#b8a4ff"/>
    <path d="M12 2 22 12 12 22 2 12Z" fill="#ff8c75"/>
    <path d="M12 7 17 12 12 17 7 12Z" fill="#fff6a4"/>
  </g>
</svg>`;
const turn=menuIcon('M19 9a8 8 0 1 0 .4 5M19 3v6h-6M9 9h6v6H9z');
const area=menuIcon('M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M8 8h8v8H8Z');
const zoom=menuIcon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6M7 10h6m-3-3v6');
const minus=menuIcon('M5 12h14');
const plus=menuIcon('M5 12h14M12 5v14');
const accept=menuIcon('M4 12l5 5L20 6');
const close=menuIcon('M6 6l12 12M6 18 18 6');
const tab='M0 0h38v14c0 4 11-5 11 5s-11 1-11 5v14H24c-4 0 5 11-5 11s-1-11-5-11H0Z';
const diagram=guideDiagram(`
  <rect x="87" y="3" width="70" height="70" rx="6" fill="#52b4aa" stroke="#194b59" stroke-width="2"/>
  <path d="M92 56l15-18 14 14 15-21 16 25v12H92Z" fill="#165768"/>
  <path d="${tab}" transform="translate(88 4)" fill="#fff8df" stroke="#194b59" stroke-width="2" stroke-dasharray="4 2"/>
  <path d="${tab}" transform="translate(6 14)" fill="#ffc050" stroke="#8c4d21" stroke-width="2"/>
  <circle cx="24" cy="31" r="8" fill="#fff4aa"/>
  <path d="M60 35q8-9 21-9l-6-6m6 6-6 7" stroke="#137376" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`);
const controls=[
  {label:label('Складання','Assembly'),example:[diagram,label('Перетягни деталь на її місце.','Drag a piece into its spot.')],rows:[
    [actionIcons.tap,label('Два дотики','Two taps'),
      label('Торкнися деталі в лотку, потім її місця на полі. Повторний дотик до деталі знімає вибір.',
        'Tap a piece in the tray, then its spot on the board. Tap the piece again to deselect it.')],
    [turn,'Повернути',label('Натисни «90°» або клавішу R (К), щоб повернути вибрану деталь. R працює і під час перетягування. На своєму місці деталь вирівняється сама.',
      'Tap 90° or press R to rotate the selected piece. R also works while dragging. The piece snaps upright in the right spot.')],
    [menuIcon('M9 6l-6 6 6 6m6-12 6 6-6 6'),label('Лоток','Tray'),
      label('Гортай деталі стрілками або проведи пальцем уздовж лотка.',
        'Tap the arrows or swipe along the tray to see more pieces.')]
  ]},
  {label:label('Поле','Board'),rows:[
    [zoom,label('Масштаб і рух','Zoom and pan'),label('Розведи два пальці або натисни «+». Потягни збільшене поле одним пальцем. Рамка між «−» та «+» покаже всю картинку.',
      'Spread two fingers or tap +. Drag the enlarged board with one finger. Tap the frame between − and + to fit the picture.')],
    [area,label('Вибір зони','Choose an area'),label('Натисни «Зона». Торкнися картинки або перетягни рамку. Щоб змінити розмір, потягни за кут або натисни «−» чи «+» біля числа.',
      'Tap Area. Tap the picture or drag the frame. To resize it, drag a corner or tap − or + beside the number.')],
    [accept,label('Порожній квадрат','Empty square'),label('Підтвердити можна лише порожній квадрат із зеленою рамкою. У лотку залишаться тільки його деталі.',
      'Confirm a square when its frame is green and every spot is empty. The tray will only show pieces from that square.')],
    [close,label('Усі деталі','All pieces'),label('Коли заповниш зону, знову побачиш всі деталі, що залишилися. Щоб вийти раніше, натисни хрестик із кількістю деталей. Складене залишиться на полі.',
      'Finish the area to see all remaining pieces. To leave early, tap the × beside the piece count. Fitted pieces stay put.')]
  ]},
  {label:'Поради',rows:[
    [preview,'Зразок',label('Подивись на цілу картинку. Торкнися поля, щоб повернутися. Це не впливає на зірки.',
      'See the complete picture. Tap the board to return. This costs no stars.')],
    [painting,'Живопис',label('Наблизь картинку, щоб роздивитися мазки пензля. Вони зберігають чіткість навіть на найдрібніших деталях.',
      'Zoom in to see the brushstrokes. They stay sharp even on the smallest pieces.')],
    [vector,'Стиль картинки',label('У «Зразку» можна змінити «Живопис» на «Вектор» із чіткими контурами, класичний «Оригінал» або «Вітраж» з орнаментами. Складені деталі залишаться на місці.',
      'In Preview, switch from Painted to the bold outlines of Vector, the classic Original or the patterns of Stained glass. Fitted pieces stay in place.')],
    [actionIcons.hint,'Підказка',label('Лампочка підсвітить місце для вибраної деталі або першої в лотку.',
      'The bulb highlights the spot for the selected piece or the first one in the tray.')],
    [actionIcons.stars,'Три зірки',label('Склади без підказок. До 8×8 грай без помилок. Від 9×9 можна помилитися раз на кожні 50 деталей.',
      'Play without hints. Make no mistakes up to 8×8. From 9×9 you can make one mistake per 50 pieces.')],
    [menuIcon('M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2v2q0 5 5 5m11-7h4v2q0 5-5 5m-5 2v5m-4 2h8'),'Рекордна гра',
      label('Підказки вимкнено. Коли кількість помилок досягне ліміту біля зірки, серія завершиться.',
        'Hints are off. The run ends when you reach the mistake limit beside the star.')]
  ]}
];

const styles=[
  ['painting','Живопис',painting],['vector','Вектор',vector],
  ['original','Оригінал',preview],['glass','Вітраж',glass]
];
const actions=`
  <button type="button" id="jigsaw-preview" aria-label="Зразок" aria-pressed="false" aria-controls="jigsaw-styles">${preview}<span>Зразок</span></button>
  <button type="button" id="jigsaw-rotate" aria-label="Повернути на 90°" aria-keyshortcuts="R" title="90° (R)">${turn}<span>90°</span></button>
  <button type="button" id="jigsaw-zone" aria-label="Обрати квадрат" aria-pressed="false">${area}<span>Зона</span></button>
  <button type="button" id="jigsaw-all" aria-label="Показати всі деталі" hidden>${close}<b id="jigsaw-remaining"></b></button>
  <button type="button" id="jigsaw-out" aria-label="Віддалити">${minus}</button>
  <button type="button" id="jigsaw-fit" aria-label="Показати все поле">${actionIcons.recenter}</button>
  <button type="button" id="jigsaw-in" aria-label="Наблизити">${plus}</button>
  <div id="jigsaw-styles" hidden>
    <div role="group" aria-label="Стиль картинки">
      ${styles.map(([name,title,icon])=>`<button type="button" id="jigsaw-${name}" aria-pressed="false">${icon}<span>${title}</span></button>`).join('')}
    </div>
    <small>Торкнися поля, щоб повернутися.</small>
  </div>
  <div id="jigsaw-picker" hidden>
    <strong id="jigsaw-note" role="status"></strong>
    <div>
      <button type="button" id="jigsaw-cancel" aria-label="Скасувати">${close}</button>
      <button type="button" id="jigsaw-smaller" aria-label="Зменшити квадрат">${minus}</button>
      <b id="jigsaw-measure"></b>
      <button type="button" id="jigsaw-bigger" aria-label="Збільшити квадрат">${plus}</button>
      <button type="button" id="jigsaw-apply" aria-label="Підтвердити вибір">${accept}</button>
    </div>
  </div>`;

const gallery=`<fieldset id="jigsaw-format"><legend>Стиль картинки</legend>
  ${styles.map(([name,title,icon])=>`<label><input type="radio" name="artwork" value="${name}"${name==='painting'?' checked':''}><span>${icon}${title}</span></label>`).join('')}
</fieldset>
<fieldset id="jigsaw-pictures"><legend>Картинка</legend>
  <label><input type="radio" name="picture" value="" aria-label="Навмання" checked><span>${actionIcons.swap}</span></label>
  ${pictures.map(({url,columns,col,row},i)=>`<label>
    <input type="radio" name="picture" id="jigsaw-image-${i}" value="${i}" aria-label="${titles[i]}">
    <span style="--art:url('${new URL('../../'+url,import.meta.url)}');--size:${columns*100}% 200%;--pos:${col*100/(columns-1)}% ${row*100}%;--thumb:${i%7*100/6}% ${Math.floor(i/7)*20}%"></span>
  </label>`).join('')}</fieldset>`;

export const createSession=context=>canvasSession(context,{
  ...jigsaw,model,view,controls,
  actions,
  sizeLabel:label('Розмір пазла','Puzzle size'),sizeText:size=>size+' × '+size,
  freeFields:gallery,
  readFreeOptions(){
    const value=context.root.querySelector('#jigsaw-pictures input:checked').value;
    const style=context.root.querySelector('#jigsaw-format input:checked').value;
    return value==='' ? {style} : {style,picture:Number(value)};
  },
  goal:label('Постав деталі','Fit the pieces'),icon:piece,
  rating:label('Помилки й підказки','Mistakes + hints'),
  win:label('Пазл складено!','Puzzle complete!'),
  loss:label('Ліміт помилок вичерпано','Mistake limit reached')
});
