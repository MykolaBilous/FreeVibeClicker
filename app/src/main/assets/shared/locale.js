import {platform} from './platform.js';
export const english={
  "Ігри для паузи": "Games for a break",
  "До списку ігор": "Back to games",
  "Налаштування": "Settings",
  "Грати": "Play",
  "Меню гри": "Game menu",
  "Задачі рівня": "Level objectives",
  "Заблоковано": "Locked",
  "Доступно": "Available",
  "Виконано": "Complete",
  "Керування": "Controls",
  "Заблоковано: ": "Locked: ",
  "Продовжити": "Continue",
  "Закрити": "Close",
  "Звук ": "Sound ",
  "Вібрація ": "Vibration ",
  "Готово": "Done",
  "Гру призупинено": "Game paused"
};
export function resolveLocale(preferences = []) {
 for (const value of preferences) { const primary=String(value).toLowerCase().split(/[-_]/)[0]; if(primary==='uk'||primary==='en') return primary; }
 return 'en';
}
export const language=resolveLocale(platform.languages());
export function translator(resources={},locale=language){const catalog={...english,...resources};return (key,values={})=>{const message=locale==='uk'?key:catalog[key]??key;return message.replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??''));};}
export const t=translator();
export function localize(root,resources={}){const catalog={...english,...resources},translate=translator(resources);const has=k=>Object.prototype.hasOwnProperty.call(catalog,k);const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const n=walker.currentNode;if(has(n.nodeValue))n.nodeValue=translate(n.nodeValue);}for(const el of root.querySelectorAll('[aria-label],[alt],[placeholder]'))for(const attr of ['aria-label','alt','placeholder']){const v=el.getAttribute(attr);if(v&&has(v))el.setAttribute(attr,translate(v));}}
