import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const html = readFileSync('index.html', 'utf8');
for (const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)) new Function(match[1]);
const manifest = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.start_url, './');
assert(html.includes('本游戏由找网吧游戏工作室制作'));
for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const path = match[1].split('?')[0];
  if (!path.startsWith('#') && !path.includes(':')) assert(existsSync(path), `Missing asset: ${path}`);
}
let count = 0;
for (const match of html.matchAll(/<link rel="apple-touch-startup-image" media="([^"]+)" href="([^"]+)"/g)) {
  const [, media, path] = match;
  const width = Number(media.match(/device-width: (\d+)/)[1]);
  const height = Number(media.match(/device-height: (\d+)/)[1]);
  const ratio = Number(media.match(/device-pixel-ratio: (\d+)/)[1]);
  const png = readFileSync(path);
  assert.equal(png.readUInt32BE(16), width * ratio, path);
  assert.equal(png.readUInt32BE(20), height * ratio, path);
  assert.equal(png[25], 2, 'Launch screens must be opaque RGB');
  count++;
}
assert.equal(count, 13);
for (const icon of manifest.icons) {
  const png = readFileSync(icon.src);
  assert.equal(png.readUInt32BE(16), Number(icon.sizes.split('x')[0]));
  assert.equal(png[25], 2, 'Icons must be opaque RGB');
}
console.log('PASS: game scripts, manifest, relative URLs, opaque icons and 13 pixel-exact iPhone launch screens.');
