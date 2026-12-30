import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const mosaic={
  id:'mosaic',genre:'puzzle',resources,cover:'games/mosaic/cover.webp',
  title:label('Самоцвітна мозаїка','Gem Mosaic'),
  alt:label('Руде кошеня тримає рубінове серце','An orange kitten holding a ruby heart'),
  description:label('Перенеси групу самоцвітів у лоток. Заповни відкриті гнізда камінцями того ж кольору й збери мозаїку.',
    'Move a group of gems to the tray. Fill the exposed sockets with matching colors to complete the mosaic.'),
  keywords:['алмазна','діаманти','пікселі','сортування','камінці','розмальовка','pixel art','jewel','color sort','diamond'],
  load:()=>import('./session.js')
};
