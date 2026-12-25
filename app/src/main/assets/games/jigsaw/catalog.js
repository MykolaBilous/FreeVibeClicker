import {resources} from './locales.js';

export const jigsaw={
  id:'jigsaw',genre:'puzzle',resources,
  title:'Пазли',
  description:'Складай ілюстрації з фігурних деталей. Почни з куточків і шукай продовження малюнка.',
  cover:'games/jigsaw/cover.webp',
  alt:'Пазл із рудим лисеням у бірюзовому шарфику',
  keywords:['пазл','картинки','мозаїка','складання','jigsaw','puzzle','pictures'],
  load:()=>import('./session.js')
};
