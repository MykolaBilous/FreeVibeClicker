import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const mosaic={
  id:'mosaic',genre:'puzzle',resources,cover:'games/mosaic/cover.webp',
  title:label('Самоцвітна мозаїка','Gem Mosaic'),
  alt:label('Мухоморчик із блискучих самоцвітів','A little toadstool made of sparkling gems'),
  description:label('Відкладай самоцвіти в лоток і заповнюй гнізда за кольором, щоб скласти малюнок.',
    'Set gems aside in the tray and fill matching sockets to complete the picture.'),
  keywords:['алмазна','діаманти','пікселі','сортування','камінці','розмальовка','pixel art','jewel','color sort','diamond'],
  load:()=>import('./session.js')
};
