// Track opening order because settings can cover a game dialog earlier in the DOM.
let layers = [];
function openLayers() {
  layers = layers.filter(dialog => dialog.isConnected && dialog.open);
  return layers;
}

export function showDialog(dialog) {
  if (dialog.open) return;
  openLayers().push(dialog);
  dialog.showModal();
}

export function dismissDialog() {
  const dialog = openLayers().at(-1);
  if (!dialog) return false;
  dialog.close();
  return true;
}

function onBackdrop(event) {
  if (!(event.target instanceof HTMLDialogElement)) return false;
  const box = event.target.getBoundingClientRect();
  return event.clientX < box.left || event.clientX >= box.right ||
    event.clientY < box.top || event.clientY >= box.bottom;
}

let pressedBackdrop;
document.addEventListener('pointerdown', event => {
  pressedBackdrop = onBackdrop(event) ? event.target : null;
});
document.addEventListener('pointercancel', () => { pressedBackdrop = null; });
document.addEventListener('click', event => {
  const closeButton = event.target.closest('[data-close]');
  if (closeButton) closeButton.closest('dialog').close();
  else if (event.target === pressedBackdrop && onBackdrop(event)) event.target.close();
  pressedBackdrop = null;
});
