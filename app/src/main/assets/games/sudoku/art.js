// Crisp vector illustration for the games catalog card (zero runtime filters).
const sampleClues = [
  [0, 0, '5', true], [1, 0, '3', true], [4, 0, '7', true],
  [0, 1, '6', true], [3, 1, '1', true], [4, 1, '9', true], [5, 1, '5', true],
  [1, 2, '9', true], [2, 2, '8', true], [7, 2, '6', true],
  [0, 3, '8', true], [4, 3, '6', true], [8, 3, '3', true],
  [0, 4, '4', true], [3, 4, '8', true], [5, 4, '3', true], [8, 4, '1', true],
  [0, 5, '7', true], [4, 5, '2', true], [8, 5, '6', true],
  [1, 6, '6', true], [6, 6, '2', true], [7, 6, '8', true],
  [3, 7, '4', true], [4, 7, '1', true], [5, 7, '9', true], [8, 7, '5', true],
  [4, 8, '8', true], [7, 8, '7', true], [8, 8, '9', true],
  // Player-placed emerald digits
  [2, 0, '4', false], [2, 1, '2', false], [4, 4, '5', false], [6, 2, '1', false], [5, 3, '7', false]
];

const ox = 101, oy = 26, cell = 22, grid = cell * 9; // 198x198 centered in 400x250

const subLines = Array.from({length: 8}, (_, i) => {
  const k = i + 1;
  if (k % 3 === 0) return '';
  const p = k * cell;
  return `<path d="M${ox + p} ${oy}v${grid}M${ox} ${oy + p}h${grid}" stroke="#cad6c6" stroke-width="1"/>`;
}).join('');

const majorLines = [3, 6].map(k => {
  const p = k * cell;
  return `<path d="M${ox + p} ${oy}v${grid}M${ox} ${oy + p}h${grid}" stroke="#254638" stroke-width="2.4"/>`;
}).join('');

const digitsMarkup = sampleClues.map(([c, r, text, given]) => {
  const x = ox + c * cell + cell / 2;
  const y = oy + r * cell + cell * 0.74;
  const fill = given ? '#1f2622' : '#1b7a4e';
  const weight = given ? '750' : '700';
  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14.5" font-weight="${weight}" fill="${fill}">${text}</text>`;
}).join('');

// Highlighted row/col/box around target cell (col=4, row=2) + golden target cell + mini pencil marks in (col=6, row=4)
const hx = ox + 4 * cell, hy = oy + 2 * cell;
const nx = ox + 6 * cell, ny = oy + 4 * cell;

export const coverSvg = `<svg viewBox="0 0 400 250" aria-hidden="true">
  <rect x="97" y="25" width="212" height="212" rx="18" fill="#99b396" opacity=".45"/>
  <rect x="93" y="18" width="214" height="214" rx="18" fill="#254638"/>
  <rect x="${ox}" y="${oy}" width="${grid}" height="${grid}" rx="10" fill="#fffefa"/>
  <g fill="#f2f7ee">
    <rect x="${ox + 3 * cell}" y="${oy}" width="${3 * cell}" height="${3 * cell}"/>
    <rect x="${ox}" y="${oy + 3 * cell}" width="${3 * cell}" height="${3 * cell}"/>
    <rect x="${ox + 6 * cell}" y="${oy + 3 * cell}" width="${3 * cell}" height="${3 * cell}"/>
    <rect x="${ox + 3 * cell}" y="${oy + 6 * cell}" width="${3 * cell}" height="${3 * cell}"/>
  </g>
  <rect x="${ox}" y="${hy}" width="${grid}" height="${cell}" fill="#254638" opacity=".08"/>
  <rect x="${hx}" y="${oy}" width="${cell}" height="${grid}" fill="#254638" opacity=".08"/>
  <rect x="${hx}" y="${hy}" width="${cell}" height="${cell}" fill="#ffe175"/>
  ${subLines}
  ${majorLines}
  <rect x="${hx + 1}" y="${hy + 1}" width="${cell - 2}" height="${cell - 2}" fill="none" stroke="#b9770e" stroke-width="2"/>
  <rect x="${ox}" y="${oy}" width="${grid}" height="${grid}" rx="10" fill="none" stroke="#254638" stroke-width="2.8"/>
  ${digitsMarkup}
  <g font-family="system-ui,sans-serif" font-size="6.4" font-weight="700" fill="#5b6e61" text-anchor="middle">
    <text x="${nx + 5}" y="${ny + 7}">2</text>
    <text x="${nx + 17}" y="${ny + 7}">7</text>
    <text x="${nx + 11}" y="${ny + 19}">9</text>
  </g>
  <g transform="translate(324 162) rotate(-28)">
    <rect x="-7" y="-44" width="14" height="54" rx="3" fill="#f3b63f" stroke="#254638" stroke-width="2"/>
    <rect x="-7" y="-52" width="14" height="10" rx="2.5" fill="#ea8a81" stroke="#254638" stroke-width="2"/>
    <path d="M-7 10L0 24L7 10Z" fill="#fbe2b4" stroke="#254638" stroke-width="2" stroke-linejoin="round"/>
    <path d="M-2.6 18.8L0 24L2.6 18.8Z" fill="#254638"/>
  </g>
  <g transform="translate(36 68)">
    <rect x="0" y="0" width="40" height="40" rx="11" fill="#fffefa" stroke="#254638" stroke-width="2.4"/>
    <text x="20" y="27" text-anchor="middle" font-family="system-ui,sans-serif" font-size="21" font-weight="800" fill="#254638">1</text>
    <rect x="6" y="50" width="40" height="40" rx="11" fill="#ffe175" stroke="#254638" stroke-width="2.4"/>
    <text x="26" y="77" text-anchor="middle" font-family="system-ui,sans-serif" font-size="21" font-weight="800" fill="#6a3805">4</text>
    <rect x="0" y="100" width="40" height="40" rx="11" fill="#fffefa" stroke="#254638" stroke-width="2.4"/>
    <text x="20" y="127" text-anchor="middle" font-family="system-ui,sans-serif" font-size="21" font-weight="800" fill="#1b7a4e">9</text>
  </g>
</svg>`;
