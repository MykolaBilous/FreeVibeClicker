import {showDialog} from '../shared/dialogs.js';
import {t} from '../shared/locale.js';
import {endTime,levelXP,maxTier,missions,shop,tier,prize,available,readyMissions} from './model.js';
import {label as l,sprite,amount,balance,rewardText} from './icons.js';
import {seasonBilling} from './billing.js';

const get=id=>document.getElementById(id);
const btn=(action,text,cls='',attrs='')=>`<button type="button" data-winter="${action}" class="${cls}" ${attrs}>${text}</button>`;
const expired=()=>Date.now()>=endTime;
const titles=()=>[
  l('Ярмаркова площа','Market square'),l('Снігова гірка','Snowy hill'),l('Міст ліхтарів','Lantern bridge'),
  l('Ковзанка','Ice rink'),l('Майстерня Санти','Santa’s workshop'),l('Різдвяна ніч','Christmas night')
];
const itemName=id=>({
  tree:l('Святкова ялинка','Christmas tree'),snowman:l('Сніговик','Snowman'),
  sleigh:l('Сани Санти','Santa’s sleigh'),gold:l('75 монет для студії','75 studio coins')
})[id];
const goalName=id=>({
  stalls:l('Виграй у трьох різних іграх','Win in three different games'),
  rink:l('Здобудь 10 перемог','Win 10 rounds'),
  bridge:l('Збери 15 нових зірок','Earn 15 new stars'),
  hill:l('П’ять разів отримай по 3 зірки','Get a three-star rating five times'),
  santa:l('Здобудь 30 перемог','Win 30 rounds')
})[id];
const levelText=n=>t('Рівень {level}',{level:n});
const statusText=(taken,open)=>taken?l('Отримано','Claimed'):open?l('Забрати','Claim'):l('Закрито','Locked');
const arrow=next=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${next?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function gift(w,active,n,premium) {
  const p=prize(n,premium);
  const claimed=w.claimed.includes(p.id);
  const locked=premium&&!active;
  const ready=!claimed && tier(w)>=n && !locked;
  const flag=claimed?'✓':locked?'<i class="snow-lock"></i>':ready?'↓':'';
  const info=levelText(n)+' · '+(premium?'Premium':l('Безкоштовно','Free'))+' · '+statusText(claimed,ready);
  const content=sprite(p.art)+'<span class="snow-bundle">'+rewardText(p)+'</span>';
  const detail=premium?'':'<span class="snow-free-info">'+l('Безкоштовно','Free')+' · '+levelText(n)+'</span>';
  const css=(premium?'snow-gift':'snow-free')+(claimed?' taken':ready?' ready':'');
  return btn('gift-'+p.id,detail+content+'<b>'+flag+(premium?'':statusText(claimed,ready))+'</b>',
    css,`aria-label="${info} · ${p.coins} ${l('монет','coins')} · ${p.flakes} ${l('сніжинок','snowflakes')}" ${claimed?'disabled':''}`);
}

function track(w,active,page) {
  const last=page*5+5, levels=[last-4,last-3,last-2,last-1,last];
  const reached=tier(w);
  const heading=btn('prev',arrow(false),'snow-arrow',`aria-label="${l('Назад','Back')}" ${page?'':'disabled'}`)+
    '<strong>'+titles()[page]+' · '+(page+1)+'/6</strong>'+
    btn('next',arrow(true),'snow-arrow',`aria-label="${l('Далі','Next')}" ${last===maxTier?'disabled':''}`);
  return `<section class="snow-page">
    <div class="snow-page-head">${heading}</div>
    ${gift(w,active,last,false)}
    <div class="snow-path">${levels.map(n=>'<span class="'+(n<=reached?'reached':n===reached+1?'next':'')+'">'+n+'</span>').join('')}</div>
    <div class="snow-premium"><strong>Premium</strong><span>${active?'✓ '+l('Активний','Active'):l('Подарунок на кожному рівні','A gift every level')}</span></div>
    <div class="snow-row">${levels.map(n=>gift(w,active,n,true)).join('')}</div>
  </section>`;
}

function quests(w) {
  return '<p class="snow-note">'+l('Завдання діють у всіх іграх протягом сезону.','Complete these missions across the game library this season.')+'</p>'+
    missions.map((m,i)=>{
      const current=Math.min(m.count(w),m.goal),done=current===m.goal,taken=w.claimed.includes(m.id);
      return `<article class="snow-item">
        <i class="snow-scene" style="background-image:url(${['market','rink','bridge','hill','santa'][i]}.webp)"></i>
        <div><strong>${goalName(m.id)}</strong><small>${current} / ${m.goal} · ${amount(1,m.flakes,true)}</small>
        <progress value="${current}" max="${m.goal}"></progress></div>
        ${btn('gift-'+m.id,taken?'✓':done?l('Забрати','Claim'):current+'/'+m.goal,'',!done||taken?'disabled':'')}
      </article>`;
    }).join('');
}

function market(w) {
  return '<p class="snow-note">'+l('Сніжинки дають за нові зірки кампанії. Прикраси залишаться у студії після сезону.',
    'New campaign stars earn snowflakes. Decorations stay in your studio after the season.')+'</p>'+
    shop.map(({id,art,price},i)=>{
      const owned=w.decor & 1<<i,visible=w.displayed & 1<<i;
      return `<article class="snow-item">${sprite(art)}
        <div><strong>${itemName(id)}</strong><small>${owned?l('Придбано','Owned'):id==='gold'?l('Обмін','Exchange'):l('Декор для студії','Studio décor')}</small></div>
        ${owned?btn('toggle-'+id,visible?l('Сховати','Hide'):l('Поставити','Display')):
          btn('buy-'+id,amount(1,price),'',price>w.flakes?'disabled':'')}
      </article>`;
    }).join('');
}

export function bindPass(wallet,audio) {
  const dialog=get('winter-pass'),confirm=get('winter-confirm'),body=get('winter-body');
  let tab='track',page=0,toastTimer,dayTimer;
  const billing=seasonBilling(refresh);
  function refresh() {
    const s=wallet.read(),w=s.winter;
    const account=billing.state();
    const gifts=available(w,account.active),tasks=readyMissions(w);
    const due=gifts.length+tasks.length;
    get('pass').classList.toggle('snow-dot',due>0);
    const money=balance(s);
    get('winter-wallet').innerHTML=money+'<span>'+l('Пас','Pass')+' · '+tier(w)+'/'+maxTier+'</span>';
    get('profile-pass').innerHTML=money+'<span>'+t('Сезонний пас')+' ›</span>';
    if (!dialog.open) return;
    get('pass-balance').innerHTML=money;
    const days=Math.ceil((endTime-Date.now())/86400000);
    get('winter-banner').innerHTML=`<div><span>${l('СЕЗОН 1','SEASON 1')}</span>
      <h3>${t('Зимовий ярмарок')}</h3>
      <small>${days>0?l('Залишилося днів · ','Days left · ')+days:l('Сезон завершено','Season ended')}</small></div>`;
    const max=tier(w)===maxTier;
    get('winter-xp').innerHTML=`<strong>${levelText(tier(w))}</strong>
      <progress max="${levelXP}" value="${max?levelXP:w.xp%levelXP}"></progress>
      <small>${max?'MAX':w.xp%levelXP+' / '+levelXP+' XP'}</small>
      ${btn('info','?','snow-info','aria-label="'+l('Правила сезону','Season rules')+'"')}`;
    get('winter-tabs').innerHTML=Object.entries({track:l('Нагороди','Rewards'),quests:l('Завдання','Missions'),shop:l('Крамниця','Shop')})
      .map(([key,name])=>btn(key,name,(key==='track'&&gifts.length)||(key==='quests'&&tasks.length)?'snow-dot':'','aria-pressed="'+(tab===key)+'"')).join('');
    const scroll=body.scrollTop;
    body.innerHTML=tab==='track'?track(w,account.active,page):tab==='shop'?market(w):quests(w);
    body.scrollTop=scroll;
    const premium=account.active?'✓ Premium':'Premium';
    get('winter-actions').innerHTML=btn('premium',premium+(account.demo?' · '+l('Тест','Test'):''),'snow-gold')+
      btn('collect',l('Забрати все','Claim all')+(due?' · '+due:''),'snow-take',due?'':'disabled');
  }
  function popup(title,html,action,accept) {
    get('winter-question').textContent=title;
    get('winter-details').innerHTML=html;
    const button=get('winter-accept');
    button.textContent=action??t('Зрозуміло');
    button.onclick=()=>{ confirm.close();accept?.(); };
    showDialog(confirm);
  }
  function toast(html) {
    const el=get('winter-toast');
    el.innerHTML=wallet.failed?l('Не вдалося зберегти на пристрої','Unable to save on this device'):html;
    el.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>el.hidden=true,2200);
  }
  function claim(id) {
    const result=wallet.claim(id,billing.state().active);
    if(!result) return;
    refresh();
    audio.timeBonus();
    toast(l('Отримано','Claimed')+' '+rewardText(result));
  }
  function premium() {
    const state=billing.state();
    const desc='<p>'+l('30 преміальних подарунків. Поки підписка активна, можна забрати й нагороди за вже пройдені рівні. Отримані предмети залишаться у тебе.',
      '30 Premium gifts. Collect rewards from earlier levels while subscribed. Keep everything you claim.')+'</p>';
    if (state.demo) {
      popup(l('Тест Premium','Premium test'),desc+'<p>'+l('Тестова збірка. Оплати та автоматичного поновлення немає.','Test build. No payment or automatic renewal.')+'</p>',
        state.active?l('Вимкнути тест','End test'):l('Увімкнути тест','Enable test'),()=>billing.subscribe());
    } else if (state.active) {
      popup(l('Підписка активна','Subscription active'),desc+'<p>'+l('Перевірити термін дії можна в Google Play.','Check your expiry date in Google Play.')+'</p>');
    } else if (expired()) {
      popup('Premium',l('Цей сезон завершено.','This season has ended.'));
    } else if (state.status==='available') {
      popup('Premium',desc+'<p>'+l('Передплата на місяць без автопоновлення. Прогрес сезону до 1 березня 2027 UTC.','One month prepaid, no automatic renewal. Season progress ends March 1, 2027 UTC.')+'</p>',
        'Google Play · '+state.price,()=>billing.subscribe());
    } else {
      const message=state.status==='pending'?l('Google Play очікує підтвердження оплати.','Payment pending in Google Play.'):
        state.status==='loading'?l('З’єднання з Google Play…','Connecting to Google Play…'):
        l('Підписка недоступна. Перевір Google Play або віднови покупку.','Subscription unavailable. Check Google Play or restore your purchase.');
      popup('Premium',desc+'<p>'+message+'</p>',l('Перевірити покупку','Restore purchase'),()=>billing.refresh());
    }
  }
  function info() {
    popup(t('Зимовий ярмарок'),[
      l('Перемога в будь-якій грі дає 15 монет для студії та 10 XP пасу. Повторні перемоги теж зараховуються.',
        'Every win earns 15 studio coins and 10 pass XP. Replays count too.'),
      l('Кожна нова зірка кампанії додає сніжинку і 5 XP. За покращення з однієї до трьох зірок отримаєш дві сніжинки. Попередні зірки вже обміняно без втрати оцінок.',
        'Each new campaign star adds one snowflake and 5 XP. Improve from one to three and earn two snowflakes. Older stars have been credited without losing ratings.'),
      l('30 XP відкривають рівень. Кожен п’ятий рівень дає безкоштовний подарунок. З Premium подарунки є на кожному рівні.',
        '30 XP unlock a level. Free gifts every fifth level, Premium gifts on every level.'),
      l('Сезон триває до 1 березня 2027 року, 00:00 UTC. Після цього можна забрати відкриті нагороди та витратити сніжинки.',
        'Season ends March 1, 2027 at 00:00 UTC. You can still claim unlocked gifts and spend snowflakes afterwards.')
    ].map(s=>'<p>'+s+'</p>').join(''));
  }
  dialog.onclick=event=>{
    const action=event.target.closest('[data-winter]')?.dataset.winter;
    if(!action) return;
    get('winter-toast').hidden=true;
    const [verb,id]=action.split('-');
    if(verb==='info') return info();
    if(verb==='premium') return premium();
    if(verb==='collect') return claim('all');
    if(verb==='gift') {
      if(id.startsWith('p')&&!billing.state().active) return premium();
      const n=Number(id.slice(1));
      if(n>tier(wallet.read().winter)) return toast(l('Досягни рівня ','Reach level ')+n);
      return claim(id);
    }
    if(verb==='buy') {
      const item=shop.find(x=>x.id===id);
      popup(itemName(id),sprite(item.art)+'<p>'+l('Витратити сніжинки?','Spend snowflakes?')+' '+amount(1,item.price)+'</p>',
        l('Підтвердити','Confirm'),()=>{
          if (!wallet.purchase(id)) return;
          audio.place();refresh();
          toast(item.coins?rewardText(item):l('Уже в студії!','Now in your studio!'));
        });
      return;
    }
    if(verb==='toggle') wallet.toggle(id);
    else if (verb==='prev'||verb==='next') page+=verb==='prev'?-1:1;
    else {tab=verb;body.scrollTop=0;}
    refresh();
  };
  let start;
  body.addEventListener('touchstart',e=>{start=e.touches[0];},{passive:true});
  body.addEventListener('touchend',e=>{
    if(tab!=='track'||!start) return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    start=null;
    if(Math.abs(dx)<45 || Math.abs(dx)<2*Math.abs(dy)) return;
    page=Math.max(0,Math.min(maxTier/5-1,page+(dx<0?1:-1)));refresh();
  },{passive:true});
  function open() {
    const w=wallet.read().winter;
    const first=available(w,billing.state().active)[0]?.n??Math.min(maxTier,tier(w)+1);
    page=Math.floor((first-1)/5);
    tab='track';
    showDialog(dialog);refresh();
    body.scrollTop=0;
    billing.refresh();
    let days=Math.ceil((endTime-Date.now())/86400000);
    dayTimer=setInterval(()=>{
      const remaining=Math.ceil((endTime-Date.now())/86400000);
      if (days!==remaining) {days=remaining;refresh();}
    },60000);
  }
  for (const id of ['pass','profile-pass','winter-wallet']) get(id).onclick=open;
  dialog.onclose=()=>{
    clearInterval(dayTimer);clearTimeout(toastTimer);
    get('winter-toast').hidden=true;
    refresh();
  };
  return refresh;
}
