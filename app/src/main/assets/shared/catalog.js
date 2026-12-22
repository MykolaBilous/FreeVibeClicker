import {language, localize, t} from './locale.js';
import {showDialog} from './dialogs.js';
import {actionIcons} from './game-icons.js';
import {levelProgress} from './profile.js';

const get = id => document.getElementById(id);

function bindStudio(profile) {
  get('pass').onclick = () => {
    get('preview-title').textContent = get('pass').querySelector('span').textContent;
    get('preview-description').textContent = t('Вигравай раунди в різних іграх, щоб підвищувати рівень профілю. Сезонні завдання й нагороди з’являться пізніше.');
    showDialog(get('preview'));
  };
  get('account').onclick = () => showDialog(get('profile'));
  const toggle = get('tycoon');
  function updateMode() {
    toggle.checked = profile.tycoon;
    get('studio').classList.toggle('is-tycoon', profile.tycoon);
  }
  toggle.onchange = () => {
    profile.setTycoon(toggle.checked);
    updateMode();
  };
  updateMode();

  return function updateLevel() {
    const wins = profile.totalWins;
    const {level, current, required} = levelProgress(wins);
    const format = new Intl.NumberFormat(language).format;
    const name = t('Рівень {level}', {level: format(level)});
    get('account').setAttribute('aria-label', t('Профіль') + ' · ' + name);
    get('level-name').textContent = get('profile-level').textContent = name;
    for (const meter of [get('level-meter'), get('profile-meter')]) {
      meter.max = required || 1;
      meter.value = required ? current : 1;
    }
    get('total-wins').textContent = t('Усього перемог: {count}', {count: format(wins)});
    get('next-level').textContent = required
      ? t('Перемоги до рівня {level} · {current} / {required}', {
          level: format(level + 1), current: format(current), required: format(required)
        })
      : t('Максимальний рівень');
  };
}

function createCard(game, launch, onFavorite) {
  const card = document.createElement('article');
  card.className = 'game-card';
  card.dataset.game = game.id;
  card.innerHTML = `
    <div class="card-content">
      <h2 id="title-${game.id}"></h2>
      <p id="about-${game.id}" class="sr-only"></p>
      <button class="primary" id="play-${game.id}" aria-haspopup="dialog"
        aria-labelledby="play-${game.id} title-${game.id}" aria-describedby="about-${game.id}">Грати</button>
    </div>
    <label class="favorite"><input type="checkbox">${actionIcons.heart}</label>`;
  const cover = document.createElement(game.coverSvg ? 'div' : 'img');
  cover.className = 'game-cover';
  if (game.coverSvg) cover.innerHTML = game.coverSvg;
  else { cover.src = game.cover; cover.alt = game.alt; }
  card.prepend(cover);
  const title = card.querySelector('h2');
  title.textContent = game.title;
  card.querySelector('p').textContent = game.description;
  const favorite = card.querySelector('input');
  favorite.onchange = () => onFavorite(game.id, favorite.checked);
  const button = card.querySelector('button');
  button.onclick = () => launch(game, button);
  const translate = localize(card, game.resources);
  const keywords = [game.title, game.resources?.[game.title]].filter(Boolean).map(name => name.toLowerCase());
  return {game, card, title, favorite, keywords, translate};
}

export function bindCatalog(games, profile, launch) {
  const updateLevel = bindStudio(profile);
  for (const entry of ['story','team']) {
    const button = get(entry);
    button.onclick = () => launch({
      id:'studio',
      async load() {
        const studio = await import('../tycoon/session.js');
        await studio.preload();
        return {createSession: context => studio.createSession(context,entry,profile.totalWins)};
      }
    },button);
  }
  const catalog = get('catalog');
  const search = get('search');
  const favorites = get('favorites-only');
  const form = get('filters').querySelector('form');
  const cards = games.map(game => createCard(game, launch, (id, enabled) => {
    profile.setFavorite(id, enabled);
    render();
  }));
  let onlyFavorites = false;
  favorites.insertAdjacentHTML('afterbegin', actionIcons.heart);
  favorites.onclick = () => {
    onlyFavorites = !onlyFavorites;
    render();
  };
  search.oninput = render;
  search.onkeydown = event => { if (event.key === 'Enter') search.blur(); };
  get('filter').onclick = () => showDialog(get('filters'));
  form.onchange = render;
  form.onreset = () => queueMicrotask(render);
  get('show-all').onclick = () => {
    onlyFavorites = false;
    search.value = '';
    form.reset();
    favorites.focus();
  };

  function render() {
    const query = search.value.trim().toLowerCase();
    const genre = form.elements.genre.value;
    const sort = form.elements.sort.value;
    favorites.setAttribute('aria-pressed', String(onlyFavorites));
    get('filter').classList.toggle('is-active', genre !== 'all' || sort !== 'default');
    const ordered = cards.slice();
    if (sort === 'az' || sort === 'za') {
      const collator = new Intl.Collator(language);
      ordered.sort((a,b) => collator.compare(a.title.textContent,b.title.textContent) * (sort === 'az' ? 1 : -1));
    } else if (sort === 'favorites' || sort === 'wins') {
      const score = sort === 'favorites' ? profile.isFavorite : profile.winsFor;
      ordered.sort((a,b) => score(b.game.id) - score(a.game.id));
    }
    let visible = 0;
    ordered.forEach(({game, card, favorite, keywords}, index) => {
      favorite.checked = profile.isFavorite(game.id);
      card.hidden = (onlyFavorites && !favorite.checked) || (genre !== 'all' && genre !== game.genre) ||
        !keywords.some(name => name.includes(query));
      if (!card.hidden) visible++;
      if (catalog.children[index] !== card) catalog.insertBefore(card, catalog.children[index] ?? null);
    });
    get('empty').hidden = visible > 0;
    if (!visible) get('empty').querySelector('p').textContent = t(onlyFavorites && !cards.some(item => item.favorite.checked)
      ? 'Торкнися сердечка на грі, щоб додати її до вподобаного.' : 'Ігор не знайдено');
  }

  function refresh() {
    for (const {translate, title, favorite} of cards) {
      translate();
      favorite.setAttribute('aria-label', t('Вподобане: {title}', {title: title.textContent}));
    }
    updateLevel();
    render();
  }
  refresh();
  return refresh;
}
