import {actionIcons,menuIcon} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {label} from './catalog.js';

const slide=menuIcon('M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5');
const keys=menuIcon('M2 5h20v14H2zM5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M7 16h10');
const balloon='<path d="M-21 4L0 -10L21 4V9L0 6L-21 9Z" fill="#ffbf3e" stroke="#173957" stroke-width="2"/>'+
  '<ellipse rx="11" ry="18" fill="#42daff" stroke="#173957" stroke-width="2"/>'+
  '<path d="M-10 -7Q0 -11 10 -7M-10 7Q0 3 10 7" stroke="#ffcd48" stroke-width="3"/>';
const gate=(color,number)=>`<rect x="-25" y="-14" width="50" height="28" rx="7" fill="${color}" stroke="#ffc238" stroke-width="3"/>
  <text text-anchor="middle" y="7" font-weight="bold" fill="white" font-size="21">${number}</text>`;
const icon=(color,number)=>guideDiagram('<g transform="translate(80 38) scale(2.1)">'+gate(color,number)+'</g>');
const squad=guideDiagram('<g transform="translate(80 38) scale(1.8)">'+balloon+'</g>');
const example=guideDiagram('<path d="M55 3V73M106 3V73" stroke="#acb1d7" stroke-dasharray="3 3"/>'+
  '<g transform="translate(27 16) scale(.88)">'+gate('#078580','+3')+'</g>'+
  '<g transform="translate(134 16) scale(.88)">'+gate('#c0254c','−2')+'</g>'+
  '<path d="M55 55H27V33M21 40L27 33L33 40" fill="none" stroke="#047c76" stroke-width="4"/>'+
  '<g transform="translate(80 55)">'+balloon+'</g>');

export const controls=[
  {label:label('Політ','Flight'),example:[example,
    label('Веди вліво до +3. Ескадра стріляє сама.','Slide left to +3. Your fleet fires on its own.')],rows:[
    [actionIcons.tap,label('Старт','Take off'),label('Торкнися однієї з трьох смуг, щоб злетіти або перейти на неї.',
      'Tap one of the three lanes to take off or switch to it.')],
    [slide,label('Маневр','Steer'),label('Веди пальцем убік. Підсвічена смуга показує, яку браму ти пройдеш.',
      'Drag sideways. The highlighted lane shows which gate you will take.')],
    [squad,label('Залп','Volley'),label('Кожен дирижабль додає одиницю сили залпу. Втрата останнього завершує політ.',
      'Each airship adds one point of damage per volley. Lose the last ship and the flight ends.')],
    [keys,label('Клавіатура','Keyboard'),label('← і → або A і D змінюють смугу. Пробіл починає політ.',
      'Use ← and → or A and D to change lanes. Press Space to take off.')],
    [actionIcons.hint,label('Підказка','Hint'),label('Лампочка зупиняє час і радить смугу. Торкнися поля, щоб летіти далі.',
      'The bulb freezes time and suggests a lane. Tap the sky to continue.')]
  ]},
  {label:label('Брами','Gates'),rows:[
    [icon('#078580','+3'),label('Поповнення','Reinforcements'),label('Зелена брама додає кораблі. Золота ×2 подвоює флот. Межа — 15.',
      'Green adds ships. Gold ×2 doubles your fleet. You can fly up to 15 ships.')],
    [icon('#c0254c','−2'),label('Втрата','Loss'),label('Червона брама забирає вказану кількість кораблів.',
      'Red gates take away the number of ships shown.')],
    [icon('#7727a5','−2'),label('Заряд','Charge'),label('Кожен залп у фіолетову браму підвищує число на 1, аж до +5.',
      'Each volley into a purple gate increases its number by one, up to +5.')],
    [menuIcon('M13 2H7L4 13h6l-2 9 12-14h-8Z'),label('Блискавка','Lightning'),label('На 8 секунд скорочує паузи між залпами.',
      'Fire faster for 8 seconds.')],
    [menuIcon('M12 2L3 6v5q0 6 9 11 9-5 9-11V6Z'),label('Щит','Shield'),label('Блокує одну втрату кораблів. Запасний щит не накопичується.',
      'Blocks one hit. You can carry only one shield.')]
  ]},
  {label:label('Бій','Combat'),rows:[
    [menuIcon('M4 6l8 4 8-4 1 13-9-3-9 3ZM7 3l5 4 5-4'),label('Пірати','Pirates'),
      label('Число над строєм показує запас міцності. Збий усіх у своїй смузі або ухилися до зіткнення.',
        'The number above a pirate squad shows its health. Bring it down or change lanes before impact.')],
    [menuIcon('M3 5l5 5 4-8 4 8 5-5-2 14H5ZM5 16h14'),label('Дредноут','Dreadnought'),
      label('Тримайся на одній смузі з босом, щоб влучати. Коли його міцність упаде до нуля, ти переможеш.',
        'Line up with the boss to hit it. Bring its health to zero to win.')],
    [icon('#c0254c','!'),label('Обстріл','Incoming fire'),label('Залиш червону смугу до спалаху, потім повертайся в бій. Пильнуй подвійні залпи.',
      'Leave the red lane before the flash, then return fire. Watch for double volleys.')],
    [actionIcons.stars,'Три зірки',label('Переможи без втрат. За одну подію з втратами отримаєш дві зірки, за решту перемог — одну.',
      'Win without taking damage. One hit earns two stars. Any other win earns one.')]
  ]}
];
