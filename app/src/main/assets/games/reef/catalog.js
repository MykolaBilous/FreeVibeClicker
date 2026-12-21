import {captions} from '../../shared/scene.js';

export const {resources,label} = captions();
export const reef = {
  id:'reef',cover:'games/reef/cover.webp',alt:'',resources,
  title:label('Морські пари','Reef Pairs'),
  description:label('Розшифруй знаки на картках і розкрий усі шари рифу.','Decode the marks on the cards and uncover every layer of the reef.'),
  load:()=>import('./session.js')
};
