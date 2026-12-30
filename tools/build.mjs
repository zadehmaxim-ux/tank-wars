// Packs the whole game into one file: dist/index.html. Handy for Cloudflare Drop or for sending it to someone.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const tunes = fs.readdirSync(path.join(root, 'audio')).filter(f => f.endsWith('.mp3'));
const music =
  'window.tankTunes={' +
  tunes.map(f => `${path.basename(f, '.mp3')}:'${fs.readFileSync(path.join(root, 'audio', f)).toString('base64')}'`).join(',') +
  '};';
const html = read('index.html')
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>/g, '')
  .replace('<link rel="stylesheet" href="css/style.css?v=24">', () => `<style>\n${read('css/style.css')}</style>\n<script>${music}</script>`)
  .replace(/<script src="([^"?]+)[^"]*"><\/script>/g, (_, f) => `<script>${safe(read(f))}</script>`);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/index.html'), html);
console.log('dist/index.html', (html.length / 1e6).toFixed(2), 'MB');
