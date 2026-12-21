// Sections and their artwork are authored by each game. Keep captions as text
// nodes so locale changes also update panels that are currently hidden.
export function guideDiagram(content) {
  return `<svg aria-hidden="true" focusable="false" viewBox="0 0 160 76">${content}</svg>`;
}

export function controlGuide(sections) {
  const hasTabs = sections.length > 1;
  const tabs = hasTabs ? `<div class="mode-tabs guide-tabs" role="tablist" aria-labelledby="controls-title">
    ${sections.map(({label}, i) => `<button type="button" role="tab" id="guide-tab-${i}" value="${i}" aria-controls="guide-panel-${i}">${label}</button>`).join('')}
  </div>` : '';
  const panels = sections.map(({example, rows}, i) => {
    const attrs = hasTabs ? ` role="tabpanel" tabindex="0" aria-labelledby="guide-tab-${i}"` : '';
    const figure = example ? `<figure class="guide-example">${example[0]}<figcaption>${example[1]}</figcaption></figure>` : '';
    return `<div id="guide-panel-${i}"${attrs}${i ? ' hidden' : ''}>
      ${figure}<ul class="guide-rows">${rows.map(([icon, title, text]) => `<li>
        <span class="guide-icon" aria-hidden="true">${icon}</span>
        <div><strong>${title}</strong><p>${text}</p></div>
      </li>`).join('')}</ul>
    </div>`;
  }).join('');
  return tabs + `<div class="sheet-body">${panels}</div>`;
}
