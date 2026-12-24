import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const nectar={
  id:'nectar',genre:'puzzle',resources,cover:'games/nectar/cover.webp',
  alt:label('Скляні флакони з кольоровим нектаром у квітнику','Glass bottles of colorful nectar in a flower garden'),
  title:label('Майстерня нектару','Nectar Workshop'),
  description:label('Переливай нектар, збирай флакони одного кольору й розкривай бутони.',
    'Pour nectar, fill each bottle with one color and open the buds.'),
  keywords:['сортування','кольори','переливання','вода','колби','пляшки','water sort','bottles','pour','colors'],
  load:()=>import('./session.js')
};
