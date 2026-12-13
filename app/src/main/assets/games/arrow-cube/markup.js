function menuIcon(path) {
  return `<svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
}

export const markup = `
<section id="game" hidden>
  <div class="board">
    <canvas id="cube" aria-label="Куб зі стрілками. Поверни два пальці, щоб обертати куб. Рухай їх разом для переміщення або зводь і розводь для зміни масштабу. Куб також обертається одним пальцем."></canvas>
    <div class="hud">
      <button id="pause" class="icon-button" aria-label="Меню гри" aria-haspopup="dialog"><i class="pause-icon" aria-hidden="true"></i></button>
      <span id="level"></span>
    </div>
    <div class="board-tools">
      <span id="remaining" class="counter"></span>
      <button id="recenter" type="button">Відцентрувати</button>
    </div>
    <div id="overlay" hidden>
      <strong id="overlay-title"></strong>
      <span class="lock-badge" id="victory-lock" hidden><i class="lock-icon" aria-hidden="true"></i><span class="sr-only">Заблоковано: </span>Рівні 85–100</span>
      <button id="resume" class="primary">Продовжити</button>
    </div>
  </div>
  <p id="status" role="status"></p>
</section>
<dialog id="launch" aria-labelledby="launch-title">
  <form id="launch-form" class="sheet">
    <div class="sheet-heading"><h2 id="launch-title">Куб стрілок</h2><button class="close-button" type="button" data-close aria-label="Закрити"></button></div>
    <div class="sheet-body">
      <fieldset>
        <legend>Режим гри</legend>
        <label class="mode-option">
          <input type="radio" name="mode" value="campaign" checked>
          <span><strong>Кампанія</strong><small id="campaign-note"></small><span class="lock-badge"><i class="lock-icon" aria-hidden="true"></i><span class="sr-only">Заблоковано: </span>Рівні 85–100</span></span>
        </label>
        <label class="mode-option">
          <input type="radio" name="mode" value="free">
          <span><strong>Вільний режим</strong><small>Випадковий куб обраного розміру</small></span>
        </label>
      </fieldset>
      <div id="free-options" hidden>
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
      <button id="hint">${menuIcon('M9 16c0-2-3-3.3-3-7a6 6 0 0 1 12 0c0 3.7-3 5-3 7ZM9.5 19h5M11 22h2')}Підказка</button>
      <button id="restart">${menuIcon('M20 9a8.5 8.5 0 1 0 0 6M20 4v5h-5')}Почати рівень заново</button>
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
