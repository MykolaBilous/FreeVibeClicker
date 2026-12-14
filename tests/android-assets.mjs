import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';

const main = new URL('../app/src/main/', import.meta.url);
const activity = await readFile(new URL('java/com/freevibeclickers/game/MainActivity.java', main), 'utf8');
const paths = new Set([...activity.matchAll(/case "\/([^"]+)":/g)].map(match => match[1]));
for (const file of await readdir(new URL('assets/', main), {recursive: true})) {
  if (/\.(js|png|webp)$/.test(file)) {
    assert.ok(paths.has(file.replaceAll('\\', '/')), `WebView cannot load ${file}`);
  }
}
console.log('Android WebView module list passed');
