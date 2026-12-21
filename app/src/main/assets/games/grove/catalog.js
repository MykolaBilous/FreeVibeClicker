import {captions} from '../../shared/scene.js';
import {coverSvg} from './art.js';

export const {resources,label} = captions();
export const grove = {
  id:'grove',coverSvg,resources,
  title:label('Лісовий лабіринт','Woodland Maze'),
  description:label('Збери зірки й проведи лисеня через лабіринт до нірки.','Collect the stars and guide the fox through the maze to its den.'),
  load:()=>import('./session.js')
};
