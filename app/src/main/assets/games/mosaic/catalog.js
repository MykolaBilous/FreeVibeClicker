import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const mosaic={
  id:'mosaic',genre:'puzzle',resources,cover:'games/mosaic/cover.webp',
  title:label('Самоцвітна мозаїка','Gem Mosaic'),
  alt:label('Руде кошеня тримає рубінове серце','An orange kitten holding a ruby heart'),
  description:label('Торкайся цифр на малюнку, щоб розфарбувати його. Зафарбуй однакові цифри поспіль і отримай три зірки.',
    'Tap the numbers to color the picture. Finish each number before switching for three stars.'),
  keywords:['алмазна','діаманти','пікселі','сортування','камінці','розмальовка','pixel art','jewel','color sort','diamond'],
  load:()=>import('./session.js')
};
