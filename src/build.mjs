// Builds www/index.html from src/: one page, one script, the same file the app has always shipped.
//   src/shell.html   the page, with /*@CSS@*/ and /*@JS@*/ where the styles and the script go
//   src/css/*.css    styles, joined in file-name order
//   src/engine/*.ts  pure logic (dates, doses, stock), bundled as the global `Engine`
//   src/app/*.js     the app, joined in file-name order inside one function scope
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const read = f => fs.readFileSync(f, 'utf8');
const list = (dir, ext) => fs.readdirSync(dir).filter(f => f.endsWith(ext)).sort().map(f => path.join(dir, f));

async function engineBundle() {
  const entry = path.join(here, 'engine', 'index.ts');
  if (!fs.existsSync(entry)) return '';
  const esbuild = await import('esbuild');
  const r = await esbuild.build({entryPoints: [entry], bundle: true, write: false, format: 'iife', globalName: 'Engine',
    target: 'es2017', charset: 'utf8', legalComments: 'none'});
  // the same engine as a module, for the unit tests
  await esbuild.build({entryPoints: [entry], bundle: true, format: 'esm', target: 'es2020', outfile: path.join(root, 'build', 'engine.mjs'), logLevel: 'silent'});
  return r.outputFiles[0].text.trimEnd() + '\n';
}

const css = list(path.join(here, 'css'), '.css').map(read).join('').replace(/\n$/, '');
const app = list(path.join(here, 'app'), '.js').map(read).join('').replace(/\n$/, '');
const engine = await engineBundle();
const js = "<script>\n(function(){\n'use strict';\n" + engine + app + '\n})();';
let shell = read(path.join(here, 'shell.html'));
shell = shell.replace('<style>\n/*@CSS@*/', () => '<style>\n' + css).replace('<script>\n/*@JS@*/', () => js);
// static pages (privacy policy) go next to the app, and the policy is also shown inside the app
const staticDir = path.join(here, 'static');
let privacyHtml = '';
if (fs.existsSync(staticDir)) for (const f of fs.readdirSync(staticDir)) {
  fs.copyFileSync(path.join(staticDir, f), path.join(root, 'www', f));
  if (f === 'privacy.html') privacyHtml = [...read(path.join(staticDir, f)).matchAll(/<article[\s\S]*?<\/article>/g)].map(m => m[0]).join('');
}
// the public copy of the policy for GitHub Pages (Settings → Pages → main /docs)
if (privacyHtml) { fs.mkdirSync(path.join(root, 'docs'), { recursive: true }); fs.copyFileSync(path.join(staticDir, 'privacy.html'), path.join(root, 'docs', 'index.html')); }
shell = shell.replace('/*@PRIVACY@*/""', () => JSON.stringify(privacyHtml));
const out = path.join(root, 'www', 'index.html');
const before = fs.existsSync(out) ? read(out) : '';
fs.writeFileSync(out, shell);
console.log('built www/index.html', (shell.length / 1024).toFixed(0) + ' KB', before === shell ? '(unchanged)' : '(changed)');
