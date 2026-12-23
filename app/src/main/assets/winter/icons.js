import {language} from '../shared/locale.js';

export const label=(uk,en)=>language==='uk'?uk:en;
const positions=['0 0','50% 0','100% 0','0 50%','50% 50%','100% 50%','0 97%','48% 98%','100% 100%'];
export const sprite=i=>`<i aria-hidden="true" class="snow-icon snow-icon-${i}" style="background-position:${positions[i]}"></i>`;
export function amount(i,value,plus=false) {
  const unit=i?label('Сніжинки','Snowflakes'):label('Монети','Coins');
  const full=value.toLocaleString(language);
  const short=value<100000?full:Intl.NumberFormat(language,{notation:'compact'}).format(value);
  return `<span class="snow-value" title="${unit} · ${full}">${sprite(i)}<span class="sr-only">${unit} </span>${plus?'+':''}${short}</span>`;
}
export const balance=s=>amount(0,s.coins)+amount(1,s.winter.flakes);
export const rewardText=({coins,flakes,xp})=>
  (coins?amount(0,coins,true):'')+(flakes?amount(1,flakes,true):'')+(xp?`<b>+${xp} XP</b>`:'');
