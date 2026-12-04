import { mkdir, cp, rm, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url), dist = new URL('dist/', root);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const name of ['index.html', 'style.css', 'src']) await cp(new URL(name, root), new URL(name, dist), {recursive: true});
// Reuse a cached asset only when its content is unchanged.
let html = await readFile(new URL('index.html', dist), 'utf8');
for (const name of ['style.css', 'src/app.js']) {
  const hash = createHash('sha256').update(await readFile(new URL(name, dist))).digest('hex').slice(0,12);
  html = html.replace(`./${name}`, `./${name}?v=${hash}`);
}
await writeFile(new URL('index.html', dist), html);
console.log('Готово: dist/. Все ресурсы используют относительные пути.');
