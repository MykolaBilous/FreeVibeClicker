import {tr,shops,places,staff,seats,genres,themes,sizes,gameName} from './catalog.js';
import {chapters} from './story.js';
import {offer,level,trainPrice,mail,briefs,trend,sizeOpen,variety,tickPower,awards} from './model.js';
import {button,icon} from './markup.js';

export const coins = price => icon('coin')+price.toLocaleString();
export function thumb(sheet,index) {
  const cols=sheet==='rooms'?2:3,rows=sheet==='props'?3:2;
  return `<span aria-hidden="true" class="ty-thumb ty-${sheet}" style="background-position:${100*(index%cols)/(cols-1)}% ${100*Math.floor(index/cols)/(rows-1)}%"></span>`;
}
function item(name,desc,picture,action='',foot='') {
  return `<div class="ty-item">${picture}<div><strong>${name}</strong><small>${desc}</small></div>${action}${foot}</div>`;
}
function note(text) {return '<p class="ty-note">'+text+'</p>';}
const small = text => '<small class="ty-why">'+text+'</small>';
const owned = '<span class="ty-check">✓</span>';
function product(s,kind,i,name,picture,desc) {
  const {price,available,lock,owned:bought}=offer(s,kind,i);
  let foot = '';
  if (!bought && lock) foot=small(tr(lock));
  else if (!bought && !available) foot=small(tr('Бракує монет|Coins needed')+' · '+(price-s.coins));
  const label=tr(kind==='team'?'Найняти|Hire':'Купити|Buy')+' · '+name+' · '+price;
  const buy=button('buy-'+kind+'-'+i,coins(price),'ty-buy','aria-label="'+label+'" '+(available?'':'disabled'));
  return item(name,desc,picture,bought?owned:buy,foot);
}

function shop(s,kind) {
  const decorText=['+3 до оцінки|+3 review points','+10 % до продажів|+10% sales','+20 % до фанів|+20% fans'];
  return shops[kind].map(([name],i)=>{
    if (!i && kind!=='decor') return '';
    let art,desc;
    if(kind==='hardware') {
      art=thumb('props',i);
      desc=tr('+1 за дотик|+1 per tap');
    } else if(kind==='software') {
      art=icon('software');
      desc=tr('+5 до оцінки|+5 review points');
    } else if(kind==='office') {
      art=thumb('rooms',i);
      desc=tr('Місць|Seats')+' · '+seats[i]+' · '+(i<3?tr(sizes[i]):tr('Прем’єра|Premiere'));
    } else {
      art=thumb('props',5+i);
      desc=tr(decorText[i]);
    }
    return product(s,kind,i,tr(name),art,desc);
  }).join('');
}
function team(s) {
  const count=(s.team+1)+'/'+seats[s.office];
  const info=tr('Місця|Seats')+' '+count+' · '+tr('Прогрес за 2 с|Work per 2s')+' +'+tickPower(s);
  return note(info) + staff.map(([name,role,bonus],i)=>{
    const title=tr(name)+' · '+tr(role);
    const image=thumb('cast',i);
    const value=[0,1,4,12,1,20][i]*Math.max(1,level(s,i));
    const stat=i ? '+'+value+' '+tr(bonus).toLowerCase() : tr(bonus);
    if (i>s.team) return product(s,'team',i,title,image,stat);
    const rank=i?' · '+tr('Рівень|Level')+' '+level(s,i):'';
    const train=i && level(s,i)<3 ? button('train-'+i,tr('Навчити|Train')+' '+coins(trainPrice(s,i)),'ty-train',s.coins<trainPrice(s,i)||s.line>=0||s.report?'disabled':'') : '';
    return item(title,stat+rank,image,owned,train);
  }).join('') + (s.team+1===seats[s.office] && s.office<3 ? button('office',tr('Переглянути офіси|Browse offices'),'ty-wide') : '');
}

function post(s) {
  const total=mail(s);
  const bank=note(tr('Продажі за час відсутності|Royalties')+' · '+total+'<br>'+
    tr('За кожну перемогу в каталозі студія одразу отримує 15 монет.|Each win in the game library adds 15 coins directly to your studio.'))+
    button('collect',tr('Забрати|Collect')+' '+coins(total),'ty-wide ty-main',total?'':'disabled');
  return bank + '<h3>'+tr('Замовлення|Commissions')+'</h3>'+
    note(tr('Обери замовлення замість власного задуму. Премія надійде разом із продажами.|Take a brief instead of starting your own idea. The bonus is paid at launch.'))+
    briefs(s).map(({order,genre,theme,bonus})=>{
      const info=tr(genres[genre])+' · '+tr(themes[theme]);
      const label=tr(sizes[order-1])+' · +'+bonus;
      const lock=s.project ? tr('Заверши поточну гру|Finish your current game') : !s.software ? tr('Потрібен Pixel Kit|Needs Pixel Kit') : !sizeOpen(s,order-1) ? tr('Потрібен лофт|Requires loft') : '';
      return item(info,label,icon('post'),button('brief-'+order,tr('Взяти|Take'),'ty-buy',lock?'disabled':''),lock?small(lock):'');
    }).join('');
}

function project(s,draft) {
  const {genre,theme,size}=draft;
  const group=(key,name,values,selected)=>'<h3>'+tr(name)+'</h3><div class="ty-options">'+values.map((label,i)=>{
    const locked=key==='size' && !sizeOpen(s,i);
    const hot=key==='genre' && trend(s)===i;
    return button('pick-'+key+'-'+i,(hot?icon('star'):'')+tr(label),'',
      'aria-pressed="'+(i===selected)+'" '+(locked?'disabled':''));
  }).join('')+'</div>';
  const benefits=[
    trend(s)===genre && tr('Хіт сезону · продажі +25 %|Trending · sales +25%'),
    variety(s,genre,theme) && tr('Новинка · оцінка +7|New pairing · rating +7')
  ].filter(Boolean);
  return group('genre','Жанр|Genre',genres,genre)+group('theme','Тема|Theme',themes,theme)+
    group('size','Розмір|Size',sizes.slice(0,3),size)+
    note(benefits.join('<br>')||tr('Знайоме поєднання|Familiar pairing'))+
    (s.office<2?small(tr('Більші ігри відкриваються після переїзду.|Move to unlock larger games.')):'')+
    button('start',tr('Розпочати|Start')+' · '+tr(sizes[size]),'ty-main ty-wide');
}

function journal(s) {
  const medals=awards(s);
  const pending=medals.some(a=>a.earned && !a.paid);
  const prizes=medals.map(({name,current,target,prize,paid,earned},i)=>
    item(tr(name),current+' / '+target,icon('star'),paid?owned:button('claim-'+i,coins(prize),'ty-buy',earned?'':'disabled'))).join('');
  const chaptersList=chapters.slice(0,s.chapter+1).map(([name],i)=>
    button('replay-'+i,(i+1)+'. '+tr(name)+icon('next'),'ty-replay')).reverse().join('');
  const games=s.portfolio.map(p=>item(gameName(p),tr(sizes[p.size])+' · '+p.score+'/100 · +'+(p.sales+p.bonus),icon('project'))).join('');
  return note(tr('Релізи|Releases')+' '+s.releases+' · '+tr('Замовлення|Jobs')+' '+s.orders+
    ' · '+tr('Рекорд|Best')+' '+s.best+'/100')+
    '<details id="ty-medals" '+(pending?'open':'')+'><summary>'+tr('Нагороди|Awards')+' · '+medals.filter(a=>a.earned).length+'/'+medals.length+'</summary>'+prizes+'</details>'+
    '<details open><summary>'+tr('Сценки|Scenes')+' · '+(s.chapter+1)+'/'+chapters.length+'</summary>'+chaptersList+'</details>'+
    (games?'<h3>'+tr('Останні релізи|Recent launches')+'</h3>'+games:'');
}

export function panel(key,s,draft) {
  switch (key) {
    case 'project':return [tr('Нова гра|New game'),project(s,draft)];
    case 'team':return [tr('Команда|Team'),team(s)];
    case 'post':return [tr(places.post),post(s)];
    case 'journal':return [tr('Щоденник|Journal'),journal(s)];
    default:return [tr(places[key]),shop(s,key)];
  }
}
