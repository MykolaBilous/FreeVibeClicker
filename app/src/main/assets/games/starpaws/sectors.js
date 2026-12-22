// Each ten-level sector has a landscape, a palette and a recurring challenge.
export const sectors=[
  ['orbit','Низька орбіта','Low Orbit','#ffad89','#9653b3','#39347f','spring'],
  ['rock','Пояс астероїдів','Asteroid Belt','#ffbf85','#bd594f','#472752','crack'],
  ['ice','Крижані кільця','Ice Rings','#b1fffa','#378fc8','#14376b','lift'],
  ['relay','Зоряна станція','Star Station','#6be8ff','#4955bb','#202d61','wall'],
  ['garden','Космосад','Sky Garden','#b6ff8a','#289e90','#143960','move'],
  ['lava','Сонячна кузня','Solar Forge','#ffde68','#e4494e','#491d46','spring'],
  ['reef','Туманний риф','Nebula Reef','#ff98db','#b43ab3','#312361','trampoline'],
  ['storm','Іонна буря','Ion Storm','#8cfff4','#3861d2','#1e225b','drone'],
  ['prism','Призма ночі','Night Prism','#c5a8ff','#7a48d6','#211849','wall'],
  ['sun','Серце зорі','Star Core','#fff2a9','#fd8d57','#642364','mix']
].map(([id,name,en,light,dawn,night,focus])=>({id,name,en,light,dawn,night,focus}));

export function sectorIndex(s){
  if(s.level) return Math.floor((s.level-1)/10);
  if(s.size && sectors[s.sector]) return s.sector;
  return (s.seed+(s.size ? 0 : Math.floor(s.peak/2000)))%sectors.length;
}
