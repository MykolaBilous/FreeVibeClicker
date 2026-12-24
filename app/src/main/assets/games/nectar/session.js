import {canvasSession} from '../../shared/canvas-session.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {nectar,label} from './catalog.js';
import * as model from './model.js';
import {view} from './view.js';

const undo=label('Скасувати хід','Undo move');
const flower=menuIcon('M10 8C5-1 19-1 14 8C24 2 25 17 16 13C23 21 10 26 12 16C7 26-2 15 8 13C-2 15 1 2 10 8ZM15 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z');
const bottle=menuIcon('M8 3h8M9 3v4l-3 3v9q0 2 2 2h8q2 0 2-2v-9l-3-3V3M6 12h12M6 16h12');
const flask=`<path d="M-8-28H8v8l7 5v36q0 5-5 5h-20q-5 0-5-5v-36l7-5Z" fill="#fff" stroke="#22566b" stroke-width="3"/>
  <rect x="-12" y="4" width="24" height="19" rx="3" fill="#ff4a76"/>
  <path d="M-11-28h22" stroke="#22566b" stroke-width="4"/>`;
const diagram=guideDiagram(`
  <g transform="translate(36 35)">${flask}<path fill="#19a9f7" d="M-12-12h24V3h-24Z"/></g>
  <path d="M66 32h27m-10-10 10 10-10 10" stroke="#17775a" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <g transform="translate(125 43)">${flask}<path fill="#19a9f7" d="M-12-4h24v27h-24Z"/></g>
  <path d="M125 1q-12 14 0 14q12 0 0-14" fill="#19a9f7"/>`);

const controls=[
  {label:label('Ходи','Moves'),example:[diagram,label('Торкнися першого флакона, потім другого. Синій ллється на синій.',
    'Tap the first bottle, then the second. Blue pours onto blue.')],rows:[
    [actionIcons.tap,label('Вибір','Select'),
      label('Флакон підніметься. Перелий у порожній або на такий самий колір зі вільним місцем. Повторний дотик знімає вибір.',
        'The bottle lifts. Pour into an empty bottle or onto the same color if there’s room. Tap again to cancel.')],
    [bottle,label('Шари','Layers'),
      label('Зверху переллється стільки однакових відкритих шарів, скільки вміститься. Кожен колір має свій знак.',
        'Matching visible layers at the top pour together until the bottle fills. Each color has a symbol.')],
    [flower,label('Квітка','Flower'),
      label('Збери чотири шари одного кольору. Флакон закриється квіткою. Збери всі квітки, щоб перемогти.',
        'Gather four layers of one color to seal a bottle with a flower. Collect all the flowers to win.')]
  ]},
  {label:label('Сад','Garden'),rows:[
    [menuIcon('M4 5h9M7 19h13M2 15h6m8-6h6M10 9a2 2 0 1 1 3 2q-1 1-1 2m0 2v.01'),
      label('Туман','Mist'),label('Знак питання ховає колір. Перелий усе над ним, щоб побачити наступний шар.',
        'A question mark hides the color. Pour off the layers above it to reveal the next one.')],
    [menuIcon('M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'),
      label('Бутони','Buds'),label('Листя тримає флакон замкненим. Заповни інший флакон кольором бутона, щоб листя розступилося.',
        'Leaves lock a bottle. Fill another bottle with the color of the bud to part the leaves.')],
    [bottle,label('Запас місця','Keep some space'),
      label('Залишай вільний флакон для шарів, під якими сховався потрібний колір.',
        'Keep a spare bottle for the layers covering the color you need.')]
  ]},
  {label:'Поради',rows:[
    [actionIcons.hint,'Підказка',label('Лампочка вибирає флакон. Торкнися цілі з золотою стрілкою. Якщо шлях закритий, спробуй скасувати хід.',
      'The bulb selects a bottle. Tap the target with the gold arrow. If the path is blocked, try undoing a move.')],
    [actionIcons.undo,undo,label('Повертає нектар, туман і листя. Можна скасувати кілька ходів поспіль.',
      'Restore the nectar, mist and leaves. You can undo several moves in a row.')],
    [actionIcons.stars,'Три зірки',label('Вкладися в число біля зірки. Кожна підказка додає один хід до рахунку. Скасування повертає хід, але підказка рахується.',
      'Stay within the number by the star. Each hint counts as one extra move. Undo removes the move but the hint still counts.')]
  ]}
];

export const createSession=context=>canvasSession(context,{
  ...nectar,model,view,controls,
  actions:`<button id="nectar-undo" type="button">${actionIcons.undo}${undo}</button>`,
  sizeLabel:label('Кількість кольорів','Number of colors'),
  goal:label('Збери квітки','Collect flowers'),
  rating:label('Ходи й підказки','Moves + hints'),
  icon:'M8 3h8M9 3v4l-3 3v9q0 2 2 2h8q2 0 2-2v-9l-3-3V3M6 12h12',
  win:label('Сад розквітнув!','The garden is in bloom!')
});
