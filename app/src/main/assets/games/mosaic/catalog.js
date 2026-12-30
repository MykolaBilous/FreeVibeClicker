import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const mosaic={
  id:'mosaic',genre:'puzzle',resources,cover:'games/mosaic/cover.webp',
  title:label('Самоцвітна мозаїка','Gem Mosaic'),
  alt:label('Мухоморчик із блискучих самоцвітів','A little toadstool made of sparkling gems'),
  description:label('Відклади групу камінців у лоток. У відкриті квадрати постав камінці з такими самими номерами.',
    'Move a group to the tray, then fill the squares you uncover with gems of the same number.'),
  keywords:['алмазна','діаманти','пікселі','сортування','камінці','розмальовка','pixel art','jewel','color sort','diamond'],
  load:()=>import('./session.js')
};
