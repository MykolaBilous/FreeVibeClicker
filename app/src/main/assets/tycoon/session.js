import {bindTabs} from '../shared/preferences.js';
import {showDialog} from '../shared/dialogs.js';
import {typewriter} from '../shared/typewriter.js';
import {createStage} from './art.js';
import {button,icon,markup,nav} from './markup.js';
import {tr,places,shops,staff,seats,events,gameName,phases,prompts} from './catalog.js';
import {panel,coins} from './panels.js';
import {chapters,lineAt,direction} from './story.js';
import * as game from './model.js';

export {preload} from './art.js';
const get=id=>document.getElementById(id);
const main=(action,label)=>button(action,label+icon('next'),'ty-main');
const headerButton=(action,key,label)=>button(action,icon(key),'ty-round','aria-label="'+tr(label)+'"');
const title=index=>tr('Розділ |Chapter ')+(index+1)+' · '+tr(chapters[index][0]);

function goal(s) {
  const [,kind,index]=chapters[s.chapter];
  if (!kind) return {action:'project',text:tr('Історію завершено. Студія твоя!|Story complete. The studio is yours!'),cta:tr('Нова гра|New game')};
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
  const label=last?(chapter===chapters.length-1?'Далі грати|Keep playing':'До студії|To studio'):'Далі|Next';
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

export function createSession({root,storage,exit,audio,haptics,settings,openSettings,pause},entry) {
  const s=game.restore(storage.read());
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
    get('ty-nav').innerHTML=Object.entries(nav).map(([id,label])=>button(id,icon(id)+tr(label))).join('');
    get('controls-title').textContent=tr('Керування|Controls');
    for (const el of root.querySelectorAll('[data-close]')) el.setAttribute('aria-label',tr('Закрити|Close'));
    guide();
  }

  function show(key,keep=false) {
    const dialog=get('ty-panel');
    const body=get('ty-list');
    const scroll=keep?body.scrollTop:0;
    modal=key;
    const [name,content]=panel(key,s,draft);
    get('ty-title').textContent=name;
    get('ty-funds').innerHTML=coins(s.coins);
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
  function syncWork() {
    typing?.pause(paused || !!root.querySelector('dialog[open]'));
    const working=!paused && !map && !replay && s.line<0 && !s.report && s.team && s.project &&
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
    const p=s.project;
    const playing=!!(!scene && !map && p && p.phase<3 && !game.deciding(p));
    const locked=!!(scene || s.report);
    const board=get('tycoon-game');
    board.dataset.view=scene?'scene':map?'map':s.report?'report':'room';
    get('ty-nav').hidden=locked;
    get('ty-nav').querySelector('[data-act=journal]').classList.toggle('ty-reward',game.awards(s).some(a=>a.earned && !a.paid));
    for(const btn of get('ty-nav').children) btn.setAttribute('aria-pressed',btn.dataset.act===(map?'city':p?'project':'room'));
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
    } else if (p) {
      heading.textContent=gameName(p)+(playing?' · '+tr(phases[p.phase]):'');
      card.innerHTML=production(s);
    } else {
      heading.textContent=tr(shops.office[s.office][0])+' · '+(s.team+1)+'/'+seats[s.office];
      card.innerHTML=`<small>${title(chapter)}</small>
        <div class="ty-line"><strong>${target.text}</strong>${main(target.action,target.cta)}</div>
        ${target.hint?'<small>'+target.hint+'</small>':''}`;
    }
    const equip=get('ty-equip');
    equip.hidden=!!(locked||map||p);
    if(!equip.hidden) equip.innerHTML=button('hardware',icon('hardware')+tr(shops.hardware[s.hardware][0]))+
      button('software',icon('software')+tr(shops.software[s.software][0]));
    canvas.setAttribute('aria-label',map?Object.values(places).map(tr).join(', '):playing?tr(prompts[p.phase])+' · '+(p.slot+1):heading.textContent);
    stage.render({s,scene,map,playing,highlight:target.place},effect);
    syncWork();
  }

  function act(action,point) {
    if(disposed || paused) return;
    const [verb,arg,id]=action.split('-');
    if (verb==='exit') {exit();return;}
    if (verb==='settings') {openSettings();return;}
    if (verb==='help') {showDialog(get('controls-dialog'));syncWork();return;}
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
    if (verb==='room'||verb==='city') {map=verb==='city';render();return;}
    if (verb==='desk') {
      if (!s.report && !s.project) act(goal(s).action);
      return;
    }
    if (verb==='project') {
      if (s.project) {map=false;render();return;}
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
      if(entry==='team') show('team');
    },
    save,
    refreshLanguage() {
      labels();render();if(modal) show(modal,true);
    },
    setPaused(value) {paused=value;stage.pause(value);syncWork();},
    back() {
      if(replay) {replay=null;render();}
      else if(map) {map=false;render();}
      else exit();
      return true;
    },
    dispose() {
      disposed=true;
      typing?.stop();
      stopWork();
      stage?.dispose();
      root.onclick=null;
      for(const dialog of root.querySelectorAll('dialog[open]')) dialog.close();
    }
  };
}
