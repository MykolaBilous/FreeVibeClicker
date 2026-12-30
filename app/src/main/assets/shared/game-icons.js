export function menuIcon(path) {
  return `<svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
}

export const actionIcons = {
  zoom: menuIcon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6M7 10h6m-3-3v6'),
  zoomOut: menuIcon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6M7 10h6'),
  fit: menuIcon('M3 5h18v14H3zM3 12h5m-2-2 2 2-2 2m15-2h-5m2-2-2 2 2 2'),
  accept: menuIcon('M4 12l5 5L20 6'),
  heart: menuIcon('M12 21 3.6 12.6a5.7 5.7 0 0 1 8.4-7.7 5.7 5.7 0 0 1 8.4 7.7Z'),
  hint: menuIcon('M9 16c0-2-3-3.3-3-7a6 6 0 0 1 12 0c0 3.7-3 5-3 7ZM9.5 19h5M11 22h2'),
  recenter: menuIcon('M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5m-4-7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z'),
  notes: menuIcon('M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z'),
  erase: menuIcon('m7 21-4.3-4.3a2 2 0 0 1 0-2.8L14.6 2a2 2 0 0 1 2.8 0l4.6 4.6a2 2 0 0 1 0 2.8L13 18.4M5 21h15'),
  undo: menuIcon('M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12'),
  swap: menuIcon('M7 7h11l-3-3m3 3-3 3M17 17H6l3-3m-3 3 3 3'),
  stars: menuIcon('m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'),
  tap: menuIcon('M8 10a5 5 0 1 1 10-1M5 15l4 5a4 4 0 0 0 3 1h3a4 4 0 0 0 4-3l1-6-6-2V7a1.5 1.5 0 0 0-3 0v8l-3-2q-2-1-3 2Z')
};
