import {captions} from '../../shared/scene.js';

export const {resources,label} = captions();
export const grove = {
  id:'grove',cover:'games/grove/cover.webp',alt:'',resources,
  title:label('Лісовий лабіринт','Woodland Maze'),
  description:label('Перемикай брами Сонця й Місяця та збирай зорі дорогою до нірки.','Switch the sun and moon gates and collect stars on the way to the den.'),
  load:()=>import('./session.js')
};
