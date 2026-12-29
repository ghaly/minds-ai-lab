// Vérifie le site construit : lancer « npm run build » avant (fait par « npm test »).
import { before, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
let pages: { file: string; html: string }[] = [];
before(() => {
  pages = readdirSync('dist', { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.html'))
    .map((file) => ({ file, html: readFileSync(join('dist', file), 'utf8') }));
  assert.ok(pages.length > 20, 'site non construit');
});

test('aucun lien ni fichier interne manquant', () => {
  const broken: string[] = [];
  for (const { file, html } of pages) {
    for (const [, target] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const [path, hash] = target.split('#');
      const local = join('dist', decodeURI(path.split('?')[0]).slice(base.length));
      const real = path.endsWith('/') ? join(local, 'index.html') : local;
      if (!path.startsWith(`${base}/`) || !existsSync(real)) broken.push(`${file} -> ${target}`);
      else if (hash && !readFileSync(real, 'utf8').includes(`id="${hash}"`)) broken.push(`${file} -> ${target} (ancre)`);
    }
  }
  assert.deepEqual(broken, []);
});

test('la mention « à confirmer » n’est jamais visible', () => {
  assert.deepEqual(pages.filter((p) => p.html.includes('à confirmer')).map((p) => p.file), []);
});

test('chaque page a sa langue, un seul titre principal et la politique de sécurité', () => {
  for (const { file, html } of pages.filter((p) => p.file !== 'index.html')) {
    assert.match(html, /<html lang="(fr|en|ar)" dir="(ltr|rtl)"/, file);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1, file);
    assert.match(html, /content-security-policy/i, file);
  }
});

test('les pages 404 et administration ne sont pas référencées', () => {
  for (const file of ['404.html', 'admin/index.html']) {
    const page = pages.find((p) => p.file === file)!.html;
    assert.match(page, /name="robots" content="noindex"/, file);
    assert.doesNotMatch(page, /rel="canonical"/, file);
  }
  assert.doesNotMatch(readFileSync('dist/sitemap.xml', 'utf8'), /admin/);
});
