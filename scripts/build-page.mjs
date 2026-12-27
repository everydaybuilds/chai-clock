// Packs src/ and data/data.js into one file, index.html, that works wherever it is opened.
// Run: node scripts/build-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

export function buildPage() {
  const html = read('src/page.html')
    .replace('<!doctype html>', () => '<!doctype html>\n<!-- Made by scripts/build-page.mjs from the files in src/ and data/. Do not edit by hand. -->')
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => `<style>\n${read('src/' + f)}</style>`)
    .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => {
      const code = read(f.startsWith('../') ? f.slice(3) : 'src/' + f);
      if (/<\/script/i.test(code)) throw new Error(`${f} contains a closing script tag`);
      return `<script>\n${code}</script>`;
    });
  if (/<script src=|<link rel="stylesheet"/.test(html)) throw new Error('A file was left out of the page');
  return html;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  writeFileSync(new URL('../index.html', import.meta.url), buildPage());
  console.log('index.html is up to date');
}
