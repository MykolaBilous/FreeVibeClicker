// Shared atlas for the turret, gates, shells and effects.
export const SPRITE_TILE = 224;
export const SHELL_CONTENT_PX = 196; // Exact normalized outer diameter of shells 0..5 inside 224x224 tile

// Tile indices inside games/bastion/sprites.webp (4 columns x 3 rows):
// 0..5: Elemental artillery shells (flame, lightning, crystal, frost, arcane, sonic)
// 6: Stone tower battlement gear base
// 7: Rotating brass-and-iron cannon turret (+X barrel, pivot at 0.39, 0.50)
// 8: Armored supply tunnel hatch
// 9: Citadel reactor core vault
// 10: Cannon muzzle blast star
// 11: Golden cascade shockwave ring
export const SPRITE_INDEX = {
  TOWER_BASE: 6,
  CANNON: 7,
  HATCH: 8,
  CORE: 9,
  MUZZLE_FLASH: 10,
  SHOCKWAVE: 11
};

export function spriteRect(index) {
  const col = index % 4;
  const row = (index / 4) | 0;
  return {
    sx: col * SPRITE_TILE,
    sy: row * SPRITE_TILE,
    sw: SPRITE_TILE,
    sh: SPRITE_TILE
  };
}

let sprites;
let guardians;
const scenes = new Map();
const listeners = new Set();

function loadImage(src) {
  const entry = {img: new Image(), ready: false};
  entry.img.decoding = 'async';
  entry.img.onload = () => {
    entry.ready = true;
    for (const fn of listeners) fn();
  };
  entry.img.src = 'games/bastion/' + src + '.webp';
  return entry;
}

export function loadBastionArt(onLoad) {
  sprites ??= loadImage('sprites');
  guardians ??= loadImage('guardians');
  listeners.add(onLoad);
  return {
    sprites,
    guardians,
    scene(id, portrait) {
      if (['temple','machine','roots','sky'].includes(id)) portrait = false;
      const key = id + (portrait ? '-tall' : '');
      if (!scenes.has(key)) {
        // Keep both orientations of the current arena without retaining 16 decoded panoramas.
        if (scenes.size >= 2) scenes.delete(scenes.keys().next().value);
        scenes.set(key, loadImage('scenes/' + key));
      }
      return scenes.get(key);
    },
    dispose() {
      listeners.delete(onLoad);
    }
  };
}
