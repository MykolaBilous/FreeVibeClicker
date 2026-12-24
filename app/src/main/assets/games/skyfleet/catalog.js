import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const skyfleet={
  id:'skyfleet',genre:'arcade',cover:'games/skyfleet/cover.webp',resources,
  keywords:['античність','лучники','легіон','орда','скелети','стріли','archers','legion','horde','arrows','runner'],
  alt:label('Легіон лучників стримує орду скелетів на кам’яному мосту','A legion of archers faces a skeletal horde on a stone bridge'),
  title:label('Останній легіон','Last Legion'),
  description:label('Веди лучників крізь орди нежиті. Збирай підкріплення, підпалюй стріли й зупини полководця.',
    'Lead your archers through the undead horde. Recruit reinforcements, ignite your arrows and stop the warlord.'),
  load:()=>import('./session.js')
};
