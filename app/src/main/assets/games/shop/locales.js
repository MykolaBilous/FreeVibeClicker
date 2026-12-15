export const names = ['Вільне місце','Пончик','Молоко','Морозиво','Джем','Сік','Кекс','Печиво','Ескімо','Цукерки'];
export const shopEnglish = {
  ...Object.fromEntries(names.map((name,i)=>[name,['Empty slot','Donut','Milk','Ice cream','Jam','Juice','Cupcake','Cookie','Ice pop','Candy'][i]])),
  'Солодка крамниця':'Sweet Shop',
  'Збирай по три однакові товари на одній полиці.':'Match three identical products on one shelf.',
  'Полиць: {size}':'Shelves: {size}',
  'Кількість полиць':'Number of shelves',
  'Продовжити збережену гру':'Resume saved game',
  'Створити нову розкладку':'Create new layout',
  'Створити нову розкладку?':'Create a new layout?',
  'Сід: {seed} · полиць: {size}':'Seed: {seed} · shelves: {size}',
  'Скасувати хід':'Undo move',
  'Ходи':'Moves', 'Ходи на ★★★':'Moves for ★★★',
  'Зібрати трійки':'Match triples', 'Усі полиці вільні!':'All shelves cleared!',
  'Полиця':'Shelf',
  'Перемістити товар':'Move an item',
  'Перетягни товар на вільне місце іншої полиці або торкнися спочатку товару, а потім місця.':'Drag an item to an empty spot on another shelf or tap the item and then the spot.',
  'Торкнися лампочки, щоб побачити товар і місце для нього.':'Tap the bulb to see an item and its destination.',
  'Повертає попередню розкладку.':'Restores the previous layout.',
  'Три однакові товари на полиці зникають. У кампанії вкладися у вказану кількість ходів, щоб отримати три зірки.':'Three matching items on a shelf disappear. In campaign mode, stay within the move target to earn three stars.',
  'Збери три однакові товари на полиці':'Match three identical items on a shelf',
  'Вибери вільне місце на іншій полиці':'Pick an empty spot on another shelf',
  'Перемісти товар на підсвічене місце.':'Move the item to the highlighted spot.'
};
