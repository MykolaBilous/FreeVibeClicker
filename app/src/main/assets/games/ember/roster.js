import {currentStage,lastOpenLevel} from '../../shared/campaign.js';
import {label} from './catalog.js';
import {assignment,availableHero,freeOptions,heroes,heroById} from './heroes.js';
import {canResume} from './model.js';
import {bossForm} from './horde.js';
import {maps} from './terrain.js';
import {landscapeIcon} from './outcrops.js';
import {icons,iconIndex,landmarks,portraits,runeArt,runeIndex} from './sprites.js';
import {names} from './markup.js';

const titles={
  hunter:label('Ярко','Yarko'),dancer:label('Рута','Ruta'),monk:label('Азар','Azar'),
  storm:label('Іскра','Iskra'),smith:label('Борин','Boryn'),queen:label('Сніжана','Snizhana')
};
const places={
  wood:label('Праліс','Wildwood'),ruins:label('Руїни','Ruins'),frost:label('Льодовик','Glacier'),
  forge:label('Вулкан','Volcano'),fen:label('Болото','Marsh'),crypt:label('Склеп','Crypt'),
  dunes:label('Дюни','Dunes'),reef:label('Риф','Reef'),
  open:label('Старий ліс','Old forest')
};
export const bossNames={
  demon:label('Лісовий демон','Forest demon'),queen:label('Павуча королева','Spider queen'),
  lich:label('Крижаний ліч','Frost lich'),roots:label('Прадавній велет','Ancient colossus'),
  axe:label('Вогняний кат','Blazing executioner'),king:label('Мертвий король','Undead king'),
  scorpion:label('Золотий скорпіон','Golden scorpion'),kraken:label('Кракен','Kraken')
};
const guardian=label('Бос — {name}','Boss — {name}');
const routes={
  wood:label('Маневруй між заростями.','Weave between thickets.'),
  ruins:label('Шукай брами у стінах.','Find gates in the walls.'),
  frost:label('Оминай крижані гряди.','Skirt the ice ridges.'),
  forge:label('Шукай проходи між брилами.','Find gaps in the lava beds.'),
  fen:label('Петляй між трясовинами.','Follow winding paths between bogs.'),
  crypt:label('Шукай виходи з кілець.','Find a way out of each ring.'),
  dunes:label('Обходь бархани по дузі.','Circle the crescent dunes.'),
  reef:label('Петляй між коралами.','Weave through the coral.')
};
const next=label('Рівень {n} відкриє героя у вільному забігу','Reach level {n} to unlock this hero in free runs');
const upNext=label('Далі · {hero}','Next · {hero}');
const unlocked=label('Новий герой у вільному забігу — {hero} · {weapon}','New free run hero — {hero} · {weapon}');
const icon=svg=>`<svg aria-hidden="true" viewBox="0 0 100 100">${svg}</svg>`;
const weaponIcon=id=>icon(id in runeIndex?runeArt.icon(runeIndex[id]):icons.icon(iconIndex[id]));

export const freeFields=`
  <div id="ember-party" class="ember-picker" role="group" aria-labelledby="ember-heroes">
    <h3 id="ember-heroes">${label('Герой і зброя','Hero and weapon')}</h3>
    <small id="ember-unlock-tip">${label('Дійди до вказаного рівня кампанії, щоб відкрити героя.','Reach the campaign level shown to unlock each hero.')}</small>
    <div>${heroes.map(({id,level,weapon})=>`
      <button type="button" data-hero="${id}">
        ${icon(portraits[id])}<span class="ember-weapon">${weaponIcon(weapon)}</span>
        <b>${titles[id]}</b><small>${names[weapon]}</small>
        <span class="ember-locked"><i class="lock-icon" aria-hidden="true"></i>${level}</span>
      </button>`).join('')}</div>
  </div>
  <div id="ember-lands" class="ember-picker" role="group" aria-labelledby="ember-maps">
    <h3 id="ember-maps">${label('Мапа','Map')}</h3>
    <small id="ember-route" aria-live="polite"></small>
    <div>${maps.map((map,i)=>`
      <button type="button" data-map="${map}">${icon(landscapeIcon(landmarks,map,i))}${places[map]}</button>`).join('')}</div>
  </div>
  <p id="free-description">${label('Бийся до поразки. Бос приходить кожні 10 хвилин.','Fight until you fall. A boss arrives every 10 minutes.')}</p>`;

export function readFreeOptions(root){
  return {
    hero:root.querySelector('#ember-party [aria-pressed=true]').dataset.hero,
    map:root.querySelector('#ember-lands [aria-pressed=true]').dataset.map
  };
}

export function loadout(s,t){
  return [titles[s.hero],names[heroById.get(s.hero).weapon],places[s.map]].map(key=>t(key)).join(' · ');
}

export function bindRoster({get,campaign},t){
  const {completed}=campaign,selection=freeOptions(campaign.free,completed);
  const stage=currentStage(completed);
  function previewStage(level){
    const saved=campaign.boards[level];
    return canResume(saved) ? saved : assignment(level);
  }
  const active=previewStage(stage);
  const upcoming=stage<lastOpenLevel ? previewStage(stage+1).hero : null;
  const showNext=upcoming && upcoming!==active.hero;
  const preview=document.createElement('div');
  preview.className='ember-preview';
  preview.innerHTML=icon(portraits[active.hero])+'<span><b></b><small></small><small></small></span>'+
    (showNext ? '<span class="ember-next">'+icon(portraits[upcoming])+'<small></small></span>' :
      icon(landscapeIcon(landmarks,active.map,maps.indexOf(active.map))));
  get('game-description').after(preview);
  const party=get('ember-party').querySelectorAll('button');
  const lands=get('ember-lands').querySelectorAll('button');
  for(const button of party){
    const id=button.dataset.hero;
    button.disabled=!availableHero(id,completed);
    button.onclick=()=>{selection.hero=id;refresh();};
  }
  for(const button of lands) button.onclick=()=>{selection.map=button.dataset.map;refresh();};
  const bossText=board=>t(guardian,{name:t(bossNames[bossForm(board)])});
  function refresh(){
    const h=heroById.get(active.hero);
    preview.querySelector('b').textContent=t(titles[h.id])+' · '+t(names[h.weapon]);
    preview.querySelector('small').textContent=t('Рівень {level}',{level:stage})+' · '+t(places[active.map]);
    preview.querySelector('small + small').textContent=bossText(active);
    if(showNext) preview.querySelector('.ember-next small').textContent=t(upNext,{hero:t(titles[upcoming])});
    get('ember-unlock-tip').hidden=availableHero(heroes.at(-1).id,completed);
    for(const button of party){
      const {id,weapon,level}=heroById.get(button.dataset.hero);
      button.setAttribute('aria-pressed',String(id===selection.hero));
      if(button.disabled) button.setAttribute('aria-label',[t(titles[id]),t(names[weapon]),t(next,{n:level})].join('. '));
    }
    for(const button of lands) button.setAttribute('aria-pressed',String(button.dataset.map===selection.map));
    get('ember-route').textContent=bossText(selection)+' · '+t(routes[selection.map]);
  }
  refresh();
  return refresh;
}

export function unlockNotice(completed,t){
  const hero=heroes.find(h=>h.level===completed+1);
  return hero && t(unlocked,{hero:t(titles[hero.id]),weapon:t(names[hero.weapon])});
}
