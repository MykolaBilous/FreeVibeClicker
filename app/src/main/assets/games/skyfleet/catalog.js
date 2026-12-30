import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const skyfleet={
  id:'skyfleet',genre:'arcade',cover:'games/skyfleet/cover.webp',resources,
  keywords:['античність','лучники','легіон','орда','скелети','стріли','оборона','штандарти','бочки','скорпіон','самостріл','баліста',
    'archers','legion','horde','arrows','defense','banners','barrels','scorpion','repeater','ballista'],
  alt:label('Легіон лучників стримує орду скелетів на кам’яному мосту','A legion of archers faces a skeletal horde on a stone bridge'),
  title:label('Останній легіон','Last Legion'),
  description:label('Почни з одного лучника. Збери легіон під синіми штандартами й зупини орду на мосту.',
    'Start with one archer. Rally a legion under the blue banners and stop the horde on the bridge.'),
  load:()=>import('./session.js')
};
