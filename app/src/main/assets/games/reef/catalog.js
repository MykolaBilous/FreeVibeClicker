import {captions} from '../../shared/scene.js';

export const {resources,label} = captions();
export const reef = {
  id:'reef',cover:'games/reef/cover.webp',alt:'',resources,
  title:label('Морські пари','Reef Pairs'),
  description:label('З’єднуй однакові картки шляхом із двома поворотами або менше.','Link matching cards with two turns or fewer.'),
  load:()=>import('./session.js')
};
