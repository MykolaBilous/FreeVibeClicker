import {shops, staff, seats, genres, themes, events} from './catalog.js';
import {chapters} from './story.js';
import {restoreCompany,recordLaunch,releaseBonus,distribution,unlocked,supply} from './company.js';
import {restoreDepot,studio,countGood,relocate,relocationCost,starterDesk,quote} from './inventory.js';
import {hasPip} from '../winter/catalog.js';

const valid = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const count = (n, max) => valid(n, max) ? n : 0;
const validGame = p => p && valid(p.genre, genres.length-1) && valid(p.theme, themes.length-1) &&
  valid(p.size,3) && valid(p.edition) && p.edition > 0;
const validReport = p => validGame(p) && valid(p.score,100) && valid(p.sales) && valid(p.bonus) && valid(p.fans);

export function restore(raw) {
  const s = raw ?? {};
  const chapter = count(s.chapter, chapters.length-1);
  const office = count(s.office,3);
  const team = count(s.team,seats[office]-1);
  const hardware = count(s.hardware,4);
  const software = count(s.software,hardware);
  const p = s.project;
  const project = software && validGame(p) && valid(p.phase,3) && valid(p.progress) &&
    valid(p.choice,2) && valid(p.hits) && valid(p.misses) && valid(p.event,events.length-1) &&
    valid(p.slot,2) && valid(p.order,2) ? {...p} : null;
  const portfolio = Array.isArray(s.portfolio) ? s.portfolio.filter(validReport).slice(0,24) : [];
  const state = {
    coins:valid(s.coins) ? s.coins : 120,
    fans:count(s.fans), releases:count(s.releases),
    chapter, line:s.line === -1 ? -1 : count(s.line,chapters[chapter][3].length-1),
    hardware,software,office,team,decor:count(s.decor,7),finale:count(s.finale,2),
    training:staff.map((_,i)=> i<=team ? count(s.training?.[i],2) : 0),
    portfolio,project,report:!!s.report && portfolio.length>0 && !project,
    editions:Array.from({length:genres.length*themes.length},(_,i)=>count(s.editions?.[i])),
    collected:count(s.collected),royaltyAt:count(s.royaltyAt),orders:count(s.orders),best:count(s.best,100),
    awards:count(s.awards,255),winter:s.winter,pipTraining:hasPip(s)?count(s.pipTraining,2):0,
    company:restoreCompany(s.company)
  };
  state.depot=restoreDepot(s,state);
  if (!software) state.coins=Math.max(state.coins,hardware?40:studio(state).desks?120-starterDesk:120);
  if (state.company.studio>=office) state.company.studio=-1;
  // Recover an inconsistent chapter pointer without losing purchases.
  const missing=chapters.findIndex(([,goal,n])=>!goal || state[goal]<n);
  if (state.chapter>missing) {
    state.chapter=missing;
    state.line=0;
  }
  checkGoal(state);
  return state;
}

function checkGoal(s) {
  const [,goal,n] = chapters[s.chapter];
  if (goal && s.line < 0 && s[goal] >= n) {
    s.chapter++;
    s.line = 0;
  }
}

export function advance(s,skip = false) {
  if (s.line < 0) return;
  if (skip || ++s.line >= chapters[s.chapter][3].length) {
    s.line = -1;
    checkGoal(s);
  }
}

export const level = (s,i) => i > s.team ? 0 : 1+s.training[i];
export const tapPower = s => 2+(studio(s).pc[0]??0)+level(s,4);
export const pipPower = s => hasPip(s)?2+s.pipTraining:0;
export const tickPower = s => {
  const pc=studio(s).pc.slice(1,s.team+1);
  return pipPower(s)+(pc.length?pc.length+level(s,1)+pc.reduce((n,t)=>n+t-1,0):0);
};
export const salesBoost = s => 12*level(s,3) + countGood(studio(s),6)*10;
export const fanBoost = s => 20*level(s,5) + countGood(studio(s),7)*20;
export const artBoost = s => 4*level(s,2) + countGood(studio(s),5)*3;
export const trainPrice = (s,i) => i==='pip'?1200*(1+s.pipTraining):Math.floor(staff[i][3] * (1+s.training[i]) * .75);

export function offer(s,kind,i) {
  const hire = kind === 'team', decor = kind === 'decor';
  const item = hire ? staff[i]?.slice(3) : shops[kind]?.[i]?.slice(1);
  if (!item || !valid(i) || (!decor && i === 0)) return null;
  const [base, required] = item;
  const price=base+(kind==='office'?relocationCost(s):0);
  const owned = !decor && s[kind]>=i;
  let lock = '';
  if (!owned) {
    if (!decor && s[kind]+1!==i) lock = 'Спершу попередній рівень|Get the previous tier first';
    else if (kind==='hardware' && !studio(s).desks) lock='Спочатку купи робоче місце|Buy a workstation first';
    else if (kind==='software' && s.hardware<i) lock = 'Онови техніку|Upgrade hardware';
    else if (kind!=='hardware' && kind!=='software' && !s.software) lock = 'Спершу встанови Pixel Kit|Install Pixel Kit first';
    else if (hire && seats[s.office]<=i) lock = 'Потрібен більший офіс|Move to a larger office';
    else if (hire && studio(s).pc.length<=i) lock='Купи робоче місце й комп’ютер|Buy a workstation and computer';
    else if (kind==='office' && !s.depot.movers) lock='Найми вантажників для переїзду|Hire movers to relocate';
    else if (decor) lock=quote(s,'install',5+i).reason;
    else if (s.releases<required) lock = 'Релізи '+s.releases+'/'+required+'|Releases '+s.releases+'/'+required;
  }
  if (!owned && !lock && (s.report || s.line>=0)) lock='Спочатку продовж історію|Continue the story first';
  return {owned, price, lock, available:!owned && !lock && s.coins>=price};
}

export function buy(s,kind,i) {
  if (s.line>=0 || s.report) return false;
  const item = offer(s,kind,i);
  if (!item?.available) return false;
  if (kind==='decor') return supply(s,'install',5+i);
  s.coins -= item.price;
  if (kind==='hardware') studio(s).pc[0]=i;
  if (kind==='office') relocate(s,i);
  s[kind] = i;
  checkGoal(s);
  return true;
}

export function train(s,i) {
  if (s.line>=0 || s.report) return false;
  if (i==='pip' ? !hasPip(s) || s.pipTraining>=2 : !valid(i,s.team) || !i || s.training[i]>=2) return false;
  if (s.coins<trainPrice(s,i)) return false;
  s.coins -= trainPrice(s,i);
  if (i==='pip') s.pipTraining++;
  else s.training[i]++;
  return true;
}

// The optional awards continue after the premiere. Order is part of the save.
export function awards(s) {
  const variety=s.editions.filter(Boolean).length;
  return [
    ['Перші 100 фанів|First 100 fans',s.fans,100,90],
    ['Три замовлення|Three commissions',s.orders,3,320],
    ['Збери всі меблі|Collect every furnishing',shops.decor.filter((_,i)=>s.decor & (1<<i)).length,shops.decor.length,400],
    ['Оцінка критиків|Critics’ score',s.best,100,600],
    ['Майстри своєї справи|Max out every teammate',s.training.filter(n=>n===2).length,5,1200],
    ['Двадцять релізів|Twenty releases',s.releases,20,1500],
    ['Десять тисяч фанів|Ten thousand fans',s.fans,10000,2000],
    ['Усі пари жанрів і тем|Every genre and theme pairing',variety,genres.length*themes.length,5000]
  ].map(([name,current,target,prize],i)=>({
    name,current:Math.min(current,target),target,prize,earned:current>=target,paid:!!(s.awards & (1<<i))
  }));
}

export function claim(s,i) {
  const award=awards(s)[i];
  if (!award?.earned || award.paid || s.line>=0 || s.report) return false;
  s.coins+=award.prize;
  s.awards|=1<<i;
  return true;
}

// Every launch changes the trend and refreshes the two briefs at the post office.
export const trend = s => (s.releases*5+1)%genres.length;
export function briefs(s) {
  return [1,2].map(order=>({
    order, genre:(s.releases+order*2)%genres.length,
    theme:(s.releases*3+order+Math.floor(s.releases/6))%themes.length, bonus:70*order*(1+s.office)
  }));
}
export function sizeOpen(s,i) {
  return i===3 ? s.chapter===chapters.length-2 && !s.finale : valid(i,2) && i<=s.office;
}
export const variety = (s,genre,theme) => !s.editions[genre*themes.length+theme];
export function start(s,genre,theme,size,order=0) {
  if (!s.software || s.project || s.report || s.line>=0 || !valid(genre,genres.length-1) ||
      !valid(theme,themes.length-1) || !sizeOpen(s,size) || !valid(order,2)) return false;
  const brief = briefs(s)[order-1];
  if (brief && (size===3 || brief.genre!==genre || brief.theme!==theme || size<order-1)) return false;
  if (size===3) {genre=2;theme=2;}
  const event = size===3 ? events.length-1 : (s.releases+genre+theme)%(events.length-1);
  s.project = {genre,theme,size,event,order,bonus:brief?.bonus??0,edition:1+s.editions[genre*themes.length+theme],
    phase:0,progress:0,hits:0,misses:0,choice:0,slot:(event+genre)%3};
  return true;
}

export function phaseCost(p) {
  return [12,25,44,65][p.size] + (p.phase===1 && p.choice===1 ? 9 : 0);
}
export const deciding = p => p.phase===1 && !p.choice;
export const swatch = p => (p.theme+p.hits+2*p.misses)%3;
export function decide(s,choice) {
  if (!s.project || !deciding(s.project) || ![1,2].includes(choice)) return false;
  s.project.choice=choice;
  return true;
}

// Manual matching and the team's periodic work share the same phase boundaries.
export function work(s,slot = null) {
  const p=s.project;
  if (s.line>=0 || !p || deciding(p) || p.phase===3) return false;
  if (slot===null) {
    if (!tickPower(s)) return false;
    p.progress+=tickPower(s);
  } else {
    if (!valid(slot,2)) return false;
    const hit = slot===p.slot;
    if (hit) p.hits++;
    else p.misses++;
    p.progress += hit ? tapPower(s) : 1;
    p.slot = (p.slot + 1 + ((p.hits*13+p.misses*7+p.event+p.phase)%5<2 ? 1 : 0))%3;
  }
  if (p.progress>=phaseCost(p)) {
    p.phase++;
    p.progress=0;
  }
  return true;
}

export function publish(s,now=Date.now()) {
  const p=s.project;
  if (s.line>=0 || p?.phase!==3 || !p.choice || s.report) return false;
  const quality = Math.round(12*p.hits/Math.max(1,p.hits+p.misses));
  const fresh = p.edition===1 || p.size===3;
  const score = Math.min(100, 45 + 5*s.software + artBoost(s) + quality +
    (fresh ? 7 : 0) + (p.choice===1 ? 9 : 0) + p.size*3);
  const popular = p.genre===trend(s);
  const pc=studio(s).pc;
  const sales = Math.round((310 + ((pc[0]??0)+s.software-2)*42 + Math.max(0,Math.min(s.team,pc.length-1))*52 + Math.min(220,s.fans/12))
    * [1,1.6,2.25,3][p.size] * score/80 * (1+(salesBoost(s)+(popular?25:0)+releaseBonus(s))/100)
    * (unlocked(s)?distribution(s.company,p.genre):1));
  const bonus = p.order ? count(p.bonus,560) : 0;
  const fans = Math.round(score*(1+p.size)*.6*(1+(fanBoost(s)+(p.choice===2?60:0))/100));
  s.portfolio.unshift({...p,score,sales,bonus,fans,popular,fresh});
  s.portfolio.length=Math.min(24,s.portfolio.length);
  if (!s.releases) s.royaltyAt=now;
  recordLaunch(s,p.genre,now);
  s.releases++;
  s.coins+=sales+bonus;
  s.fans+=fans;
  s.best=Math.max(score,s.best);
  if (bonus) s.orders++;
  if (p.size===3) s.finale=p.choice;
  else s.editions[p.genre*themes.length+p.theme]++;
  s.project=null;
  s.report=true;
  checkGoal(s);
  return true;
}

// Back-catalogue royalties accrue in complete minutes, capped at eight hours.
// Game wins go straight to the budget through the shared wallet.
export function mail(s,now=Date.now()) {
  const minutes=s.royaltyAt ? Math.min(480,Math.max(0,Math.floor((now-s.royaltyAt)/60000))) : 0;
  const royalties=minutes*Math.min(10,s.releases);
  return royalties;
}
export function collect(s,now=Date.now()) {
  const royalties=mail(s,now);
  if (!royalties || s.line>=0 || s.report) return false;
  s.coins+=royalties;
  s.royaltyAt=now-(now-s.royaltyAt)%60000;
  return true;
}
