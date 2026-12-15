// Each game supplies a scoring rule and its own campaign save.
export function campaignStars(campaign, score) {
  const records = campaign.stars = {...campaign.stars};
  function best(level) {
    const value = records[level];
    return [1, 2, 3].includes(value) ? value : 0;
  }
  function finish(level, result) {
    const earned = score(result);
    if (![0, 1, 2, 3].includes(earned)) throw new RangeError('Invalid campaign score');
    if (earned > best(level)) records[level] = earned;
    return earned;
  }
  return {best, finish};
}

export function starLabel(count, t) {
  return t('Зірки: {count} з 3', {count});
}

export function starRow(count) {
  const row = document.createElement('span');
  row.className = 'campaign-stars';
  row.setAttribute('aria-hidden', 'true');
  for (let i = 1; i <= 3; i++) {
    const star = document.createElement('i');
    if (i <= count) star.className = 'earned';
    row.append(star);
  }
  return row;
}
