import {deviceLanguage} from './locale.js';

export function bindPreferences(dialog, settings, onChange) {
  const form = dialog.querySelector('form');
  for (const input of form.querySelectorAll('input')) {
    const value = settings[input.name];
    input.checked = input.type === 'checkbox' ? value : value === input.value;
  }
  const device = dialog.querySelector('#device-language');
  device.lang = deviceLanguage;
  device.textContent = deviceLanguage === 'uk' ? 'Українська' : 'English';
  form.onchange = ({target}) => {
    settings[target.name] = target.type === 'checkbox' ? target.checked : target.value;
    onChange(target.name);
  };

  const tablist = dialog.querySelector('[role=tablist]');
  const landscape = window.matchMedia('(max-height: 540px) and (min-width: 540px)');
  function updateOrientation() {
    tablist.setAttribute('aria-orientation', landscape.matches ? 'vertical' : 'horizontal');
  }
  landscape.addEventListener('change', updateOrientation);
  updateOrientation();
  bindTabs(tablist);
}

export function bindTabs(tablist, onSelect = () => {}) {
  const tabs = [...tablist.querySelectorAll('[role=tab]')];
  function select(selected, focus = true) {
    for (const tab of tabs) {
      const active = tab === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    }
    tablist.closest('dialog').querySelector('.sheet-body').scrollTop = 0;
    if (focus) selected.focus();
    onSelect(selected.value);
  }
  tabs.forEach((tab, index) => {
    tab.onclick = () => select(tab);
    tab.onkeydown = event => {
      const vertical = tablist.getAttribute('aria-orientation') === 'vertical';
      const next = {
        [vertical ? 'ArrowUp' : 'ArrowLeft']: index - 1,
        [vertical ? 'ArrowDown' : 'ArrowRight']: index + 1,
        Home: 0, End: tabs.length - 1
      }[event.key];
      if (next == null) return;
      event.preventDefault();
      select(tabs[(next + tabs.length) % tabs.length]);
    };
  });
  return value => select(tabs.find(tab => tab.value === value) ?? tabs[0], false);
}
