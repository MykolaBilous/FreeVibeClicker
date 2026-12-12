import {platform} from './platform.js';
export const english = {
  "Ігри для паузи": "Games for a break",
  "Куб стрілок": "Arrow Cube",
  "Обертай куб і розплутуй лінії, щоб звільнити червону стрілку.": "Rotate the cube and untangle the lines to release the red arrow.",
  "Куб із чорними ламаними стрілками й червоною ціллю на сітці": "A cube with black winding arrows and a red target on a grid",
  "Куб зі стрілками. Один палець обертає, два збільшують і переміщують.": "Arrow cube. Use one finger to rotate and two to zoom and pan.",
  "До списку ігор": "Back to games",
  "Налаштування": "Settings",
  "Грати": "Play",
  "Меню гри": "Game menu",
  "Заблоковано: ": "Locked: ",
  "Рівні 85–100": "Levels 85–100",
  "Продовжити": "Continue",
  "Закрити": "Close",
  "Режим гри": "Game mode",
  "Кампанія": "Campaign",
  "Вільний режим": "Free play",
  "Випадковий куб обраного розміру": "Random cube of the selected size",
  "Розмір грані ": "Face size ",
  "Сід ": "Seed ",
  "Випадковий": "Random",
  "Почати": "Start",
  "Продовжити збережений куб": "Resume saved cube",
  "Підказка": "Hint",
  "Почати рівень заново": "Restart level",
  "Нова головоломка": "New puzzle",
  "Звук ": "Sound ",
  "Вібрація ": "Vibration ",
  "Готово": "Done",
  "Звільни червону стрілку. Два пальці — масштаб і зсув.": "Release the red arrow. Use two fingers to zoom and pan.",
  "Доступні рівні пройдено!": "All available levels completed!",
  "Червону стрілку звільнено!": "Red arrow released!",
  "Гру призупинено": "Game paused",
  "Наступний рівень": "Next level",
  "Червона стрілка виходить!": "The red arrow is exiting!",
  "Рівень пройдено.": "Level completed.",
  "Попереду інша лінія. Спершу звільни шлях до краю.": "Another line is blocking the way. Clear the path to the edge first.",
  "100 рівнів пройдено": "100 levels completed",
  "Доступні рівні 1–84": "Levels 1–84 available",
  "Створити новий куб": "Create a new cube",
  "Пройти кампанію знову": "Replay campaign",
  "Ця стрілка відкриває шлях до перемоги.": "This arrow clears the path to victory.",
  ", заблоковано": ", locked",
  "Сід: {seed} · {size}×{size}": "Seed: {seed} · {size}×{size}",
  "Рівень {level} / 100": "Level {level} / 100",
  "Вільна гра · {size}×{size}": "Free play · {size}×{size}",
  "Продовжити збережений куб · {size}×{size}": "Resume saved cube · {size}×{size}",
  "Грати · рівень {level}": "Play · level {level}"
};
export function resolveLocale(preferences = []) {
 for (const value of preferences) { const primary=String(value).toLowerCase().split(/[-_]/)[0]; if(primary==='uk'||primary==='en') return primary; }
 return 'en';
}
export const language=resolveLocale(platform.languages());
export function t(key, values={}) { const message=language==='uk'?key:english[key]??key; return message.replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??'')); }
export function localize(root) { const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); while(walker.nextNode()){const n=walker.currentNode; if(Object.prototype.hasOwnProperty.call(english,n.nodeValue)) n.nodeValue=t(n.nodeValue); } for(const el of root.querySelectorAll('[aria-label],[alt],[placeholder]')) for(const attr of ['aria-label','alt','placeholder']) {const v=el.getAttribute(attr); if(v && Object.prototype.hasOwnProperty.call(english,v)) el.setAttribute(attr,t(v));} }
