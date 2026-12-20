// Session-wide cached WebP sprite & arena sheets for Color Bastion (loaded once per app session).
export const SPRITE_TILE = 224;
export const SHELL_CONTENT_PX = 196; // Exact normalized outer diameter of shells 0..5 inside 224x224 tile
export const ARENA_CELL_W = 456;
export const ARENA_CELL_H = 384;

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

export function arenaRect(arenaIndex) {
  const idx = ((arenaIndex % 6) + 6) % 6;
  const col = idx % 3;
  const row = (idx / 3) | 0;
  return {
    sx: col * ARENA_CELL_W,
    sy: row * ARENA_CELL_H,
    sw: ARENA_CELL_W,
    sh: ARENA_CELL_H
  };
}

let cached = null;
const listeners = new Set();

export function loadBastionArt(onLoad) {
  if (!cached && typeof Image !== 'undefined') {
    const sprites = {img: new Image(), ready: false};
    const arenas = {img: new Image(), ready: false};
    const notify = () => {
      for (const fn of listeners) fn();
    };
    sprites.img.decoding = 'async';
    sprites.img.onload = () => {
      sprites.ready = true;
      notify();
    };
    sprites.img.src = 'games/bastion/sprites.webp';

    arenas.img.decoding = 'async';
    arenas.img.onload = () => {
      arenas.ready = true;
      notify();
    };
    arenas.img.src = 'games/bastion/arenas.webp';

    cached = {sprites, arenas};
  }
  if (onLoad) listeners.add(onLoad);
  return {
    sprites: cached?.sprites ?? {img: null, ready: false},
    arenas: cached?.arenas ?? {img: null, ready: false},
    dispose() {
      if (onLoad) listeners.delete(onLoad);
    }
  };
}
