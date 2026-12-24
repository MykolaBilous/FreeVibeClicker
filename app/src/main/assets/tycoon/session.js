import {bindTabs} from '../shared/preferences.js';
import {showDialog} from '../shared/dialogs.js';
import {typewriter} from '../shared/typewriter.js';
import {createStage} from './art.js';
import {button,icon,markup,nav} from './markup.js';
import {tr,places,shops,staff,seats,events,gameName,phases,prompts} from './catalog.js';
import {panel,roomCounts,coins,siteTitle,floorState,flow,payout,choices,compact} from './panels.js';
import * as business from './company.js';
import * as inv from './inventory.js';
import {pieces,editPrice,saveLayout} from './room.js';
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
  if (kind==='hardware' && !inv.studio(s).desks) return {place:'hardware',action:'city',text:tr('Купи робоче місце|Buy a workstation')+' '+coins(inv.starterDesk),cta:tr('На мапу|Open map')};
  if (kind==='office' && !s.depot.movers) return {place:'office',action:s.coins<inv.moverPrice?'project':'office',
    text:tr('Найми вантажників|Hire movers')+' '+coins(inv.moverPrice),cta:tr(s.coins<inv.moverPrice?'Нова гра|New game':'Найняти|Hire')};
  if (kind==='team' && inv.studio(s).pc.length<index+1 && seats[s.office]>index) {
    const desk=inv.studio(s).desks<index+1;
    const price=desk?inv.deskPrice:inv.itemPrice(1);
    return {action:s.coins<price?'project':'team',text:tr(desk?'Купи робоче місце|Buy a workstation':'Встанови комп’ютер|Install a computer')+' '+coins(price),
      cta:tr(s.coins<price?'Нова гра|New game':'Команда|Team')};
  }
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
  if (edit.design || !edit.items.length) {
    return (edit.items.length?button('design',tr('До предметів|Back to items'),'ty-link'):'')+
      '<small>'+tr('Планування й колір усіх поверхів|Layout and color on all floors')+'</small>'+
      choices('plan',['Ряди|Rows','Пари|Pairs','Зигзаг|Zigzag'],edit.plan)+
      choices('color',['Мед|Honey','М’ята|Mint','Сутінки|Dusk'],edit.color);
  }
  const item=edit.items[edit.index];
  const hint=edit.blocked?'Тут зайнято. Обери вільне місце.|Occupied. Pick an empty spot.':
    'Перетягни предмет або торкнися підлоги.|Drag the item or tap the floor.';
  return '<div class="ty-line ty-picker">'+button('prev',icon('back'),'','aria-label="'+tr('Попередній предмет|Previous item')+'"')+
    '<strong>'+tr(item.name)+' · '+(edit.index+1)+'/'+edit.items.length+'</strong>'+
    button('nextItem',icon('next'),'','aria-label="'+tr('Наступний предмет|Next item')+'"')+'</div>'+
    '<small>'+tr(hint)+'</small><div class="ty-line ty-edit-actions">'+
    button('flip',tr('Обернути|Flip'))+
    (item.helper?'':button('pack',tr('На склад|Store'),'',edit.changed?'disabled':''))+
    (item.id===9 && !item.branch?button('toggle',tr(item.hidden?'Показати|Show':'Сховати|Hide')):'')+
    (item.branch?button('design',tr('Стиль|Style'),' ',edit.changed?'disabled':''):'')+
    button('reset',tr('Скинути|Reset'))+'</div>';
}

function businessCard(s,branch) {
  if (branch) {
    const {hint,step,full}=floorState(s);
    const next=full?'Керувати|Manage':['Облаштувати|Set up','Додати ПК|Add PC','Найняти|Hire'][step];
    return '<div class="ty-line"><strong>'+hint+'</strong>'+main('manage',tr(next))+'</div>'+
      '<div class="ty-line ty-income"><small>'+tr('Вся філія|Branch total')+'</small><span>'+flow(business.rates(s,branch))+'</span></div>'+payout();
  }
  const first=!s.company.sites.length;
  return '<div class="ty-line"><strong>'+tr('Головна студія|Main studio')+'</strong>'+main('project',tr('Нова гра|New game'))+'</div>'+
    (first?button('market',icon('company')+tr('Відкрити першу філію|Open your first branch'),'ty-soft'):
      '<div class="ty-line ty-collect">'+payout()+main('company',tr('Філії|Branches'))+'</div>');
}

export function createSession({root,storage,exit,audio,haptics,settings,openSettings,pause},entry) {
  const s=game.restore(storage.read());
  const c=s.company,ui={page:0,batch:0,stock:0,lot:0};
  let editor=null,incomeTimer,selectGuide;
  const current=()=>business.unlocked(s)?c.sites[c.active]:null;
  let map=false,replay=null,modal='',timer,stage,typing,paused=pause.paused,disposed=false;
  let draft={genre:game.trend(s),theme:0,size:0};
  const save=()=>storage.write(s);
  function guide() {
    get('ty-guide').innerHTML=markup.controls();
    selectGuide=bindTabs(get('ty-guide').querySelector('[role=tablist]'));
    selectGuide('0');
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
    const working=!paused && !editor && !map && !replay && !current() && c.studio<0 && s.line<0 && !s.report && game.tickPower(s) && s.project &&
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
    const visiting=!scene && !map && !s.report && c.studio>=0;
    const index=visiting?c.studio:s.office;
    const p=visiting?null:s.project;
    const playing=!!(!branch && !scene && !map && !editor && p && p.phase<3 && !game.deciding(p));
    const locked=!!(scene || s.report || editor);
    const board=get('tycoon-game');
    board.dataset.view=scene?'scene':map?'map':s.report?'report':editor?'edit':branch?'branch':'room';
    const bar=get('ty-nav');
    if (bar.dataset.mode!==String(free)) {
      const links=free?{room:nav.room,company:'Компанія|Company',project:nav.project,city:nav.city,journal:nav.journal}:nav;
      const menu={...links,depot:'Склад|Storage'};
      bar.innerHTML=Object.entries(menu).map(([id,label])=>button(id,icon(id)+tr(label))).join('');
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
    } else if (visiting) {
      heading.textContent=tr(shops.office[index][0]);
      card.innerHTML='<small>'+roomCounts(s)+'</small><div class="ty-line">'+button('room',tr('До студії|To studio'),'ty-soft')+main('fixtures',tr('Майно|Inventory'))+'</div>';
    } else if (branch) {
      heading.textContent=siteTitle(c)+' · '+inv.roster(branch.rooms[c.floor]).length+'/'+business.perFloor(branch.type);
      card.innerHTML=businessCard(s,branch);
    } else if (p) {
      heading.textContent=gameName(p)+(playing?' · '+tr(phases[p.phase]):'');
      card.innerHTML=production(s);
    } else {
      heading.textContent=tr(shops.office[s.office][0])+' · '+(inv.studio(s).desks?(s.team+1)+'/'+inv.studio(s).desks:tr('Без столів|No desks'));
      card.innerHTML=free?businessCard(s):`<small>${title(chapter)}</small>
        <div class="ty-line"><strong>${target.text}</strong>${main(target.action,target.cta)}</div>
        ${target.hint?'<small>'+target.hint+'</small>':''}`;
    }
    const equip=get('ty-equip');
    equip.hidden=!!(scene || s.report || map || (p && !branch && !editor && !free));
    if (editor) {
      const price=editPrice(s,editor);
      equip.innerHTML=button('cancel',tr('Скасувати|Cancel'))+button('save',tr('Зберегти|Save')+(price?' '+coins(price):''),'ty-main',s.coins<price?'disabled':'');
    } else if (!equip.hidden) {
      const edit=button('edit',icon('edit')+tr('Редагувати кімнату|Edit room'),'ty-pencil');
      if (visiting) equip.innerHTML=button('addresses',tr('Адреси|Locations'))+edit;
      else if (branch) {
        equip.innerHTML=button('lower','‹','','aria-label="'+tr('Поверх нижче|Floor below')+'" '+(!c.floor?'disabled':''))+
          '<b>'+tr('Поверх|Floor')+' '+(c.floor+1)+'/'+branch.floors+'</b>'+
          button('upper','›','','aria-label="'+tr('Поверх вище|Floor above')+'" '+(c.floor+1>=branch.floors?'disabled':''))+edit;
      } else {
        equip.innerHTML=(free?button('team',icon('team')+tr('Команда й навчання|Team & training'),'ty-team'):
          button('hardware',icon('hardware')+tr(shops.hardware[s.hardware][0]))+
          button('software',icon('software')+tr(shops.software[s.software][0])))+edit;
      }
    }
    const roomAction=!locked && !map && (branch?'manage':!p && s.software?'fixtures':'');
    const hint=get('ty-room-hint');
    hint.hidden=!roomAction;
    const roomHint=tr(branch?'Торкнися кімнати, щоб керувати поверхом|Tap the room to manage this floor':
      'Торкнися кімнати, щоб змінити інтер’єр|Tap the room to change its décor');
    if (roomAction) {
      hint.dataset.act=roomAction;
      hint.innerHTML=icon('tap')+roomHint+icon('next');
    }
    canvas.setAttribute('aria-label',map?Object.values(places).map(tr).join(', '):playing?tr(prompts[p.phase])+' · '+(p.slot+1):heading.textContent+(roomAction?' · '+roomHint:''));
    stage.render({s,scene,map,playing,roomAction,highlight:target.place,branch:branch && (editor?{...branch,plan:editor.plan,color:editor.color}:branch),floor:c.floor,editor,index},effect);
    syncWork();
  }

  function editRoom(verb,index) {
    const office=current();
    function objects(reset=false) {
      return pieces(s,{office:office && {...office,plan:editor.plan},floor:c.floor,index:inv.activeStudio(s),reset});
    }
    if (verb==='save') {
      if (!saveLayout(s,editor)) return;
      save();audio.place();editor=null;
    } else if (verb==='cancel') editor=null;
    else if (verb==='edit') {
      if (!s.software) {show(s.hardware?'software':'hardware');return;}
      if (!s.depot.movers) {show('moving');return;}
      editor={index:0,changed:false,plan:office?.plan,color:office?.color};
      editor.items=objects();
      if (!editor.items.length) {
        if (!office) {editor=null;show('fixtures');return;}
        editor.design=true;
      }
    } else if (verb==='design') editor.design=!editor.design;
    else if (verb==='plan'||verb==='color') {
      editor[verb]=index;
      if (verb==='plan') editor.items=objects(index!==office.plan);
    } else {
      const {items,index:i}=editor,item=items[i];
      editor.blocked=verb==='blocked';
      if (verb==='select') editor.index=index;
      if (verb==='nextItem'||verb==='prev') editor.index=(i+items.length+(verb==='prev'?-1:1))%items.length;
      if (verb==='flip') item.flip=!item.flip;
      if (verb==='toggle') item.hidden=!item.hidden;
      if (verb==='reset') {editor.items=objects(true);editor.index=0;}
      if (['reset','toggle','flip','moved'].includes(verb)) editor.changed=true;
      if (verb==='pack') {
        ui.pack={sku:item.sku,slot:item.desk?item.id:item.id-30};
        show('pack');return;
      }
    }
    render();
  }

  function inventoryAction(verb,arg,id) {
    if (['depot','fixtures','supplies','addresses'].includes(verb)) {
      if(!s.software) {show(s.hardware?'software':'hardware');return;}
      ui.lot=0;ui.stock=modal==='depot'?1:0;
      show(verb);return;
    }
    if (verb==='studio'||verb==='destination') {
      if (verb==='studio') visit(-1,arg===s.office?-1:arg);
      else visit(arg);
      show('depot');return;
    }
    if (verb==='addrPage') {ui.page=arg;show('addresses');return;}
    if (verb==='stockMode'||verb==='lot') {
      if (verb==='lot') ui.lot=arg;
      else ui.stock=arg;
      show(modal,true);return;
    }
    const pack=verb==='dispatch'?ui.pack:null;
    if (!business.supply(s,pack?'send':verb,pack?.sku??arg,pack?1:id,pack?.slot)) return;
    save();audio.place();
    if (pack) {
      close();editor=null;ui.pack=null;render();show('depot');return;
    }
    if (modal==='moving') {close();editRoom('edit');return;}
    render();
    if (modal==='manage') ui.step=null;
    show(modal,modal!=='manage');
  }

  function visit(index,studio=-1) {
    c.studio=studio;
    if (index!==c.active) c.floor=0;
    c.active=index;
    ui.page=Math.floor(Math.max(index,0)/5);ui.batch=0;
    map=false;close();save();render();
  }

  function runCompany(verb,value) {
    if (verb==='office') verb='market';
    if (verb==='manage') {ui.step=null;ui.batch=0;}
    if (['company','manage','upgrades','market','markets','lab','deals'].includes(verb)) {show(verb);return;}
    if (verb==='visit') {visit(value);return;}
    if (verb==='page') {ui.page=value;show('company');return;}
    if (verb==='batch') {ui.batch=value;show('manage',true);return;}
    if (verb==='step') {ui.step=value;show('manage',true);return;}
    if (['lower','upper','floorDown','floorUp','goFloor'].includes(verb)) {
      const floor=verb==='goFloor'?value:c.floor+(['upper','floorUp'].includes(verb)?1:-1);
      if (!current()?.rooms[floor]) return;
      c.floor=floor;ui.step=null;ui.batch=0;
      save();render();if(modal) show(modal);return;
    }
    if (verb==='swap') {
      ui.targets=current().rooms.flatMap((r,i)=>i!==c.floor && inv.roster(r).length?[i]:[]);
      if (!ui.targets.length) return;
      ui.other=0;
      ui.here=ui.there=-1;
      show('swap');return;
    }
    if (verb==='swapDown'||verb==='swapUp') {
      ui.other+=verb==='swapUp'?1:-1;
      ui.there=-1;show('swap',true);return;
    }
    if (verb==='here'||verb==='there') {
      ui[verb]=value;
      if (ui.here===ui.there) ui[verb==='here'?'there':'here']=-1;
      show('swap',true);return;
    }
    if (verb==='exchange') {
      if (!business.exchange(s,ui.targets[ui.other],ui.here,ui.there)) return;
      save();audio.place();render();ui.step=2;show('manage');return;
    }
    const local=['hire','focus','upgrade','expand'].includes(verb);
    const n=verb==='hire'?Math.min([1,5,Infinity][ui.batch],business.freeSeats(current().rooms[c.floor])):1;
    if (!business.manage(s,verb,local?c.active:(value||0),value,n)) return;
    if (verb==='payout'||verb==='deal') audio.timeBonus();
    else audio.place();
    if (verb==='acquire') {visit(c.sites.length-1);return;}
    if (verb==='expand') {c.floor=current().floors-1;ui.batch=0;}
    if (verb==='hire'||verb==='expand') ui.step=null;
    save();render({type:'buy'});
    if (verb==='expand') show('manage');
    else if (modal) show(modal,verb!=='hire');
  }

  function act(action,point) {
    if(disposed || paused) return;
    const [verb,arg,id]=action.split('-');
    if (verb==='exit') {exit();return;}
    if (verb==='settings') {openSettings();return;}
    if (verb==='help') {selectGuide(business.unlocked(s)?'3':'0');showDialog(get('controls-dialog'));syncWork();return;}
    if (['depot','fixtures','supplies','addresses','studio','destination','addrPage',
      'stockMode','lot','rack','movers','dispatch','seat','stock','install','take','send'].includes(verb)) {
      inventoryAction(verb,Number(arg),Number(id));return;
    }
    if (editor || verb==='edit') {
      if (verb==='edit' && modal) {close();map=false;}
      editRoom(verb,Number(arg));return;
    }
    if (c.studio>=0 && ['room','project','city','team','desk'].includes(verb)) visit(-1);
    if (business.unlocked(s) && ['office','company','market','markets','distribute','lab','deals','visit','page','batch','manage',
      'lower','upper','floorDown','floorUp','goFloor','upgrades','step','swap','swapDown','swapUp','here','there','exchange',
      'acquire','hire','focus','expand','upgrade','deal','payout','research'].includes(verb)) {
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
      if (!(verb==='train'?game.train(s,arg==='pip'?arg:Number(arg)):game.collect(s))) return;
      save();audio.timeBonus();render();show(modal,true);return;
    } else if (verb==='start'||verb==='brief'||verb==='finale') {
      const brief=verb==='brief'?game.briefs(s)[Number(arg)-1]:null;
      const {genre,theme}=brief??draft;
      const size=brief?brief.order-1:verb==='finale'?3:draft.size;
      if (!game.start(s,genre,theme,size,brief?.order)) return;
      c.active=-1;c.studio=-1;c.floor=0;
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
            <button type="button" id="ty-room-hint" hidden></button>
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
      else if(current() || c.studio>=0) visit(-1);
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
