export const campaignLength=100;
export const lastOpenLevel=84;
export const maxOpenSize=40;
export const levelOpen=level=>Number.isInteger(level) && level>=1 && level<=lastOpenLevel;
export const currentStage=completed=>Math.min(lastOpenLevel,completed+1);

// The boundary is inclusive for cube dimensions, exclusive for shelf counts.
export function sizeRange(sizes,limit=maxOpenSize) {
  const open=sizes.filter(size=>size<=limit);
  return {open,locked:sizes.slice(open.length),allows:size=>open.includes(size)};
}

export function campaignStage(level,range) {
  if (!Number.isInteger(level) || level<1 || level>campaignLength) throw new RangeError('Invalid level');
  if(levelOpen(level)) return range.stage?.(level) ?? range.open[Math.floor((level-1)*range.open.length/lastOpenLevel)];
  return range.locked[Math.floor((level-lastOpenLevel-1)*range.locked.length/(campaignLength-lastOpenLevel))];
}

export function campaignBoard(model,level) {
  const seed=(model.baseSeed+Math.imul(level,2654435761))>>>0;
  return model.create(campaignStage(level,model.range),seed,level);
}
