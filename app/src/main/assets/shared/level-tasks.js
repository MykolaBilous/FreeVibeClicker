export function levelTasksMarkup(rows) {
  return `
    <section class="level-tasks" aria-labelledby="level-tasks-title">
      <h2>
        <button id="level-tasks-toggle" class="level-tasks-toggle" type="button" aria-expanded="true" aria-controls="level-task-list">
          <svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>
          </svg>
          <span id="level-tasks-title">Задачі рівня</span>
          <span class="level-tasks-chevron" aria-hidden="true"></span>
        </button>
      </h2>
      <ul id="level-task-list">${rows}</ul>
    </section>`;
}

export function bindLevelTasks(root) {
  const panel = root.querySelector('.level-tasks');
  const button = root.querySelector('#level-tasks-toggle');
  function setExpanded(expanded) {
    button.setAttribute('aria-expanded', String(expanded));
    panel.classList.toggle('is-collapsed', !expanded);
  }
  setExpanded(!window.matchMedia('(max-height: 500px)').matches);
  button.onclick = () => setExpanded(panel.classList.contains('is-collapsed'));
}
