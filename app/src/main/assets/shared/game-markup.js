import {levelTasksMarkup} from './level-tasks.js';
import {controlGuide} from './control-guide.js';

import {actionIcons, menuIcon} from './game-icons.js';
export {menuIcon} from './game-icons.js';

export const recenterButton = `<button id="recenter" type="button">${actionIcons.recenter}Відцентрувати</button>`;
export const taskCheck = menuIcon('m5 12 4 4L19 6');

export function pictureActions(id,label,zoomKey='in'){
  return `
    <button type="button" id="${id}-out">${actionIcons.zoomOut}<span>${label('Віддалити','Zoom out')}</span></button>
    <button type="button" id="${id}-fit">${actionIcons.fit}<span>${label('Усе поле','Fit board')}</span></button>
    <button type="button" id="${id}-${zoomKey}">${actionIcons.zoom}<span>${label('Наблизити','Zoom in')}</span></button>
    <button type="button" id="${id}-finish" hidden>${actionIcons.accept}<span>${label('Закінчити рівень','Finish level')}</span></button>`;
}

const controlsLabel = menuIcon('M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM9 9a3 3 0 0 1 6 0c0 2-3 2.5-3 4m0 3h.01') + 'Керування';
const mapIcon = menuIcon('M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15');
const favorite = id => `<button type="button" id="${id}" class="icon-button favorite" aria-pressed="false" aria-label="Вподобане">${actionIcons.heart}</button>`;

// Horizontal positions from bottom to top, in the trail's 400-unit coordinates.
const market = {art:'market', x:[200,245,238,180,144,165,221,247,212,171]};
const hill = {art:'hill', x:[200,252,287,244,190,213,269,303,270,211]};
const bridge = {art:'bridge', x:[175,125,145,198,200,200,201,239,267,213]};
const rink = {art:'rink', x:[220,185,155,184,141,88,104,153,187,220]};
const santa = {art:'santa', x:[200,235,217,160,167,221,237,192,166,199]};
const mirror = scene => ({...scene, mirrored:true});
export const winterScenes = [
  market, hill, bridge, rink, santa, mirror(bridge), mirror(market), mirror(rink), mirror(hill), mirror(santa)
];

export function progressTask(id,title,icon) {
  return `<li class="level-task" id="${id}-task">
            <span class="task-mark" aria-hidden="true">
              <span class="task-symbol">${menuIcon(icon)}</span>
              <span class="task-check">${taskCheck}</span>
            </span>
            <div class="task-body">
              <span class="task-title" id="${id}-task-title">${title}</span>
              <div class="task-progress">
                <progress id="${id}-progress" value="0" aria-labelledby="${id}-task-title"></progress>
                <span class="task-count" id="${id}-count"></span>
              </div>
            </div>
          </li>`;
}

export function gameMarkup({title, surface, tasks, actions, controls, showResult, sizeLabel, resumeLabel, sizeLock, freeRun, freeFields='', levelDetail='', newFree='Нова головоломка'}) {
  const campaignTitle='Зимовий ярмарок';
  const badge=(label,attrs='')=>`<span class="lock-badge" ${attrs}><i class="lock-icon" aria-hidden="true"></i><span class="sr-only">Заблоковано: </span>${label}</span>`;
  return `
<section id="game" hidden>
  <div class="board">
    ${surface}
    <div class="game-topbar">
      <div class="hud">
        <div class="hud-actions">
          <button id="pause" class="icon-button" aria-label="Меню гри" aria-haspopup="dialog"><i class="pause-icon" aria-hidden="true"></i></button>
          <button id="hint" class="icon-button" aria-label="Підказка">${actionIcons.hint}</button>
        </div>
        <div id="level" class="level-readout">
          <span id="level-label"></span>
          <strong id="level-count"></strong>
          ${levelDetail}
        </div>
      </div>
      ${levelTasksMarkup(tasks)}
    </div>
    <span id="game-announcement" class="sr-only" role="status"></span>
    <div class="game-footer">
      <button id="controls-help" class="game-footer-help" type="button" aria-haspopup="dialog" aria-controls="controls-dialog">${controlsLabel}</button>
      <div class="game-footer-actions">
        ${actions}
      </div>
    </div>
    <div id="record-ready" hidden>
      <span>Приготуйся</span>
      <strong id="record-digit" role="status"></strong>
    </div>
    <div id="overlay" hidden>
      <strong id="overlay-title"></strong>
      ${showResult ? '<span id="game-result" hidden></span>' : ''}
      <span id="record-result" hidden></span>
      <span id="record-countdown" role="timer" hidden></span>
      <span id="victory-stars" role="img" hidden></span>
      <span id="win-reward" hidden></span>
      ${badge('<span id="locked-range"></span>','id="victory-lock" hidden')}
      <button id="resume" class="primary">Продовжити</button>
      <button id="replay-level" hidden>Повторити рівень</button>
      <button id="loss-exit" hidden>До списку ігор</button>
    </div>
  </div>
</section>
<dialog id="controls-dialog" aria-labelledby="controls-title">
  <div class="sheet">
    <div class="sheet-heading"><h2 id="controls-title">Керування</h2><button class="close-button" type="button" data-close autofocus aria-label="Закрити"></button></div>
    ${controlGuide(controls)}
  </div>
</dialog>
<dialog id="launch" aria-labelledby="launch-title">
  <form id="launch-form" class="sheet">
    <div class="sheet-heading"><h2 id="launch-title">${title}</h2>${favorite('launch-favorite')}<button class="close-button" type="button" data-close aria-label="Закрити"></button></div>
    <div class="mode-tabs" role="tablist" aria-label="Режим гри">
      <button type="button" role="tab" id="campaign-tab" value="campaign" aria-controls="campaign-options">Кампанія</button>
      <button type="button" role="tab" id="record-tab" value="record" aria-controls="record-options">Рекордна гра</button>
      <button type="button" role="tab" id="free-tab" value="free" aria-controls="free-options">${freeRun ? 'Вільний забіг' : 'Конструктор'}</button>
    </div>
    <div class="sheet-body">
      <div role="tabpanel" id="campaign-options" aria-labelledby="campaign-tab">
        <p id="game-description"></p>
        <div class="campaign-info"><span>${campaignTitle}</span><small id="campaign-note"></small></div>
        <button id="choose-level" type="button" aria-haspopup="dialog" aria-controls="level-map">
          ${mapIcon}
          <strong>Обрати рівень</strong>
          <i class="chevron" aria-hidden="true"></i>
        </button>
      </div>
      <div role="tabpanel" id="record-options" aria-labelledby="record-tab" hidden>
        <div class="record-banner">
          ${menuIcon('M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2v2q0 5 5 5m11-7h4v2q0 5-5 5m-5 2v5m-4 2h8')}
          <div><span>Особистий рекорд</span><strong id="record-best"></strong></div>
        </div>
        <p id="record-description"></p>
      </div>
      <div role="tabpanel" id="free-options" aria-labelledby="free-tab" hidden>
        <button id="free-size" class="field-row" type="button" aria-haspopup="dialog" aria-controls="size-picker" ${freeRun ? 'hidden' : ''}>
          <span>${sizeLabel}</span><strong id="size-value"></strong><i class="chevron" aria-hidden="true"></i>
        </button>
        ${freeFields}
        <label class="field-row" for="seed-input">Сід <input id="seed-input" type="number" min="0" max="4294967295" step="1" inputmode="numeric" placeholder="Випадковий" aria-describedby="seed-error"></label>
        <small id="seed-error" role="alert" hidden>Введи ціле число від 0 до 4294967295 або залиш поле порожнім.</small>
        <button type="button" id="resume-free" hidden><i class="lock-icon" aria-hidden="true"></i> <span id="resume-free-label">${resumeLabel}</span></button>
      </div>
    </div>
    <div class="sheet-footer"><button type="submit" id="start-mode" class="primary">Почати</button></div>
  </form>
</dialog>
<dialog id="level-map" class="winter" aria-labelledby="map-title">
  <div class="map-header">
    <button type="button" data-close class="close-button" aria-label="Закрити"></button>
    <h2 id="map-title">${campaignTitle}</h2>
    <button type="button" id="locate-level" aria-label="Поточний рівень"></button>
  </div>
  <div class="map-scroll"><div class="level-trail"></div></div>
</dialog>
<dialog id="locked-level" aria-labelledby="locked-title" aria-describedby="locked-description">
  <div class="guide-row">
    <img src="guide.webp" alt="">
    <div class="guide-bubble">
      <strong id="locked-title"></strong>
      <span id="locked-description" class="sr-only"></span>
      <p aria-hidden="true"><span id="guide-words"></span><span id="guide-rest"></span></p>
      <button class="primary" type="button" data-close autofocus>Зрозуміло</button>
    </div>
  </div>
</dialog>
<dialog id="size-picker" aria-labelledby="size-title">
  <div class="sheet">
    <div class="sheet-heading"><h2 id="size-title">${sizeLabel}</h2><button class="close-button" type="button" data-close aria-label="Закрити"></button></div>
    <div class="sheet-body">
      <div id="size-grid"></div>
      ${sizeLock ? badge(sizeLock) : ''}
    </div>
  </div>
</dialog>
<dialog id="tools" aria-labelledby="tools-title">
  <div class="sheet">
    <div class="sheet-heading"><div><h2 id="tools-title" tabindex="-1" autofocus>Меню гри</h2><small id="seed-note"></small></div>${favorite('menu-favorite')}<button class="close-button" type="button" data-close aria-label="Закрити"></button></div>
    <div class="sheet-body menu-actions">
      <button id="menu-choose-level" aria-haspopup="dialog">${mapIcon}Обрати рівень</button>
      <button id="restart">${menuIcon('M20 9a8.5 8.5 0 1 0 0 6M20 4v5h-5')}<span>Почати рівень заново</span></button>
      <button id="menu-controls" aria-haspopup="dialog" aria-controls="controls-dialog" hidden>${controlsLabel}</button>
      <button id="new-free">${menuIcon('M4 6h5a2.5 2.5 0 1 1 5 0h4v5a2.5 2.5 0 1 1 0 5v4h-5a2.5 2.5 0 1 0-5 0H4v-5a2.5 2.5 0 1 0 0-5Z')}${newFree}</button>
      <button id="game-settings" aria-haspopup="dialog">${menuIcon('M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM18 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z')}Налаштування</button>
      <button id="leave">${menuIcon('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z')}До списку ігор</button>
    </div>
    <div class="sheet-footer"><button id="back" class="primary" data-close>${menuIcon('M7 4.5 19 12 7 19.5Z')}Продовжити</button></div>
  </div>
</dialog>
<dialog id="record-exit" aria-labelledby="exit-title" aria-describedby="exit-note">
  <div class="sheet">
    <div class="sheet-heading"><h2 id="exit-title">Вийти з рекордної гри?</h2></div>
    <p id="exit-note" class="sheet-body"></p>
    <div class="sheet-footer confirm-actions"><button data-close autofocus>Залишитися</button><button id="confirm-exit" class="primary">Вийти</button></div>
  </div>
</dialog>
<dialog id="replace-board" aria-labelledby="replace-title" aria-describedby="replace-note">
  <div class="sheet">
    <div class="sheet-heading"><h2 id="replace-title"></h2><button class="close-button" type="button" data-close aria-label="Закрити"></button></div>
    <p id="replace-note" class="sheet-body">Зроблені ходи буде втрачено.</p>
    <div class="sheet-footer confirm-actions"><button data-close autofocus>Скасувати</button><button id="confirm-replace" class="primary"></button></div>
  </div>
</dialog>`;
}
