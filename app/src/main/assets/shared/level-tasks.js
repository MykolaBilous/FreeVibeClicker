export function levelTasksMarkup(rows) {
  return `
    <section class="level-tasks" aria-labelledby="level-tasks-title">
      <h2>
        <button id="level-tasks-toggle" class="level-tasks-toggle" type="button" aria-expanded="true" aria-controls="level-task-list">
          <svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>
          </svg>
          <span id="level-tasks-title">Задачі рівня</span>
          <span id="level-tasks-count" hidden></span>
          <span class="level-tasks-chevron" aria-hidden="true"></span>
        </button>
      </h2>
      <ul id="level-task-list">${rows}</ul>
    </section>`;
}

export function bindLevelTasks(root) {
  const button = root.querySelector('#level-tasks-toggle');
  const list = root.querySelector('#level-task-list');
  const count = root.querySelector('#level-tasks-count');
  function setExpanded(expanded) {
    button.setAttribute('aria-expanded', String(expanded));
    list.hidden = !expanded;
    count.hidden = expanded;
  }
  setExpanded(!window.matchMedia('(max-height: 500px)').matches);
  button.onclick = () => setExpanded(list.hidden);
  return text => { count.textContent = text; };
}
