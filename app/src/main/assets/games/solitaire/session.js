import {canvasSession} from '../../shared/canvas-session.js';
import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {cardSvg,label} from './catalog.js';
import {rules} from './model.js';
import {view} from './view.js';

const finish=label('Зібрати','Finish');
const undo=label('Скасувати хід','Undo move');
const collectIcon=menuIcon('M4 7h11v14H4zM9 4h10v13M8 14l2 2 3-4');
const card=(r,i)=>`<svg aria-hidden="true" viewBox="-52 -52 104 104" width="39" height="39">${cardSvg(r,i)}</svg>`;

function guide(id){
  const spider=id==='spider', free=id==='freecell';
  const example=guideDiagram(`<g transform="translate(34 25) scale(.46)">${cardSvg('7',spider ? 0 : 1)}</g>
    <g transform="translate(34 51) scale(.46)">${cardSvg('6',0)}</g>
    <path d="M67 38h24l-9-9m9 9-9 9" fill="none" stroke="#09715b" stroke-width="5" stroke-linejoin="round"/>
    <g transform="translate(126 38) scale(.68)">${cardSvg('8',0)}</g>`);
  const goal=spider ?
    [card('K',0),label('Вісім рядів','Eight runs'),
      label('Ряд однієї масті від короля до туза зникає сам. Збери всі вісім рядів із двох колод.',
        'A run from king to ace in one suit clears automatically. Complete all eight runs from two decks.')] :
    [card('A',1),label('Чотири основи','Four foundations'),
      label('Збери кожну масть від туза до короля у віконці з її знаком. Двічі торкнися карти, щоб відправити її на основу.',
        'Build each suit from ace to king in its matching slot. Double-tap a card to send it there.')];
  const special=free ?
    [menuIcon('M5 2h14v20H5zM8 12h8m-4-4v8'),label('Вільні комірки','Free cells'),
      label('У кожній комірці вгорі ліворуч можна залишити одну карту. Що більше вільних комірок і порожніх стовпчиків, то довший ряд можна перенести за раз.',
        'Each cell at the top left holds one card. More free cells and empty columns let you move longer runs at once.')] :
    [menuIcon('M4 5h13v17H4zM8 2h12v16M8 13h5m-2-3 3 3-3 3'),label('Колода','Stock'),
      spider ? label('Заповни порожні стовпчики й торкнися колоди. На кожен стовпчик ляже одна карта. Число показує, скільки роздач залишилось.',
        'Fill all empty columns and tap the stock. Each column gets one card. The number shows the deals left.') :
      label('Торкнися колоди, щоб відкрити 3 карти. Якщо лишилося менше, відкриються всі. Грай крайньою правою картою. Стрілка повертає скид у колоду. Добір по одній можна вибрати в конструкторі.',
        'Tap the stock to draw 3 cards, or all remaining cards if fewer are left. Play the rightmost card. Tap the arrow to recycle the waste. You can choose draw-one in the builder.')];
  const rule=spider ?
    label('Можна класти на карту будь-якої масті, на один ранг старшу. Разом рухаються тільки карти однієї масті за спаданням. У порожній стовпчик можна покласти будь-яку карту.',
      'Play on a card one rank higher in any suit. Only descending runs of one suit move together. Any card can start an empty column.') :
    free ? label('Чергуй кольори за спаданням. У порожній стовпчик можна покласти будь-яку карту. З основ карти не повертаються.',
      'Alternate colors in descending order. Any card can start an empty column. Cards on foundations stay there.') :
    label('Чергуй кольори за спаданням. На порожнє місце клади короля або ряд із королем. Верхню карту основи можна повернути на поле.',
      'Alternate colors in descending order. Only a king or a run starting with a king can fill an empty column. You can play a foundation card back onto the board.');
  return [
    {label:'Ходи',example:[example,spider ? label('Перенеси 7 і 6 однієї масті на 8.','Move a suited 7 and 6 onto an 8.') :
      label('Перенеси червону 7 разом із чорною 6 на чорну 8.','Move the red 7 and black 6 together onto the black 8.')],rows:[
      [actionIcons.tap,label('Перенесення','Moving cards'),
        free ? label('Перетягни карту або торкнися її й підсвіченого місця. Для ряду гра підбере довжину за ціллю. У порожній стовпчик тягни за першу карту ряду.',
          'Drag a card or tap it and a highlighted destination. The run adjusts to fit the target. For an empty column, grab the first card of the run.') :
        label('Перетягни першу карту ряду або торкнися її, а потім цілі. Якщо взятися за нижню карту, гра підбере довжину ряду для вибраного місця.',
          'Drag the first card of a run, or tap it and then its destination. If you grab the bottom card, the game picks the run that fits the target.')],
      [card('8',0),label('Стовпчики','Columns'),rule],
      goal,special
    ]},
    {label:'Поради',rows:[
      [actionIcons.hint,'Підказка',label('Лампочка вибере карту й позначить ціль золотим. Торкнися цілі, щоб зробити хід.',
        'The bulb selects a card and marks the target in gold. Tap the target to play.')],
      [actionIcons.undo,undo,label('Поверни попередню позицію. Можна скасувати кілька ходів поспіль.',
        'Restore the previous position. You can undo several moves in a row.')],
      ...spider ? [] : [free ?
        [collectIcon,finish,label('Коли всі карти відкриті й решту можна перенести на основи, кнопка «Зібрати» завершить партію.',
          'When all cards are face up and can go straight to the foundations, tap Finish to complete the game.')] :
        [collectIcon,label('Автозавершення','Auto-finish'),
          label('Коли всі карти в стовпчиках відкриті й залишилися лише добір та ходи на основи, гра сама завершить партію.',
            'Once all columns are face up, the game finishes automatically if only draws and moves to the foundations remain.')]],
      [actionIcons.stars,'Три зірки',label('Використай не більше трьох підказок. Скасування ходів на оцінку не впливає.',
        'Use at most three hints. Undoing moves does not affect your rating.')]
    ]}
  ];
}

export function session(context,game){
  const {id}=game;
  const spider=id==='spider';
  const sizeLabel=id==='klondike' ? label('Карт за один добір','Cards per draw') :
    spider ? label('Кількість мастей','Number of suits') : label('Вільні комірки','Free cells');
  return canvasSession(context,{
    ...game,model:rules(id),view,controls:guide(id),sizeLabel,
    actions:`<button id="cards-finish" type="button" hidden>${collectIcon}${finish}</button>
      <button id="cards-undo" type="button">${actionIcons.undo}${undo}</button>`,
    goal:spider ? label('Зібрати ряди','Complete runs') : label('На основах','On foundations'),
    rating:label('Підказки','Hints'),icon:'M5 3h14v18H5zM9 12l3-4 3 4-3 4z',
    win:label('Пасьянс зійшовся!','Solitaire complete!')
  });
}
