export const names = ['Вільне місце','Пончик','Молоко','Морозиво','Джем','Сік','Кекс','Печиво','Ескімо','Цукерки'];
export const shopEnglish = {
  ...Object.fromEntries(names.map((name,i)=>[name,['Empty slot','Donut','Milk','Ice cream','Jam','Juice','Cupcake','Cookie','Ice pop','Candy'][i]])),
  'Солодка крамниця':'Sweet Shop',
  'Збирай по три однакові товари на одній полиці.':'Match three identical products on one shelf.',
  'Рівень':'Level', 'Поточний рівень':'Current level', 'Обрати рівень':'Choose level',
  'Спочатку пройди попередній рівень.':'Finish the previous level first.',
  'Почати заново':'Restart', 'Скасувати хід':'Undo move',
  'Ходи':'Moves', 'Трійки':'Triples', 'Усі полиці вільні!':'All shelves cleared!',
  'Наступний рівень':'Next level', 'Полиця':'Shelf',
  'Перетягни товар на вільне місце іншої полиці або торкнись спочатку товару, а потім місця.':'Drag a product to an empty spot on another shelf or tap the product and then the spot.',
  'Три однакові товари зникають. Звільни всі полиці за вказану кількість ходів, щоб отримати три зірки.':'Three matching products disappear. Clear every shelf within the move target for three stars.',
  'Збери три однакові товари на полиці':'Match three identical items on a shelf',
  'Вибери вільне місце на іншій полиці':'Pick an empty spot on another shelf'
};
