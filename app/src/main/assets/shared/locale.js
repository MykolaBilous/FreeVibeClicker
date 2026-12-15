import {platform} from './platform.js';
export const english={
  "Зірки: {count} з 3": "Stars: {count} out of 3",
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
  "Звук": "Sound",
  "Інтерфейс": "Interface",
  "Мова": "Language",
  "Звук і вібрація": "Sound and vibration",
  "Звукові ефекти": "Sound effects",
  "Звуки під час гри": "In-game sounds",
  "Вібрація": "Vibration",
  "Тактильний відгук на дії в грі": "Haptic feedback during play",
  "Кнопка «Керування»": "Controls button",
  "Автоматично": "Automatic",
  "На екрані на рівнях 1–3 і у вільній грі. З рівня 4 — у меню паузи.": "On screen for levels 1–3 and free play. In the pause menu from level 4.",
  "Завжди на екрані гри": "Always on screen",
  "Тільки в меню паузи": "Pause menu only",
  "Мова інтерфейсу": "Interface language",
  "Як на пристрої": "Use device language",
  "Готово": "Done",
  "Гру призупинено": "Game paused"
};
export function resolveLocale(preferences = []) {
 for (const value of preferences) { const primary=String(value).toLowerCase().split(/[-_]/)[0]; if(primary==='uk'||primary==='en') return primary; }
 return 'en';
}
export const deviceLanguage = resolveLocale(platform.languages());
export let language = deviceLanguage;
export function setLanguage(choice) {
  language = choice === 'uk' || choice === 'en' ? choice : deviceLanguage;
}
export function translator(resources={}, locale) {
  const catalog = {...english, ...resources};
  return (key, values={}) => {
    const message = (locale ?? language) === 'uk' ? key : catalog[key] ?? key;
    return message.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
  };
}
export const t=translator();

// Keep the source keys so an open dialog or board can switch languages in place.
export function localize(root, resources={}) {
  const translate = translator(resources);
  const bindings = [];
  function bind(node) {
    const key = node?.nodeValue;
    if (key && (Object.hasOwn(english, key) || Object.hasOwn(resources, key))) {
      bindings.push([node, key]);
    }
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) bind(walker.currentNode);
  for (const el of root.querySelectorAll('[aria-label],[alt],[placeholder]')) {
    for (const attr of ['aria-label','alt','placeholder']) bind(el.getAttributeNode(attr));
  }
  function refresh() {
    for (const [node, key] of bindings) node.nodeValue = translate(key);
  }
  refresh();
  return refresh;
}
