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
    [menuIcon(piece),label('Краї та кути','Edges and corners'),
      label('Прямі краї йдуть уздовж рамки. Деталі вже повернуті правильно. На своєму місці вони фіксуються.',
        'Straight edges go along the frame. All pieces are upright and lock into place when they fit.')],
    [menuIcon('M9 6l-6 6 6 6m6-12 6 6-6 6'),label('Лоток','Tray'),
      label('Гортай деталі стрілками по краях лотка. Після кожного вдалого ходу лоток поповнюється.',
        'Use the arrows at either end of the tray to see more pieces. The tray refills as you play.')]
  ]},
  {label:'Поради',rows:[
    [preview,'Зразок',label('Подивись на цілу картинку. Торкнися поля, щоб повернутися. Це не впливає на зірки.',
      'See the complete picture. Tap the board to return. This costs no stars.')],
    [actionIcons.hint,'Підказка',label('Лампочка підсвітить місце для вибраної деталі або першої в лотку.',
      'The bulb highlights the spot for the selected piece or the first one in the tray.')],
    [actionIcons.stars,'Три зірки',label('У кампанії склади картинку без помилок і підказок.',
      'Complete a campaign puzzle without mistakes or hints.')],
    [menuIcon('M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2v2q0 5 5 5m11-7h4v2q0 5-5 5m-5 2v5m-4 2h8'),'Рекордна гра',
      label('Підказки вимкнено. Коли кількість помилок досягне ліміту біля зірки, серія завершиться.',
        'Hints are off. The run ends when you reach the mistake limit beside the star.')]
  ]}
];

const gallery=`<fieldset id="jigsaw-pictures"><legend>Картинка</legend>
  <label><input type="radio" name="picture" value="" aria-label="Навмання" checked><span>${actionIcons.swap}</span></label>
  ${pictures.map(({url,columns,col,row},i)=>`<label>
    <input type="radio" name="picture" id="jigsaw-image-${i}" value="${i}" aria-label="${titles[i]}">
    <span style="background-image:url(${url});background-size:${columns*100}% 200%;background-position:${col*100/(columns-1)}% ${row*100}%"></span>
  </label>`).join('')}</fieldset>`;

export const createSession=context=>canvasSession(context,{
  ...jigsaw,model,view,controls,
  actions:`<button type="button" id="jigsaw-preview" aria-pressed="false">${preview}Зразок</button>`,
  sizeLabel:label('Розмір пазла','Puzzle size'),sizeText:size=>size+' × '+size,
  freeFields:gallery,
  readFreeOptions(){
    const value=context.root.querySelector('#jigsaw-pictures input:checked').value;
    return value==='' ? undefined : {picture:Number(value)};
  },
  goal:label('Постав деталі','Fit the pieces'),icon:piece,
  rating:label('Помилки й підказки','Mistakes + hints'),
  win:label('Пазл складено!','Puzzle complete!'),
  loss:label('Ліміт помилок вичерпано','Mistake limit reached')
});
