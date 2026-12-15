import {levelTasksMarkup} from '../../shared/level-tasks.js';

function menuIcon(path) {
  return `<svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
}

const taskCheck = menuIcon('m5 12 4 4L19 6');
const controlsLabel = menuIcon('M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM9 9a3 3 0 0 1 6 0c0 2-3 2.5-3 4m0 3h.01') + 'Керування';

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

export const markup = `
<section id="game" hidden>
  <div class="board">
    <canvas id="cube" aria-label="Куб зі стрілками"></canvas>
    <div class="game-topbar">
      <div class="hud">
        <div class="hud-actions">
          <button id="pause" class="icon-button" aria-label="Меню гри" aria-haspopup="dialog"><i class="pause-icon" aria-hidden="true"></i></button>
          <button id="hint" class="icon-button" aria-label="Підказка">${menuIcon('M9 16c0-2-3-3.3-3-7a6 6 0 0 1 12 0c0 3.7-3 5-3 7ZM9.5 19h5M11 22h2')}</button>
        </div>
        <div id="level" class="level-readout">
          <span id="level-label"></span>
          <strong id="level-count"></strong>
        </div>
      </div>
      ${levelTasksMarkup(`
          <li class="level-task" id="path-task">
            <span class="task-mark" aria-hidden="true">
              <span class="task-symbol">${menuIcon('M4 17h5v-5h5V7h6m-3-3 3 3-3 3')}</span>
              <span class="task-check">${taskCheck}</span>
            </span>
            <div class="task-body">
              <span class="task-title" id="path-task-title">Розчистити шлях</span>
              <div class="task-progress">
                <progress id="path-progress" value="0" aria-labelledby="path-task-title"></progress>
                <span class="task-count" id="path-count"></span>
              </div>
            </div>
          </li>
          <li class="level-task" id="arrow-task">
            <span class="task-mark task-mark-arrow" aria-hidden="true">
              <span class="task-symbol">${menuIcon('M4 19v-7h15m-5-5 5 5-5 5')}</span>
              <span class="task-check">${taskCheck}</span>
            </span>
            <span class="task-body task-title">Звільнити червону стрілку</span>
            <span class="task-count task-count-compact" id="arrow-count"></span>
            <span class="task-lock" aria-hidden="true">${menuIcon('M8 10V8a4 4 0 0 1 8 0v2M6 10h12v10H6z')}</span>
            <span class="sr-only" id="arrow-task-state"></span>
          </li>
      `)}
    </div>
    <div class="game-footer">
      <p id="status" class="game-status" role="status"></p>
      <button id="controls-help" class="game-footer-help" type="button" aria-haspopup="dialog" aria-controls="controls-dialog">${controlsLabel}</button>
      <div class="game-footer-actions">
        <button id="recenter" type="button">${menuIcon('M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5m-4-7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z')}Відцентрувати</button>
      </div>
    </div>
    <div id="overlay" hidden>
      <strong id="overlay-title"></strong>
      <span id="victory-stars" role="img" hidden></span>
      <span class="lock-badge" id="victory-lock" hidden><i class="lock-icon" aria-hidden="true"></i><span class="sr-only">Заблоковано: </span>Рівні 85–100</span>
      <button id="resume" class="primary">Продовжити</button>
    </div>
  </div>
</section>
<dialog id="controls-dialog" aria-labelledby="controls-title">
  <div class="sheet">
    <div class="sheet-heading"><h2 id="controls-title">Керування</h2><button class="close-button" type="button" data-close autofocus aria-label="Закрити"></button></div>
    <div class="sheet-body">
      <dl class="control-list">
        <dt>Зняти стрілку</dt><dd>Торкнися стрілки.</dd>
        <dt>Обертати куб</dt><dd>Проведи одним пальцем або зроби поворот двома.</dd>
        <dt>Переміщення</dt><dd>Веди два пальці разом.</dd>
        <dt>Масштаб</dt><dd>Зведи або розведи два пальці. На ПК прокрути коліщатко.</dd>
        <dt>Відцентрувати</dt><dd>Повертає початковий ракурс, масштаб і положення.</dd>
      </dl>
      <p class="control-note">Щоб змінити дію двома пальцями, почни новий жест.</p>
    </div>
  </div>
</dialog>
<dialog id="launch" aria-labelledby="launch-title">
  <form id="launch-form" class="sheet">
    <div class="sheet-heading"><h2 id="launch-title">Куб стрілок</h2><button class="close-button" type="button" data-close aria-label="Закрити"></button></div>
    <div class="mode-tabs" role="tablist" aria-label="Режим гри">
      <button type="button" role="tab" id="campaign-tab" value="campaign" aria-controls="campaign-options">Кампанія</button>
      <button type="button" role="tab" id="free-tab" value="free" aria-controls="free-options">Вільний режим</button>
    </div>
    <div class="sheet-body">
      <div role="tabpanel" id="campaign-options" aria-labelledby="campaign-tab">
        <div class="campaign-info"><span>Зимовий ярмарок</span><small id="campaign-note"></small></div>
        <button id="choose-level" type="button" aria-haspopup="dialog" aria-controls="level-map">
          ${menuIcon('M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15')}
          <strong>Обрати рівень</strong>
          <i class="chevron" aria-hidden="true"></i>
        </button>
      </div>
      <div role="tabpanel" id="free-options" aria-labelledby="free-tab" hidden>
        <button id="free-size" class="field-row" type="button" aria-haspopup="dialog" aria-controls="size-picker">
          <span>Розмір грані</span><strong id="size-value"></strong><i class="chevron" aria-hidden="true"></i>
        </button>
        <label class="field-row" for="seed-input">Сід <input id="seed-input" type="number" min="0" max="4294967295" step="1" inputmode="numeric" placeholder="Випадковий" aria-describedby="seed-error"></label>
        <small id="seed-error" role="alert" hidden>Введи ціле число від 0 до 4294967295 або залиш поле порожнім.</small>
        <button type="button" id="resume-free" hidden><i class="lock-icon" aria-hidden="true"></i> <span id="resume-free-label">Продовжити збережений куб</span></button>
      </div>
    </div>
    <div class="sheet-footer"><button type="submit" id="start-mode" class="primary">Почати</button></div>
  </form>
</dialog>
<dialog id="level-map" class="winter" aria-labelledby="map-title">
  <div class="map-header">
    <button type="button" data-close class="close-button" aria-label="Закрити"></button>
    <h2 id="map-title">Зимовий ярмарок</h2>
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
    <div class="sheet-heading"><h2 id="size-title">Розмір грані</h2><button class="close-button" type="button" data-close aria-label="Закрити"></button></div>
    <div class="sheet-body">
      <div id="size-grid"></div>
      <span class="lock-badge"><i class="lock-icon" aria-hidden="true"></i><span class="sr-only">Заблоковано: </span>41×41 – 50×50</span>
    </div>
  </div>
</dialog>
<dialog id="tools" aria-labelledby="tools-title">
  <div class="sheet">
    <div class="sheet-heading"><div><h2 id="tools-title">Меню гри</h2><small id="seed-note"></small></div><button class="close-button" type="button" data-close aria-label="Закрити"></button></div>
    <div class="sheet-body menu-actions">
      <button id="restart">${menuIcon('M20 9a8.5 8.5 0 1 0 0 6M20 4v5h-5')}Почати рівень заново</button>
      <button id="menu-controls" aria-haspopup="dialog" aria-controls="controls-dialog" hidden>${controlsLabel}</button>
      <button id="new-free">${menuIcon('M4 6h5a2.5 2.5 0 1 1 5 0h4v5a2.5 2.5 0 1 1 0 5v4h-5a2.5 2.5 0 1 0-5 0H4v-5a2.5 2.5 0 1 0 0-5Z')}Нова головоломка</button>
      <button id="game-settings" aria-haspopup="dialog">${menuIcon('M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM18 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z')}Налаштування</button>
      <button id="leave">${menuIcon('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z')}До списку ігор</button>
    </div>
    <div class="sheet-footer"><button id="back" class="primary" data-close>${menuIcon('M7 4.5 19 12 7 19.5Z')}Продовжити</button></div>
  </div>
</dialog>
<dialog id="replace-board" aria-labelledby="replace-title" aria-describedby="replace-note">
  <div class="sheet">
    <div class="sheet-heading"><h2 id="replace-title"></h2><button class="close-button" type="button" data-close aria-label="Закрити"></button></div>
    <p id="replace-note" class="sheet-body">Зроблені ходи буде втрачено.</p>
    <div class="sheet-footer confirm-actions"><button data-close autofocus>Скасувати</button><button id="confirm-replace" class="primary"></button></div>
  </div>
</dialog>`;
