import {showDialog} from './dialogs.js';

// The route uses a 400-unit canvas. Each illustrated scene spans ten stops.
export function showLevelMap(dialog, {total, completed, current, available, play, t}) {
  const trail = dialog.querySelector('.level-trail');
  const height = total * 80;
  trail.style.aspectRatio = `400 / ${height}`;
  trail.replaceChildren();
  for (let i = 0; i < total / 10; i++) {
    const scene = document.createElement('div');
    scene.className = 'map-scene';
    scene.style.bottom = (i * 1000 / total) + '%';
    trail.append(scene);
  }

  const stops = Array.from({length: total}, (_, i) => ({
    x: 200 + 54 * Math.sin(i * Math.PI / 3),
    y: height - 60 - i * (height - 120) / (total - 1)
  }));
  let path = `M${stops[0].x} ${stops[0].y}`, passed = path;
  for (let i = 1; i < total; i++) {
    const a = stops[i-1], b = stops[i];
    const mid = (a.y + b.y) / 2;
    path += ` C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`;
    if (i < current) passed = path;
  }
  trail.insertAdjacentHTML('beforeend', `<svg aria-hidden="true" viewBox="0 0 400 ${height}">
    <path d="${path}" class="trail-edge"/><path d="${path}" class="trail-line"/>
    <path d="${passed}" class="trail-done"/></svg>`);

  let active;
  stops.forEach(({x, y}, index) => {
    const level = index + 1;
    const button = document.createElement('button');
    button.type = 'button';
    button.value = level;
    button.textContent = level;
    button.style.left = x / 4 + '%';
    button.style.top = y * 100 / height + '%';
    button.disabled = !available(level);
    const done = level <= completed;
    button.className = done ? 'passed' : 'upcoming';
    const state = button.disabled ? 'Заблоковано' : done ? 'Виконано' : 'Доступно';
    button.setAttribute('aria-label', `${t('Рівень')} ${level}, ${t(state)}`);
    if (level === current) {
      button.setAttribute('aria-current', 'step');
      active = button;
    }
    if (button.disabled) {
      button.innerHTML += '<i class="lock-icon" aria-hidden="true"></i>';
    } else {
      button.onclick = () => {
        dialog.close();
        play(level);
      };
    }
    trail.append(button);
  });
  const locate = dialog.querySelector('#locate-level');
  locate.textContent = current;
  function center() {
    active.focus({preventScroll: true});
    active.scrollIntoView({block: 'center'});
  }
  locate.onclick = center;
  showDialog(dialog);
  center();
}
