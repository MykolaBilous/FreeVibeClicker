import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const skyfleet={
  id:'skyfleet',genre:'arcade',cover:'games/skyfleet/cover.webp',resources,
  keywords:['античність','лучники','легіон','орда','скелети','стріли','оборона','бочки','скорпіон','самостріл','баліста',
    'archers','legion','horde','arrows','defense','barrels','scorpion','repeater','ballista'],
  alt:label('Легіон лучників стримує орду скелетів на кам’яному мосту','A legion of archers faces a skeletal horde on a stone bridge'),
  title:label('Останній легіон','Last Legion'),
  description:label('Стримуй орду в центрі мосту. Розбивай бочки обабіч, змінюй зброю й зупини полководця.',
    'Hold the center of the bridge. Break barrels on either side, switch weapons and stop the warlord.'),
  load:()=>import('./session.js')
};
