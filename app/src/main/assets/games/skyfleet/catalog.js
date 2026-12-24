import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const skyfleet={
  id:'skyfleet',genre:'arcade',cover:'games/skyfleet/cover.webp',resources,
  keywords:['античність','лучники','легіон','орда','скелети','стріли','оборона','archers','legion','horde','arrows','defense'],
  alt:label('Легіон лучників стримує орду скелетів на кам’яному мосту','A legion of archers faces a skeletal horde on a stone bridge'),
  title:label('Останній легіон','Last Legion'),
  description:label('Обороняй міст від хвиль нежиті. Прикривай фланги, посилюй луки й переможи полководця.',
    'Defend the bridge against waves of undead. Cover your flanks, upgrade your bows and defeat the warlord.'),
  load:()=>import('./session.js')
};
