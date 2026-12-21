import {actionIcons} from '../../shared/game-icons.js';
import {guideDiagram} from '../../shared/control-guide.js';
import {recenterButton, menuIcon, taskCheck, progressTask} from '../../shared/game-markup.js';

export const markup = {
  title: 'Куб стрілок',
  sizeLabel: 'Розмір грані',
  resumeLabel: 'Продовжити збережений куб',
  surface: `<canvas id="cube" aria-label="Куб зі стрілками"></canvas>`,
  actions: recenterButton,
  controls: [
    {
      label: 'Ходи',
      example: [guideDiagram(`
        <g fill="#fffefa" stroke="#c7d5c3"><rect x="3" y="10" width="60" height="56" rx="5"/><rect x="97" y="10" width="60" height="56" rx="5"/></g>
        <path fill="none" stroke="#dce2d7" d="M23 11v54m20-54v54M4 29h58M4 47h58m54-36v54m20-54v54m-39-36h58m-58 18h58"/>
        <g fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path stroke="#bd443b" d="M12 53V38h22m-6-6 6 6-6 6M105 53V38h43m-7-7 7 7-7 7"/><path stroke="#2f3937" d="M45 49V18m-6 6 6-6 6 6"/><path stroke="#648064" d="M72 38h14m-5-5 5 5-5 5"/></g>`),
        'Спершу звільни шлях до краю, потім торкнися червоної стрілки.'],
      rows: [
        [actionIcons.tap, 'Зняти стрілку', 'Торкнися стрілки, перед якою вільний шлях до краю.'],
        [actionIcons.hint, 'Підказка', 'Лампочка показує стрілку, яка допоможе розчистити шлях.']
      ]
    },
    {
      label: 'Огляд',
      rows: [
        [menuIcon('M3 12a9 6 0 1 1 4 5m-4-1v-5h5'), 'Обертати куб', 'Проведи одним пальцем або зроби поворот двома.'],
        [menuIcon('M3 7h16m-4-4 4 4-4 4M3 17h16m-4-4 4 4-4 4'), 'Переміщення', 'Веди два пальці разом.'],
        [menuIcon('M3 9V3h6M3 3l6 6m12 6v6h-6m6 0-6-6'), 'Масштаб', 'Зведи або розведи два пальці. На ПК прокрути коліщатко.'],
        [actionIcons.recenter, 'Відцентрувати', 'Повертає початковий ракурс, масштаб і положення.'],
        [actionIcons.tap, 'Змінити жест', 'Щоб змінити дію двома пальцями, почни новий жест.']
      ]
    }
  ],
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
