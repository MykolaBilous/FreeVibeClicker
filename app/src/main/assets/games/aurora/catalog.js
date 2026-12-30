import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const aurora={
  id:'aurora',genre:'puzzle',resources,
  title:label('Ліхтарі Аврори','Aurora Lights'),
  description:label('Збери три самоцвіти в ряд, розбий кригу й проведи ліхтарі донизу, щоб освітити долину.',
    'Match three gems, break the ice and guide lanterns to the bottom to light up the valley.'),
  cover:'games/aurora/cover.webp',
  alt:label('Біле лисеня, золотий ліхтар і самоцвіти під північним сяйвом',
    'An arctic fox, a golden lantern and gems under the northern lights'),
  keywords:['три в ряд','3 в ряд','match 3','match-3','match three','ланцюжки','gems','lanterns'],
  load:()=>import('./session.js')
};
