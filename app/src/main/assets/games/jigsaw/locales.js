import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
Object.assign(resources,{
  'Пазли':'Jigsaw Puzzles',
  'Складай ілюстрації з фігурних деталей. Почни з куточків і шукай продовження малюнка.':
    'Fit the pieces together to complete each picture. Start with the corners and follow the patterns.',
  'Пазл із рудим лисеням у бірюзовому шарфику':'A jigsaw of a little red fox in a teal scarf',
  'Зразок':'Preview',
  'Ліміт помилок':'Mistake limit',
  'Завантаження…':'Loading…',
  'Не вдалося відкрити картинку. Торкнися, щоб повторити.':'Could not open the picture. Tap to retry.',
  'Торкнися деталі або перетягни її на поле.':'Tap a piece or drag it onto the board.',
  'Торкнися місця для деталі.':'Tap a spot for the piece.',
  'Торкнися підсвіченого місця.':'Tap the highlighted spot.',
  'Спробуй інше місце.':'Try another spot.',
  'Картинка':'Picture',
  'Навмання':'Random'
});

export const titles=[
  label('Осіннє лисеня','Autumn fox'),label('Кошеня-пілот','Kitten pilot'),
  label('Морська черепаха','Sea turtle'),label('Зимовий будиночок','Winter cottage'),
  label('Скарб дракона','Dragon’s treasure'),label('Маяк над морем','Lighthouse'),
  label('Панда в саду','Panda in the garden'),label('Коргі в космосі','Space corgi'),
  label('Білка й соняшники','Squirrel and sunflowers'),label('Гірський експрес','Mountain express'),
  label('Папуга ара','Scarlet macaw'),label('Грибна хатинка','Mushroom cottage'),
  label('Теля біля озера','Calf by the lake'),label('Небесний замок','Sky castle')
];
