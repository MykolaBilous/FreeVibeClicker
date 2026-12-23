import {tr,shops,places,staff,seats,genres,themes,sizes,gameName} from './catalog.js';
import {chapters} from './story.js';
import {offer,level,trainPrice,mail,briefs,trend,sizeOpen,variety,tickPower,awards} from './model.js';
import * as business from './company.js';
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
  const branches=business.unlocked(s) && !s.report?button('company',overview(s,business.totals(s))+icon('next'),'ty-wide')+
    '<h3>'+tr('Перша команда|Founding team')+'</h3>':'';
  return branches + note(info) + staff.map(([name,role,bonus],i)=>{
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
    business.unlocked(s) && tr('Компанія · продажі +|Company · sales +')+business.releaseBonus(s)+'%',
    business.unlocked(s) && s.company.markets[genre] && tr(business.markets[genre][0])+' · '+tr('продажі ×|sales ×')+business.distribution(s.company,genre),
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

export function panel(key,s,draft,ui) {
  if (business.unlocked(s)) {
    if (key==='manage') return [siteTitle(s.company),management(s,ui)];
    if (key==='markets') return [tr('Ринки|Markets'),markets(s)];
    if (Object.hasOwn(pages,key)) return [tr('Компанія|Company'),company(s,key,ui)];
  }
  switch (key) {
    case 'project':return [tr('Нова гра|New game'),project(s,draft)];
    case 'team':return [tr('Команда|Team'),team(s)];
    case 'post':return [tr(places.post),post(s)];
    case 'journal':return [tr('Щоденник|Journal'),journal(s)];
    default:return [tr(places[key]),shop(s,key)];
  }
}

const pages={company:'Офіси|Offices',market:'Купити|Buy',lab:'Наука|Research',deals:'Контракти|Contracts'};
const resourceIcons=['coin','fans','science'];
const amount=(i,n)=>icon(resourceIcons[i])+compact(n);
export const compact=n=>n<100000?n.toLocaleString():Intl.NumberFormat(document.documentElement.lang,{notation:'compact',maximumFractionDigits:1}).format(n);
export const metrics=(values,live=false)=>'<span class="ty-metrics"'+(live?' data-income':'')+'>'+
  values.map((n,i)=>'<span aria-label="'+tr(business.resources[i])+'">'+icon(resourceIcons[i])+'<span>'+compact(n)+'</span></span>').join('')+'</span>';
export const flow=rate=>metrics(rate)+' '+tr('/ хв|/ min');
export const siteTitle=(c,i=c.active)=>tr(business.buildings[c.sites[i].type].name)+' №'+(i+1);
export const payout=()=>button('payout',tr('Зібрати з усіх|Collect all')+metrics([0,0,0],true),'ty-payout');
export const overview=(s,stats)=>tr('Офіси|Offices')+' · '+(1+s.company.sites.length)+' &nbsp; '+icon('team')+compact(stats.people)+' / '+compact(stats.seats);
const choose=(action,name,current,ready=false)=>button(action,tr(name),ready?'ty-reward':'','aria-pressed="'+current+'"');
export const choices=(action,names,selected)=>'<div class="ty-options">'+names.map((name,i)=>choose(action+'-'+i,name,i===selected)).join('')+'</div>';
function purchase(action,name,price,funds) {
  return button(action,amount(0,price),'ty-buy','aria-label="'+name+' · '+price+'" '+(funds<price?'disabled':''));
}
function offices(s,ui) {
  const c=s.company,stats=business.totals(s);
  const count=c.sites.length;
  const last=Math.max(0,Math.ceil(count/5)-1);
  const header='<div class="ty-summary"><strong>'+overview(s,stats)+'</strong>'+
    (count?'<div>'+flow(stats.rate)+'</div>'+payout()+'<small>'+tr('З усіх філій · до 24 год за час відсутності|All branches · up to 24 hours away')+'</small>':
      '<p>'+tr('Відкрий першу філію. Вона зароблятиме, навіть коли тебе немає.|Open a branch. It earns even while you’re away.')+'</p>')+
    '</div><div class="ty-expansion">'+button('market',icon('company')+tr('Купити офіс|Buy office'),'ty-main')+
    button('markets',icon('city')+tr('Ринки|Markets'))+'</div>';
  const hub=item(tr(shops.office[3][0]),tr('Головна студія · 6/6|Main studio · 6/6'),thumb('rooms',3),
    button('room',tr('Увійти|Visit'),'ty-buy'));
  const list=c.sites.slice(ui.page*5,ui.page*5+5).map((o,j)=>{
    const i=ui.page*5+j;
    const label=siteTitle(c,i);
    return '<button data-act="visit-'+i+'" class="ty-site">'+icon('company')+
      '<span><strong>'+label+'</strong><small>'+tr('Місця|Seats')+' '+business.people(o)+'/'+business.capacity(o)+
      ' · '+tr('Поверхи|Floors')+' '+o.floors+'</small><small>'+flow(business.rates(s,o))+'</small></span>'+icon('next')+'</button>';
  }).join('');
  const pager=last?'<div class="ty-line">'+button('page-'+(ui.page-1),icon('back'),'',
    ui.page?'':'disabled')+(ui.page+1)+' / '+(last+1)+button('page-'+(ui.page+1),icon('next'),'',
    ui.page===last?'disabled':'')+'</div>':'';
  return header+'<h3>'+tr('Мої офіси|My offices')+'</h3>'+list+pager+hub+
    button('team',icon('team')+tr('Перша команда|Founding team'),'ty-wide');
}
function market(s) {
  return note(tr('У ціну входять перший поверх і один розробник. Усі придбані офіси залишаються твоїми.|Includes one floor and one developer. You keep every office you buy.'))+
    business.buildings.map(({name},i)=>{
      const price=business.officePrice(s.company,i);
      const desc=business.perFloor(i)+' '+tr('місць на поверх|seats per floor')+'<br>'+tr(business.resources[i])+' +50%';
      return item(tr(name),desc,'<span class="ty-window ty-window-'+i+'"></span>',purchase('acquire-'+i,tr(name),price,s.coins),
        price>s.coins?small(tr('Бракує монет|Coins needed')+' · '+compact(price-s.coins)):'');
    }).join('')+button('project',icon('project')+tr('Розробити гру|Make a game'),'ty-wide');
}
function markets(s) {
  const staff=business.totals(s).people;
  return note(icon('team')+compact(staff)+' · '+amount(1,s.fans)+'<br>'+
    tr('Відкривай ринки збуту й підвищуй їхній рівень. Множник діє на наступні релізи вказаного жанру, бонус — на всі філії.|Open markets and upgrade them. The multiplier applies to new releases in that genre. The bonus applies to all branches.'))+
    business.markets.map((_,i)=>{
      const {name,level,people,fans,price,next,bonus,ready}=business.marketOffer(s,i,staff);
      const target=icon('team')+compact(people)+' · '+amount(1,fans);
      const desc=tr(genres[i])+' ×'+next+'<br>'+tr(business.resources[i%3])+' +'+bonus+'%';
      return item(tr(name)+' · '+tr('Рів. |Lv. ')+(level+1),desc,icon('city'),
        purchase('distribute-'+i,tr(name),price,ready?s.coins:0),ready?'':small(tr('Потрібно|Requires')+' '+target+' · '+amount(0,price)));
    }).join('')+button('company',tr('До компанії|Back to company'),'ty-wide');
}
function lab(s) {
  const c=s.company;
  const bonuses=['+20% монет від офісів|+20% branch income','+25% фанів від офісів|+25% branch fans',
    '+25% продажів ігор і +10% науки|+25% game sales and +10% research'];
  return note(amount(2,c.science)+' · '+tr('Наймай дослідників і забирай бали з доходом філій. Кожен рівень діє в усій компанії.|Hire researchers and collect points with branch income. Each level benefits the whole company.'))+
    business.technologies.map((name,i)=>{
      const price=business.techPrice(c,i);
      return item(tr(name)+' · '+c.tech[i],tr(bonuses[i]),icon(['hardware','fans','software'][i]),
        button('research-'+i,amount(2,price),'ty-buy',c.science>=price?'':'disabled'));
    }).join('')+note(tr('Бонус від фанів до доходу офісів|Fan bonus to branch income')+' +'+business.audienceBonus(s.fans)+'%<br>'+
      tr('Бонус компанії до продажів ігор|Company bonus to game sales')+' +'+business.releaseBonus(s)+'%');
}
function deals(s) {
  return '<h3>'+tr('Раунд|Round')+' '+(s.company.round+1)+'</h3>'+
    note(tr('Забери одну нагороду. Після цього всі три контракти зміняться, а відлік почнеться знову.|Claim one reward. All three contracts will change and progress will start over.'))+
    business.contracts(s).map(({resource,genre,target,current,prize,amount:n},i)=>{
      const name=genre==null?tr('Збери з філій|Collect from branches')+' '+amount(resource,target):
        tr('Релізи|Launches')+' · '+tr(genres[genre]);
      return item(name,compact(Math.min(current,target))+' / '+compact(target),icon(genre==null?'post':'project'),
        button('deal-'+i,'+'+amount(prize,n),'ty-buy',current>=target?'':'disabled'),
        '<progress value="'+Math.min(current,target)+'" max="'+target+'"></progress>');
    }).join('')+button('project',tr('Розробити гру|Make a game'),'ty-wide');
}
function company(s,key,ui) {
  const ready=business.contracts(s).some(d=>d.current>=d.target);
  const tabs=Object.entries(pages).map(([id,name])=>choose(id,name,key===id,ready && id==='deals')).join('');
  return '<div class="ty-options ty-pages">'+tabs+'</div>'+({company:offices,market,lab,deals})[key](s,ui);
}

function management(s,ui) {
  const c=s.company,o=c.sites[c.active],free=business.freeSeats(o);
  const summary='<div class="ty-summary"><strong>'+tr('Місця|Seats')+' '+business.people(o)+' / '+business.capacity(o)+
    '</strong><div>'+flow(business.rates(s,o))+'</div></div>';
  const focus='<h3>'+tr('Пріоритет · +50%|Focus · +50%')+'</h3>'+choices('focus',business.resources,o.focus);
  const expansion=item(tr('Новий поверх|New floor'),'+'+business.perFloor(o.type)+' '+tr('місць|seats'),icon('company'),
    purchase('expand',tr('Новий поверх|New floor'),business.floorPrice(o),s.coins));
  const hire=free?choices('batch',['×1','×5',tr('Усі місця|Fill')],ui.batch)+
    business.roles.map(({name,sprite},i)=>{
      const n=Math.min([1,5,free][ui.batch],free);
      const price=business.hirePrice(o,i,n);
      const crew=o.crew.slice();
      crew[i]+=n;
      const before=business.rates(s,o);
      const gain=business.rates(s,{...o,crew}).map((value,k)=>value-before[k]);
      return item(tr(name)+' · '+o.crew[i],'+'+flow(gain),thumb('cast',sprite),
        button('hire-'+i,'+'+n+'<br>'+amount(0,price),'ty-buy','aria-label="'+tr(name)+' +'+n+' · '+price+'" '+(s.coins<price?'disabled':'')));
    }).join('') : note(tr('Місця зайняті. Купи ще поверх або відкрий інший офіс.|Full office. Add a floor or open another office.'));
  return summary+focus+'<h3>'+tr('Найм|Recruitment')+'</h3>'+hire+
    '<h3>'+tr('Розвиток|Expansion')+'</h3>'+expansion+
    item(tr('Обладнання|Equipment')+' · '+o.gear,tr('+15% до всіх показників філії|+15% to all branch outputs'),icon('hardware'),
      purchase('upgrade',tr('Обладнання|Equipment'),business.gearPrice(o),s.coins))+
    button('company',icon('company')+tr('Усі офіси|All offices'),'ty-wide');
}
