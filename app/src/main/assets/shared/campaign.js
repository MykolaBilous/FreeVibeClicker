// Every game uses the same campaign length. Games may gate later levels.
export const campaignLength = 100;

export function campaignStage(level, sizes) {
  if (!Number.isInteger(level) || level < 1 || level > campaignLength) throw new RangeError('Invalid level');
  return sizes[Math.floor((level-1)*sizes.length/campaignLength)];
}
