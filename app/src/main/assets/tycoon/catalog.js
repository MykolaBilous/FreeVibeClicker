import {language} from '../shared/locale.js';

// Saves contain IDs only. Story lines, product names and game titles can all
// switch language, including mid-conversation.
export function tr(pair) {
  const [uk, en] = pair.split('|');
  return language === 'en' ? en ?? uk : uk;
}

export const places = {
  hardware:'Техніка|Hardware', software:'Софт|Software', office:'Офіси|Offices',
  team:'Кав’ярня|Café', post:'Пошта|Post office', decor:'Затишок|Décor'
};

export const staff = [
  ['Рудик|Rusty','Лис · засновник|Fox · founder','Створює ігри|Makes games',0,0],
  ['Тім|Tim','Єнот · програміст|Raccoon · coder','Прогрес за такт|Progress per tick',160,1],
  ['Міра|Mira','Кролиця · художниця|Rabbit · artist','Балів до оцінки|Review points',350,2],
  ['Джем|Jam','Їжак · композитор|Hedgehog · composer','% до продажів|% more sales',700,4],
  ['Бублик|Bagel','Ведмідь · тестувальник|Bear · tester','Прогрес за дотик|Progress per tap',1100,5],
  ['Луна|Luna','Сова · продюсерка|Owl · producer','% до фанів|% more fans',1800,7]
];

export const shops = {
  // Name, price, minimum releases
  hardware:[
    ['Стіл для ескізів|Sketch desk',0,0],
    ['Вживаний ноутбук|Used laptop',80,0],
    ['Ігровий ПК|Gaming PC',280,1],
    ['Подвійна станція|Dual workstation',920,4],
    ['Голостанція|Holo station',2350,7]
  ],
  software:[
    ['Блокнот|Notebook',0,0],
    ['Pixel Kit',40,0],['Sprite Lab',300,2],['Wave Engine',1050,4],['Aurora 3D',2500,7]
  ],
  office:[
    ['Горище|Attic',0,0],['Цегляний лофт|Brick loft',240,1],
    ['Студія біля моря|Seaside studio',850,3],['Вежа «Оріон»|Orion Tower',2200,6]
  ],
  decor:[
    ['Монстера|Monstera',110,1],['Аркадний автомат|Arcade machine',500,2],['М’який диван|Cozy couch',900,4]
  ]
};
export const seats = [1,3,5,6];
export const genres = ['Аркада|Arcade','Пазл|Puzzle','Пригода|Adventure','Ритм|Rhythm','Стратегія|Strategy','Симулятор|Simulation'];
export const themes = ['Космос|Space','Ліс|Forest','Пірати|Pirates','Музика|Music','Замок|Castle','Кухня|Kitchen'];
export const sizes = ['Мінігра|Mini','Інді|Indie','Велика гра|Blockbuster','Світло маяка|Beacon Light'];
export const phases = ['Прототип|Prototype','Графіка|Artwork','Тестування|Testing'];
export const prompts = ['Збирай код </>|Collect code </>','Обери колір|Match the color','Лови баги|Catch bugs'];
const prefixes = ['Орбітальні|Orbital','Лісові|Forest','Піратські|Pirate','Співочі|Singing','Королівські|Royal','Пряні|Spicy'];
const nouns = ['стрибки|Leaps','кубики|Cubes','стежки|Trails','такти|Beats','вежі|Towers','будні|Days'];
export function gameName(game) {
  return game.size === 3 ? tr(sizes[3]) :
    tr(prefixes[game.theme]) + ' ' + tr(nouns[game.genre]) + (game.edition>1 ? ' ' + game.edition : '');
}

export const events = [
  ['У прототипі можна пройти крізь стіну. Що за нею?|You can walk through a wall in the prototype. What’s behind it?',
   'Секретна кімната|A secret room','Жарт для трейлера|A gag for the trailer'],
  ['Гравці просять режим на двох.|Players want a two-player mode.',
   'Додати кооператив|Add co-op','Влаштувати турнір|Host a tournament'],
  ['Зливу чути навіть у навушниках.|You can hear the storm through your headphones.',
   'Записати звуки дощу|Record the rain','Прямий ефір із даху|Stream from the roof'],
  ['Маленький равлик випадково потрапив у кадр.|A tiny snail wandered into the shot.',
   'Зробити його героєм|Make it playable','Надрукувати наліпки|Print stickers'],
  ['Нічна збірка працює догори дриґом!|The nightly build runs upside down!',
   'Залишити як режим|Keep it as a mode','Показати смішні кадри|Share the outtakes'],
  ['Лист із порту. Діти намалювали вам карту.|Mail from the port. The kids drew you a map.',
   'Створити новий рівень|Build a new level','Відкрити виставку|Open a gallery'],
  ['Маяк засвітиться вперше за десять років. Хто натисне кнопку?|The beacon will shine for the first time in ten years. Who gets to press the button?',
   'Уся команда разом|The whole team','Діти з гавані|The harbor kids']
];
