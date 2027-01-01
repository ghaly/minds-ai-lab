import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBibtex } from '../src/lib/bibtex.ts';

test('lit une entrée complète (accolades imbriquées, axes, DOI)', () => {
  const [p] = parseBibtex(`@article{a1,
    title = {Un {Titre} d'essai}, author = {Dupont, Anne and Karim Essai},
    journal = "Revue", year = 2025, doi = {10.1234/abc}, theme = {energy, sign-language}
  }`);
  assert.equal(p.title, "Un Titre d'essai");
  assert.deepEqual(p.authors, ['Anne Dupont', 'Karim Essai']);
  assert.equal(p.year, '2025');
  assert.equal(p.venue, 'Revue');
  assert.deepEqual(p.themes, ['energy', 'sign-language']);
});

test('convertit les accents LaTeX, majuscules comprises', () => {
  const title = (s: string) => parseBibtex(`@misc{k, title = {${s}}, year = {2025}}`)[0].title;
  assert.equal(title(String.raw`Pr\'evision \'Energie`), 'Prévision Énergie');
  assert.equal(title(String.raw`Fran\c{c}ais na{\"\i}ve \^Ile`), 'Français naïve Île');
  assert.equal(title(String.raw`Ha\v{c}ek stra{\ss}e S{\o}ren`), 'Haček straße Søren');
  assert.equal(title(String.raw`Vent \& soleil 50\%`), 'Vent & soleil 50%');
});

test('ignore les lignes commentées et trie par année décroissante', () => {
  const src = `% @article{non, title={Non}}\n@misc{vieux, title={A}, year={2020}}\n@misc{neuf, title={B}, year={2024}}`;
  assert.deepEqual(parseBibtex(src).map((p) => p.key), ['neuf', 'vieux']);
});

test('signale une accolade manquante au lieu de perdre des publications', () => {
  assert.throws(() => parseBibtex('\n@article{cassee, title = {Oubli, year = {2025}}\n@misc{suite, title={B}, year={2024}}'), /ligne 2.*cassee/);
});

test('comprend les exports de Google Scholar et HAL (« and others », organismes, « \_ » dans les liens)', () => {
  const [p] = parseBibtex(String.raw`@article{a, title={T}, year={2025}, author={Doe, Jane and King, Jr., Martin and {Institut A and B} and others},
    doi={10.1007/978-3{\_}12}, url={https://exemple.org/a\_b?x=1\&y=2}}`);
  assert.deepEqual(p.authors, ['Jane Doe', 'Martin King Jr.', 'Institut A and B', 'et al.']);
  assert.equal(p.doi, '10.1007/978-3_12');
  assert.equal(p.url, 'https://exemple.org/a_b?x=1&y=2');
});
