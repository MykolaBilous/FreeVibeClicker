import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';

const main = new URL('../app/src/main/', import.meta.url);
const manifest = await readFile(new URL('AndroidManifest.xml', main), 'utf8');
const changes = manifest.match(/<activity\b[^>]*android:configChanges="([^"]+)"/)?.[1].split('|') ?? [];
for (const change of ['orientation', 'screenSize', 'smallestScreenSize', 'screenLayout']) {
  assert.ok(changes.includes(change), `Rotation could recreate the WebView without ${change}`);
}
const activity = await readFile(new URL('java/com/freevibeclickers/game/MainActivity.java', main), 'utf8');
const paths = new Set([...activity.matchAll(/case "\/([^"]+)":/g)].map(match => match[1]));
for (const file of await readdir(new URL('assets/', main), {recursive: true})) {
  if (/\.(js|css|png|webp|mp3|ogg|woff2)$/.test(file)) {
    assert.ok(paths.has(file.replaceAll('\\', '/')), `WebView cannot load ${file}`);
  }
}
console.log('Android WebView module list passed');
