export const endTime=Date.UTC(2027,2,1);
export const levelXP=30, maxTier=30;

// Décor SKU 9 is bit zero. Keep the three original shop items first.
export const decorations=[
  {id:'tree',name:'Святкова ялинка|Christmas tree',art:6,price:12},
  {id:'snowman',name:'Сніговик|Snowman',art:7,price:18},
  {id:'sleigh',name:'Сани Санти|Santa’s sleigh',art:8,price:30},
  {id:'lantern',name:'Зимовий ліхтар|Winter lantern',art:10,gift:'f5'},
  {id:'globe',name:'Маяк у снігу|Snow globe lighthouse',art:11,gift:'f15'},
  {id:'cocoa',name:'Кіоск какао|Cocoa stand',art:12,gift:'p20'}
].map((item,i)=>({...item,sku:9+i,bit:1<<i}));
export const pip={id:'pip',name:'Піп|Pip',art:9,gift:'f30'};
export const exclusives=[...decorations.filter(d=>d.gift),pip];
export const shop=[...decorations.filter(d=>d.price),{id:'gold',art:3,price:5,coins:500}];
export const hasPip=s=>s.winter?.season===1 && Array.isArray(s.winter.claimed) && s.winter.claimed.includes(pip.gift);

function branchStaff(s) {
  if (!Array.isArray(s.company?.sites)) return 0;
  let staff=0;
  for (const site of s.company.sites) {
    if (Array.isArray(site?.crew)) for (const n of site.crew) {
      if (Number.isSafeInteger(n) && n>0) staff+=n;
    }
  }
  return staff;
}
export const multiplier=s=>s.finale?10+branchStaff(s):([1,2,3].includes(s.office)?1+s.office:1);
export const winCoins=s=>50*multiplier(s);

export const companyMissions=[
  {id:'branches',goal:1,flakes:5,coins:300,xp:30,art:10},
  {id:'staff',goal:10,flakes:10,coins:600,xp:60,art:9},
  {id:'deals',goal:1,flakes:8,coins:450,xp:60,art:11}
].map(m=>({...m,count:w=>w[m.id]??0}));

// Give XP only when a threshold is crossed, including on first import.
// The other rewards can still be claimed after the season ends.
export function recordCompany(s,now=Date.now()) {
  if (!s.finale || now>=endTime) return false;
  const progress={branches:s.company?.sites?.length??0,staff:branchStaff(s),deals:s.company?.round??0};
  if (!progress.branches && !progress.deals) return false;
  const w=s.winter??={};
  w.season??=1;
  if (w.season!==1) return false;
  let changed=false;
  for (const m of companyMissions) {
    const n=Math.min(m.goal,progress[m.id]);
    if (m.count(w)>=n) continue;
    w[m.id]=n;
    if (n===m.goal) w.xp=Math.min(maxTier*levelXP,(w.xp??0)+m.xp);
    changed=true;
  }
  return changed;
}
