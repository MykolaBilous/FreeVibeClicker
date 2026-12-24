import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const skyfleet={
  id:'skyfleet', genre:'arcade', cover:'games/skyfleet/cover.webp', resources,
  keywords:['дирижаблі','повітряний бій','ескадра','ранер','пірати','airships','runner','flight','sky fleet'],
  alt:label('Ескадра дирижаблів над хмарами','A squadron of airships above the clouds'),
  title:label('Небесна ескадра','Skyfleet'),
  description:label('Збирай флот у повітряних брамах, пробивай стрій піратів і ухиляйся від залпів дредноута.',
    'Grow your fleet at sky gates, break through pirates and dodge the dreadnought’s volleys.'),
  load:()=>import('./session.js')
};
