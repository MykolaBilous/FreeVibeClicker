import {bindTabs} from '../shared/preferences.js';
import {showDialog} from '../shared/dialogs.js';
import {typewriter} from '../shared/typewriter.js';
import {createStage} from './art.js';
import {button,icon,markup,nav} from './markup.js';
import {tr,places,shops,staff,seats,events,gameName,phases,prompts} from './catalog.js';
import {panel,coins,siteTitle,overview,flow,payout,choices,compact} from './panels.js';
import * as business from './company.js';
import {pieces,moveItem,saveLayout} from './room.js';
import {chapters,lineAt,direction} from './story.js';
import * as game from './model.js';

export {preload} from './art.js';
const get=id=>document.getElementById(id);
const main=(action,label)=>button(action,label+icon('next'),'ty-main');
const headerButton=(action,key,label)=>button(action,icon(key),'ty-round','aria-label="'+tr(label)+'"');
const title=index=>tr('Розділ |Chapter ')+(index+1)+' · '+tr(chapters[index][0]);

function goal(s) {
  const [,kind,index]=chapters[s.chapter];
  if (!kind) return {action:'project'};
  if (kind==='finale') return {action:'finale',text:tr('Створи «Світло маяка»|Make Beacon Light'),cta:tr('Почати|Start')};
  if (kind==='releases') return {action:'project',text:tr('Випусти ігри|Launch games')+' · '+s.releases+'/'+index,cta:tr('Нова гра|New game')};
  const product=game.offer(s,kind,index);
  const label=kind==='team' ? tr('Найм|Hire')+' · '+tr(staff[index][0]) : tr('Купівля|Buy')+' · '+tr(shops[kind][index][0]);
  const ready=product.available;
  return {place:kind,action:ready?'city':'project',text:label+' '+coins(product.price),
    hint:product.lock?tr(product.lock):!ready?tr('Зароби на релізі ще |Earn another ')+(product.price-s.coins):'',
    cta:ready?tr('На мапу|Open map'):tr('Нова гра|New game')};
}

function conversation(chapter,line,finale) {
  const [speaker,words]=lineAt(chapter,line,finale);
  const lines=chapters[chapter][3];
  const other=lines.slice(0,line).reverse().concat(lines.slice(line+1)).find(([id])=>id!==speaker)?.[0]??1;
  const last=line===lines.length-1;
  const label=last?(chapter===chapters.length-1?'До компанії|To company':'До студії|To studio'):'Далі|Next';
  return {speaker,other,words:tr(words),...direction(chapter,line),html:`
    <div class="ty-line"><strong>${tr(staff[speaker][0])}</strong><small>${line+1} / ${lines.length}</small></div>
    <span class="sr-only">${tr(words)}</span>
    <p aria-hidden="true" data-act="next"><span id="ty-words"></span><span id="ty-rest"></span></p><div class="ty-line">
      ${last?'':button('skip',tr('Пропустити|Skip'),'ty-link')}${main('next',tr(label))}
    </div>`};
}

function production(s) {
  const p=s.project;
  if (game.deciding(p)) {
    const [question,polish,share]=events[p.event];
    return `<strong>${tr(question)}</strong><div class="ty-decision">
      ${button('choice-1',tr(polish)+'<small>'+tr('Оцінка +9 · робота +9|Rating +9 · work +9')+'</small>')}
      ${button('choice-2',tr(share)+'<small>'+tr('Фани +60 %|Fans +60%')+'</small>')}
    </div>`;
  }
  if (p.phase===3) return `<strong>${gameName(p)}</strong><p>${tr('Тести пройдено! Гра готова.|Tests passed! The game is ready.')}</p>${main('publish',tr('Випустити|Publish'))}`;
  const cost=game.phaseCost(p);
  const color=game.swatch(p);
  const sample=p.phase===1?`<span class="ty-swatch ty-color-${color}">${['●','▲','◆'][color]}</span>`:'';
  return `<div class="ty-line"><strong>${tr(prompts[p.phase]).replace('<','&lt;')} ${sample}</strong><b>${p.progress} / ${cost}</b></div>
    <progress aria-label="${tr(phases[p.phase])}" value="${p.progress}" max="${cost}"></progress>
    <small>${tr('Дотик|Tap')} +${game.tapPower(s)} · ${tr('Команда|Team')} +${game.tickPower(s)} / 2 ${tr('с|s')} · ${p.phase+1}/3</small>`;
}

function result(p) {
  const review=p.score>=95?'«Безсонна ніч. Жодних жалів!»|“No sleep. No regrets!”':
    p.score>=80?'«Дайте ще один рівень!»|“Just one more level!”':'«Цікава ідея, чекаю на оновлення»|“Fun idea, looking forward to updates.”';
  return `<div class="ty-line"><strong>${gameName(p)}</strong><b>${icon('star')}${p.score}/100</b></div>
  <p>${tr(review)}</p><div class="ty-line"><b>+${coins(p.sales+p.bonus)} &nbsp; ${icon('fans')}+${p.fans}</b>${main('ok',tr('Далі|Next'))}</div>
  ${p.bonus?'<small>'+tr('З них за замовлення|Includes job bonus')+' +'+p.bonus+'</small>':''}`;
}

function editorCard(edit) {
  if (!edit.items) {
    return '<small>'+tr('Планування всіх поверхів|Layout on all floors')+'</small>'+
      choices('plan',['Ряди|Rows','Пари|Pairs','Зигзаг|Zigzag'],edit.plan)+
      choices('color',['Мед|Honey','М’ята|Mint','Сутінки|Dusk'],edit.color);
  }
  const item=edit.items[edit.index];
  const hide=item.id>=6 && item.id<=9;
  const hint=edit.blocked?'Тут зайнято. Обери вільне місце.|Occupied. Pick an empty spot.':
    item.hidden?'Торкнися підлоги, щоб повернути предмет.|Tap the floor to put it back.':
    'Перетягни предмет або торкнися підлоги.|Drag the item or tap the floor.';
  return '<div class="ty-line ty-picker">'+button('prev',icon('back'),'','aria-label="'+tr('Попередній предмет|Previous item')+'"')+
    '<strong>'+tr(item.name)+' · '+(edit.index+1)+'/'+edit.items.length+'</strong>'+
    button('nextItem',icon('next'),'','aria-label="'+tr('Наступний предмет|Next item')+'"')+'</div>'+
    '<small>'+tr(hint)+'</small><div class="ty-line ty-edit-actions">'+
    button('flip',tr('Віддзеркалити|Flip'))+
    (hide?button('toggle',tr(item.hidden?'Показати|Show':'Сховати|Hide')):'')+
    button('reset',tr('Скинути|Reset'))+'</div>';
}

function businessCard(s,branch) {
  const c=s.company;
  if (!c.sites.length) return '<small>'+tr('Вільна гра · 6 працівників|Free play · 6 staff')+'</small>'+
    '<strong>'+tr('Розширюй компанію або випускай власні ігри.|Grow your company or publish your own games.')+'</strong>'+
    '<div class="ty-line">'+button('project',tr('Нова гра|New game'),'ty-soft')+main('market',tr('Купити офіс|Buy office'))+'</div>';
  const stats=branch?null:business.totals(s);
  const value=branch?business.rates(s,branch):stats.rate;
  return '<strong>'+(branch?tr('У цій філії|This branch'):overview(s,stats))+'</strong>'+
    '<small>'+flow(value)+'</small><div class="ty-line ty-collect">'+payout()+
    main(branch?'manage':'company',tr(branch?'Керувати|Manage':'Офіси|Offices'))+'</div>';
}

export function createSession({root,storage,exit,audio,haptics,settings,openSettings,pause},entry) {
  const s=game.restore(storage.read());
  const c=s.company,ui={page:0,batch:0};
  let editor=null,incomeTimer;
  const current=()=>business.unlocked(s)?c.sites[c.active]:null;
  let map=false,replay=null,modal='',timer,stage,typing,paused=pause.paused,disposed=false;
  let draft={genre:game.trend(s),theme:0,size:0};
  const save=()=>storage.write(s);
  function guide() {
    get('ty-guide').innerHTML=markup.controls();
    bindTabs(get('ty-guide').querySelector('[role=tablist]'))('0');
  }

  function labels() {
    get('ty-home').innerHTML=headerButton('exit','back','До списку ігор|Back to games');
    get('ty-tools').innerHTML=headerButton('help','help','Керування|Controls')+headerButton('settings','gear','Налаштування|Settings');
    get('ty-nav').dataset.mode='';
    get('controls-title').textContent=tr('Керування|Controls');
    for (const el of root.querySelectorAll('[data-close]')) el.setAttribute('aria-label',tr('Закрити|Close'));
    guide();
  }

  function show(key,keep=false) {
    const dialog=get('ty-panel');
    const body=get('ty-list');
    const scroll=keep?body.scrollTop:0;
    modal=key;
    const [name,content]=panel(key,s,draft,ui);
    get('ty-title').textContent=name;
    get('ty-funds').innerHTML=icon('coin')+compact(s.coins);
    body.innerHTML=content;
    showDialog(dialog);
    body.scrollTop=scroll;
    syncWork();
  }
  function close() {
    get('ty-panel').close();
    modal='';
  }
  function stopWork() {clearInterval(timer);timer=null;}
  function syncIncome() {
    clearInterval(incomeTimer);
    if (paused || !business.unlocked(s) || !c.sites.length) return;
    const nodes=(root.querySelector('dialog[open]')??get('ty-card')).querySelectorAll('[data-income]');
    if (!nodes.length) return;
    const rate=business.totals(s).rate;
    function update() {
      const amounts=business.pending(c,rate);
      for (const node of nodes) {
        amounts.forEach((n,i)=>node.children[i].lastChild.textContent=compact(n));
        node.closest('button').disabled=!amounts.some(Boolean);
      }
    }
    update();
    incomeTimer=setInterval(update,1000);
  }
  function syncWork() {
    syncIncome();
    typing?.pause(paused || !!root.querySelector('dialog[open]'));
    const working=!paused && !map && !replay && !current() && s.line<0 && !s.report && s.team && s.project &&
      s.project.phase<3 && !game.deciding(s.project) && !root.querySelector('dialog[open]');
    if (!working) stopWork();
    else if (!timer) timer=setInterval(()=>{
      if (game.work(s)) {save();render();}
    },2000);
  }

  function render(effect) {
    if (disposed) return;
    const chapter=replay?.chapter??s.chapter;
    const line=replay?.line??s.line;
    const scene=line>=0 && !s.report ? conversation(chapter,line,s.finale) : null;
    const target=goal(s);
    const free=business.unlocked(s);
    const branch=!scene && !map && !s.report && current();
    const p=s.project;
    const playing=!!(!branch && !scene && !map && p && p.phase<3 && !game.deciding(p));
    const locked=!!(scene || s.report || editor);
    const board=get('tycoon-game');
    board.dataset.view=scene?'scene':map?'map':s.report?'report':editor?'edit':branch?'branch':'room';
    const bar=get('ty-nav');
    if (bar.dataset.mode!==String(free)) {
      const links=free?{room:nav.room,company:'Компанія|Company',project:nav.project,city:nav.city,journal:nav.journal}:nav;
      bar.innerHTML=Object.entries(links).map(([id,label])=>button(id,icon(id)+tr(label))).join('');
      bar.dataset.mode=String(free);
    }
    bar.hidden=locked;
    bar.querySelector('[data-act=journal]').classList.toggle('ty-reward',game.awards(s).some(a=>a.earned && !a.paid));
    if (free) bar.querySelector('[data-act=company]').classList.toggle('ty-reward',business.contracts(s).some(d=>d.current>=d.target));
    for(const btn of bar.children) btn.setAttribute('aria-pressed',btn.dataset.act===(map?'city':branch?'company':p?'project':'room'));
    get('ty-money').innerHTML=s.coins<100000?coins(s.coins):icon('coin')+Intl.NumberFormat(document.documentElement.lang,{notation:'compact'}).format(s.coins);
    get('ty-fans').innerHTML=icon('fans')+Intl.NumberFormat(document.documentElement.lang,{notation:'compact'}).format(s.fans);
    get('ty-warning').textContent=storage.failed?tr('Не вдалося зберегти прогрес|Could not save progress'):'';
    const card=get('ty-card');
    const heading=get('ty-heading');
    const canvas=get('ty-stage');
    typing?.stop();
    typing=null;
    if (scene) {
      heading.textContent=title(chapter);
      card.innerHTML=scene.html;
      typing=typewriter(get('ty-words'),get('ty-rest'),scene.words);
    } else if (s.report) {
      heading.textContent=tr('Гра вийшла!|Game launched!');
      card.innerHTML=result(s.portfolio[0]);
    } else if (map) {
      heading.textContent=tr('Бухта Ліхтарів|Lantern Bay');
      card.innerHTML='<div class="ty-line"><strong>'+(target.place?target.text:tr('Обери будівлю|Choose a building'))+'</strong>'+button('room',tr('До студії|To studio'),'ty-soft')+'</div>';
    } else if (editor) {
      heading.textContent=tr(branch?'Дизайн офісу|Office design':'Редагування кімнати|Edit room');
      card.innerHTML=editorCard(editor);
    } else if (branch) {
      heading.textContent=siteTitle(c)+' · '+business.people(branch)+'/'+business.capacity(branch);
      card.innerHTML=businessCard(s,branch);
    } else if (p) {
      heading.textContent=gameName(p)+(playing?' · '+tr(phases[p.phase]):'');
      card.innerHTML=production(s);
    } else {
      heading.textContent=tr(shops.office[s.office][0])+' · '+(s.team+1)+'/'+seats[s.office];
      card.innerHTML=free?businessCard(s):`<small>${title(chapter)}</small>
        <div class="ty-line"><strong>${target.text}</strong>${main(target.action,target.cta)}</div>
        ${target.hint?'<small>'+target.hint+'</small>':''}`;
    }
    const equip=get('ty-equip');
    equip.hidden=!!(scene || s.report || map || (p && !branch));
    if (editor) {
      equip.innerHTML=button('cancel',tr('Скасувати|Cancel'))+button('save',tr('Зберегти|Save'),'ty-main');
    } else if (!equip.hidden) {
      const edit=button('edit',icon('edit')+tr('Редагувати|Edit'),'ty-pencil');
      if (branch) {
        equip.innerHTML=button('lower','‹','','aria-label="'+tr('Поверх нижче|Floor below')+'" '+(!c.floor?'disabled':''))+
          '<b>'+tr('Поверх|Floor')+' '+(c.floor+1)+'/'+branch.floors+'</b>'+
          button('upper','›','','aria-label="'+tr('Поверх вище|Floor above')+'" '+(c.floor+1>=branch.floors?'disabled':''))+edit;
      } else {
        equip.innerHTML=(free?button('team',icon('team')+tr('Команда|Team'))+button('decor',icon('room')+tr(places.decor)):
          button('hardware',icon('hardware')+tr(shops.hardware[s.hardware][0]))+
          button('software',icon('software')+tr(shops.software[s.software][0])))+edit;
      }
    }
    canvas.setAttribute('aria-label',map?Object.values(places).map(tr).join(', '):playing?tr(prompts[p.phase])+' · '+(p.slot+1):heading.textContent);
    stage.render({s,scene,map,playing,highlight:target.place,branch:branch && (editor??branch),floor:c.floor,editor},effect);
    syncWork();
  }

  function editRoom(verb,index) {
    const office=current();
    if (verb==='save') {
      if (office) Object.assign(office,{plan:editor.plan,color:editor.color});
      else saveLayout(s,editor.items);
      save();audio.place();
      editor=null;
    } else if (verb==='cancel') editor=null;
    else if (verb==='edit' || verb==='reset') {
      editor=office?{...office}:{items:pieces(s,verb==='reset'?{}:undefined),index:0};
    } else if (office) {
      if (verb==='plan' || verb==='color') editor[verb]=index;
    } else {
      const {items,index:i}=editor,item=items[i];
      editor.blocked=verb==='blocked';
      if (verb==='select') editor.index=index;
      if (verb==='nextItem'||verb==='prev') editor.index=(i+items.length+(verb==='prev'?-1:1))%items.length;
      if (verb==='flip') item.flip=!item.flip;
      if (verb==='toggle') {
        if (item.hidden) editor.blocked=!moveItem(items,item,item.x,item.y);
        else item.hidden=true;
      }
    }
    render();
  }

  function visit(index) {
    c.active=index;c.floor=0;
    ui.page=Math.floor(Math.max(index,0)/5);ui.batch=0;
    map=false;close();save();render();
  }

  function runCompany(verb,value) {
    if (verb==='office') verb='market';
    if (['company','manage','market','markets','lab','deals'].includes(verb)) {show(verb);return;}
    if (verb==='visit') {visit(value);return;}
    if (verb==='page') {ui.page=value;show('company');return;}
    if (verb==='batch') {ui.batch=value;show('manage',true);return;}
    if (verb==='lower' || verb==='upper') {
      c.floor+=verb==='upper'?1:-1;save();render();return;
    }
    const local=['hire','focus','upgrade','expand'].includes(verb);
    const n=verb==='hire'?Math.min([1,5,Infinity][ui.batch],business.freeSeats(current())):1;
    if (!business.manage(s,verb,local?c.active:(value||0),value,n)) return;
    if (verb==='payout'||verb==='deal') audio.timeBonus();
    else audio.place();
    if (verb==='acquire') {visit(c.sites.length-1);return;}
    if (verb==='expand') c.floor=current().floors-1;
    if (verb==='hire') c.floor=Math.floor((business.people(current())-1)/business.perFloor(current().type));
    save();render({type:'buy'});
    if (modal) show(modal,true);
  }

  function act(action,point) {
    if(disposed || paused) return;
    const [verb,arg,id]=action.split('-');
    if (verb==='exit') {exit();return;}
    if (verb==='settings') {openSettings();return;}
    if (verb==='help') {showDialog(get('controls-dialog'));syncWork();return;}
    if (editor || verb==='edit') {editRoom(verb,Number(arg));return;}
    if (business.unlocked(s) && ['office','company','market','markets','distribute','lab','deals','visit','page','batch','manage',
      'lower','upper','acquire','hire','focus','expand','upgrade','deal','payout','research'].includes(verb)) {
      runCompany(verb,Number(arg));return;
    }
    if (verb==='next'||verb==='skip') {
      if (verb==='next' && typing?.finish()) return;
      if (replay) {
        if (verb==='skip'|| ++replay.line>=chapters[replay.chapter][3].length) replay=null;
      } else game.advance(s,verb==='skip');
      audio.shift();save();render({type:'talk'});
      return;
    }
    if (verb==='ok') {
      s.report=false;save();render({type:s.finale && s.line===0?'win':'talk'});return;
    }
    if (verb==='replay') {
      close();map=false;replay={chapter:Number(arg),line:0};
      render({type:'talk'});return;
    }
    if (verb==='room' && business.unlocked(s)) {visit(-1);return;}
    if (verb==='room'||verb==='city') {map=verb==='city';render();return;}
    if (verb==='desk') {
      if (!s.report && !s.project) act(goal(s).action);
      return;
    }
    if (verb==='project') {
      if (s.project) {visit(-1);return;}
      if (!s.software) {show(s.hardware?'software':'hardware');return;}
      draft={genre:game.trend(s),theme:s.releases%6,size:Math.min(2,s.office)};
      show('project');return;
    }
    if (Object.hasOwn(places,verb)||verb==='journal') {show(verb);return;}
    if (verb==='pick') {
      draft[arg]=Number(id);
      show('project',true);return;
    }
    let effect={type:'buy'};
    if (verb==='buy') {
      if (!game.buy(s,arg,Number(id))) return;
      audio.place();
    } else if (verb==='claim') {
      if (!game.claim(s,Number(arg))) return;
      save();audio.timeBonus();render();show('journal',true);
      get('ty-medals').open=true;
      return;
    } else if (verb==='train'||verb==='collect') {
      if (!(verb==='train'?game.train(s,Number(arg)):game.collect(s))) return;
      save();audio.timeBonus();render();show(modal,true);return;
    } else if (verb==='start'||verb==='brief'||verb==='finale') {
      const brief=verb==='brief'?game.briefs(s)[Number(arg)-1]:null;
      const {genre,theme}=brief??draft;
      const size=brief?brief.order-1:verb==='finale'?3:draft.size;
      if (!game.start(s,genre,theme,size,brief?.order)) return;
      c.active=-1;c.floor=0;
      audio.hint();
    } else if (verb==='choice') {
      if(!game.decide(s,Number(arg))) return;
      audio.place();
    } else if (verb==='hit') {
      const correct=Number(arg)===s.project?.slot;
      if (!game.work(s,Number(arg))) return;
      if (correct) audio.match(1+s.project.phase);
      else audio.timerTick();
      effect=correct?{type:'hit',...point}:null;
    } else if (verb==='publish') {
      if (!game.publish(s)) return;
      audio.victory();
      effect={type:'win'};
    } else return;
    if (effect && settings.vibration) haptics.pulse(verb==='hit'?10:25);
    close();map=false;
    save();render(effect);
  }

  return {
    open() {
      root.innerHTML=`
        <section id="tycoon-game">
          <header class="ty-hud"><div id="ty-home"></div><b id="ty-money"></b><b id="ty-fans"></b><div id="ty-tools"></div></header>
          <div id="ty-world">
            <h1 id="ty-heading"></h1>
            <canvas id="ty-stage" tabindex="0"></canvas>
            <div id="ty-equip"></div>
          </div>
          <section id="ty-card" aria-live="polite"></section>
          <nav id="ty-nav"></nav>
          <div id="ty-warning" role="status"></div>
        </section>
        <dialog id="ty-panel" aria-labelledby="ty-title"><div class="sheet">
          <div class="sheet-heading"><h2 id="ty-title"></h2><b id="ty-funds"></b><button data-close class="close-button"></button></div>
          <div class="sheet-body" id="ty-list"></div>
        </div></dialog>
        <dialog id="controls-dialog" aria-labelledby="controls-title"><div class="sheet">
          <div class="sheet-heading"><h2 id="controls-title"></h2><button data-close class="close-button"></button></div>
          <div id="ty-guide"></div>
        </div></dialog>`;
      get('menu').hidden=true;
      labels();
      root.onclick=event=>{
        const action=event.target.closest('[data-act]')?.dataset.act;
        if (action) act(action);
      };
      get('ty-panel').onclose=()=>{if (!disposed && !get('ty-panel').open){modal='';syncWork();}};
      get('controls-dialog').onclose=()=>{if(!disposed) syncWork();};
      stage=createStage(get('ty-stage'),act);
      audio.unlock();
      render({type:'talk'});
      ui.page=Math.floor(Math.max(c.active,0)/5);
      if(entry==='team') show('team');
    },
    save,
    refreshLanguage() {
      labels();render();if(modal) show(modal,true);
    },
    setPaused(value) {paused=value;stage.pause(value);syncWork();},
    back() {
      if(editor) {editor=null;render();}
      else if(replay) {replay=null;render();}
      else if(map) {map=false;render();}
      else if(current()) visit(-1);
      else exit();
      return true;
    },
    dispose() {
      disposed=true;
      typing?.stop();
      stopWork();
      clearInterval(incomeTimer);
      stage?.dispose();
      root.onclick=null;
      for(const dialog of root.querySelectorAll('dialog[open]')) dialog.close();
    }
  };
}
