import {menuIcon, taskCheck, progressTask} from '../../shared/game-markup.js';

export const markup = {
  title: 'Куб стрілок',
  sizeLabel: 'Розмір грані',
  resumeLabel: 'Продовжити збережений куб',
  surface: `<canvas id="cube" aria-label="Куб зі стрілками"></canvas>`,
  actions: `<button id="recenter" type="button">${menuIcon('M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5m-4-7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z')}Відцентрувати</button>`,
  victoryLock: `<span class="lock-badge" id="victory-lock" hidden><i class="lock-icon" aria-hidden="true"></i><span class="sr-only">Заблоковано: </span>Рівні 85–100</span>`,
  sizeLock: `<span class="lock-badge"><i class="lock-icon" aria-hidden="true"></i><span class="sr-only">Заблоковано: </span>41×41 – 50×50</span>`,
  controls: `<dl class="control-list">
        <dt>Зняти стрілку</dt><dd>Торкнися стрілки.</dd>
        <dt>Обертати куб</dt><dd>Проведи одним пальцем або зроби поворот двома.</dd>
        <dt>Переміщення</dt><dd>Веди два пальці разом.</dd>
        <dt>Масштаб</dt><dd>Зведи або розведи два пальці. На ПК прокрути коліщатко.</dd>
        <dt>Відцентрувати</dt><dd>Повертає початковий ракурс, масштаб і положення.</dd>
      </dl>
      <p class="control-note">Щоб змінити дію двома пальцями, почни новий жест.</p>`,
  tasks: `${progressTask('path','Розчистити шлях','M4 17h5v-5h5V7h6m-3-3 3 3-3 3')}
          <li class="level-task" id="arrow-task">
            <span class="task-mark task-mark-arrow" aria-hidden="true">
              <span class="task-symbol">${menuIcon('M4 19v-7h15m-5-5 5 5-5 5')}</span>
              <span class="task-check">${taskCheck}</span>
            </span>
            <span class="task-body task-title">Звільнити червону стрілку</span>
            <span class="task-count task-count-compact" id="arrow-count"></span>
            <span class="task-lock" aria-hidden="true">${menuIcon('M8 10V8a4 4 0 0 1 8 0v2M6 10h12v10H6z')}</span>
            <span class="sr-only" id="arrow-task-state"></span>
          </li>`
};
