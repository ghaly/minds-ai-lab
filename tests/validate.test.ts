import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDate, isWebUrl, validateContent, type Content } from '../src/lib/validate.ts';

const base = (): Content => ({
  site: { name: 'Lab', university: 'U', mission: 'M', numbers: [], contact: { email: '[à confirmer]' }, links: { github: '' } },
  themes: [{ id: 'energy', title: 'Énergie', summary: '' }],
  team: [], projects: [], news: [], datasets: [], openings: [], publications: [],
});
const check = (extra: Partial<Content>, exists = true) => validateContent({ ...base(), ...extra }, () => exists);

test('un contenu correct ne produit aucun message', () => {
  assert.deepEqual(check({
    team: [{ name: 'Test', role: 'phd', themes: ['energy'], photo: 'a.jpg', email: 'a@b.mr' }],
    news: [{ slug: 'essai-1', date: '2026-12-21', title: { fr: 'Essai' } }],
  }), []);
});

test('refuse les adresses dangereuses ou incomplètes', () => {
  for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', 'www.exemple.org', 'https://a b.org', '//exemple.org']) assert.equal(isWebUrl(bad), false, bad);
  assert.equal(isWebUrl('https://exemple.org/a?b=1'), true);
  assert.equal(check({ site: { ...base().site, links: { github: 'javascript:alert(1)' } } }).length, 1);
});

test('refuse les dates impossibles', () => {
  assert.equal(isDate('2026-02-30'), false);
  assert.equal(isDate('21/12/2026'), false);
  assert.equal(isDate('2028-02-29'), true);
});

test('signale un axe inconnu, une photo absente, un rôle inconnu et un doublon', () => {
  assert.match(check({ projects: [{ id: 'p', theme: 'energie', title: 'P' }] })[0], /energie.*n'existe pas/);
  assert.match(check({ team: [{ name: 'T', role: 'phd', photo: 'x.jpg' }] }, false)[0], /introuvable/);
  assert.match(check({ team: [{ name: 'T', role: 'chef' as never }] })[0], /role/);
  const n = { slug: 'a', date: '2026-01-01', title: 'A' };
  assert.match(check({ news: [n, n] })[0], /deux fois/);
});

test('signale une information obligatoire du laboratoire laissée vide', () => {
  assert.match(check({ site: { ...base().site, mission: '' } })[0], /mission.*vide/);
});
