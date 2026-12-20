// Crisp vector cover illustration for the Zuma catalog card (zero runtime filters).
const trackMarbles = [
  // [cx, cy, fill, rim, hi, symbolPath]
  [68, 72, '#e84a5f', '#8e1c2c', '#ffb3bd', '<circle cx="0" cy="0" r="4.2" fill="none" stroke="#fff7f8" stroke-width="1.8"/>'],
  [92, 55, '#e84a5f', '#8e1c2c', '#ffb3bd', '<circle cx="0" cy="0" r="4.2" fill="none" stroke="#fff7f8" stroke-width="1.8"/>'],
  [120, 44, '#f5a623', '#965907', '#ffe29e', '<polygon points="0,-4.8 4.4,3.4 -4.4,3.4" fill="none" stroke="#fffaf0" stroke-width="1.7" stroke-linejoin="round"/>'],
  [150, 39, '#2bb673', '#13613b', '#9ef0c5', '<rect x="-3.6" y="-3.6" width="7.2" height="7.2" transform="rotate(45)" fill="none" stroke="#f2fff8" stroke-width="1.7"/>'],
  [181, 38, '#2bb673', '#13613b', '#9ef0c5', '<rect x="-3.6" y="-3.6" width="7.2" height="7.2" transform="rotate(45)" fill="none" stroke="#f2fff8" stroke-width="1.7"/>'],
  // Gap where matching emerald marble is shooting in!
  [234, 43, '#2bb673', '#13613b', '#9ef0c5', '<rect x="-3.6" y="-3.6" width="7.2" height="7.2" transform="rotate(45)" fill="none" stroke="#f2fff8" stroke-width="1.7"/>'],
  [264, 53, '#3b82f6', '#18438f', '#a9ccff', '<path d="M-4.2,0h8.4M0,-4.2v8.4" stroke="#f2f7ff" stroke-width="1.8" stroke-linecap="round"/>'],
  [292, 69, '#3b82f6', '#18438f', '#a9ccff', '<path d="M-4.2,0h8.4M0,-4.2v8.4" stroke="#f2f7ff" stroke-width="1.8" stroke-linecap="round"/>'],
  [316, 92, '#9b5de5', '#51238a', '#dbbaff', '<polygon points="0,-4.8 1.5,-1.5 5,-1.1 2.3,1.3 3.1,4.7 0,2.9 -3.1,4.7 -2.3,1.3 -5,-1.1 -1.5,-1.5" fill="#faf5ff"/>'],
  [331, 121, '#f5a623', '#965907', '#ffe29e', '<polygon points="0,-4.8 4.4,3.4 -4.4,3.4" fill="none" stroke="#fffaf0" stroke-width="1.7" stroke-linejoin="round"/>'],
  [334, 153, '#f5a623', '#965907', '#ffe29e', '<polygon points="0,-4.8 4.4,3.4 -4.4,3.4" fill="none" stroke="#fffaf0" stroke-width="1.7" stroke-linejoin="round"/>'],
  [322, 183, '#e84a5f', '#8e1c2c', '#ffb3bd', '<circle cx="0" cy="0" r="4.2" fill="none" stroke="#fff7f8" stroke-width="1.8"/>'],
  [296, 205, '#e84a5f', '#8e1c2c', '#ffb3bd', '<circle cx="0" cy="0" r="4.2" fill="none" stroke="#fff7f8" stroke-width="1.8"/>']
];

const renderMarble = ([cx, cy, fill, rim, hi, sym]) => `
  <g transform="translate(${cx} ${cy})">
    <circle cx="0" cy="2.2" r="14.2" fill="#172d26" opacity=".22"/>
    <circle cx="0" cy="0" r="14" fill="${fill}" stroke="${rim}" stroke-width="2.2"/>
    ${sym}
    <ellipse cx="-4.4" cy="-5.2" rx="4.6" ry="2.7" transform="rotate(-28 -4.4 -5.2)" fill="${hi}" opacity=".82"/>
  </g>`;

export const coverSvg = `<svg viewBox="0 0 400 250" aria-hidden="true">
  <ellipse cx="200" cy="134" rx="166" ry="102" fill="#b7d8cb" opacity=".42"/>
  <path d="M54 98C66 50 128 36 202 38C280 40 338 82 334 150C330 202 276 222 212 218C144 214 96 188 98 144C100 108 134 90 168 92"
        fill="none" stroke="#234438" stroke-width="31" stroke-linecap="round"/>
  <path d="M54 98C66 50 128 36 202 38C280 40 338 82 334 150C330 202 276 222 212 218C144 214 96 188 98 144C100 108 134 90 168 92"
        fill="none" stroke="#dcece4" stroke-width="24" stroke-linecap="round"/>
  <path d="M54 98C66 50 128 36 202 38C280 40 338 82 334 150C330 202 276 222 212 218C144 214 96 188 98 144C100 108 134 90 168 92"
        fill="none" stroke="#7aa392" stroke-width="2.2" stroke-dasharray="7 8" stroke-linecap="round"/>
  <g transform="translate(168 92)">
    <circle r="19" fill="#1b332b" stroke="#2e594a" stroke-width="3"/>
    <circle r="11" fill="#0f1f1a"/>
    <path d="M-7 -3C-3 -9 5 -8 8 -1C10 5 4 10 -3 8" fill="none" stroke="#f3c65f" stroke-width="2.2" stroke-linecap="round"/>
  </g>
  ${trackMarbles.map(renderMarble).join('')}
  <line x1="201" y1="138" x2="207" y2="52" stroke="#d97706" stroke-width="2.6" stroke-dasharray="5 6" stroke-linecap="round"/>
  <circle cx="208" cy="40" r="15.5" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="4 4"/>
  ${renderMarble([205, 86, '#2bb673', '#13613b', '#9ef0c5', '<rect x="-3.6" y="-3.6" width="7.2" height="7.2" transform="rotate(45)" fill="none" stroke="#f2fff8" stroke-width="1.7"/>'])}
  <g transform="translate(200 156) rotate(-86)">
    <circle cx="-2" cy="3" r="30" fill="#173027" opacity=".24"/>
    <circle cx="0" cy="0" r="28" fill="#2c5545" stroke="#183228" stroke-width="3"/>
    <circle cx="0" cy="0" r="20" fill="#3d705c" stroke="#9fd3bc" stroke-width="1.6"/>
    <path d="M12 -14L29 -8L29 8L12 14Z" fill="#254638" stroke="#183228" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="-11" cy="0" r="7.5" fill="#e84a5f" stroke="#8e1c2c" stroke-width="1.8"/>
    <circle cx="17" cy="0" r="11" fill="#2bb673" stroke="#13613b" stroke-width="2"/>
    <circle cx="4" cy="-12" r="3.4" fill="#fffefa"/>
    <circle cx="5" cy="-12" r="1.6" fill="#183228"/>
    <circle cx="4" cy="12" r="3.4" fill="#fffefa"/>
    <circle cx="5" cy="12" r="1.6" fill="#183228"/>
  </g>
</svg>`;
