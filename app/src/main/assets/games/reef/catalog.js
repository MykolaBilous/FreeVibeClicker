import {captions} from '../../shared/scene.js';
import {coverSvg} from './art.js';

export const {resources,label} = captions();
export const reef = {
  id:'reef',coverSvg,resources,
  title:label('Морські пари','Reef Pairs'),
  description:label('Запам’ятовуй картки й шукай пари морських мешканців.','Remember the cards and match pairs of sea creatures.'),
  load:()=>import('./session.js')
};
