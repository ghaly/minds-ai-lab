// Vérifie que les formulaires de l'espace d'administration (.pages.yml) correspondent aux fichiers de src/data.
// À l'enregistrement, une clé absente des formulaires serait effacée : ce test l'empêche.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { dropEmpty, fileName } from '../src/lib/clean.ts';

type Field = { name: string; type?: string; component?: string; required?: boolean; list?: unknown; fields?: Field[]; pattern?: { regex: string }; options?: { values?: { value: string }[]; media?: string; collection?: string } };
type Entry = Field & { path: string; format?: string };
const config = load(readFileSync('.pages.yml', 'utf8')) as { content: Entry[]; media: { name: string; input: string }[]; components: Record<string, Field> };
const resolve = (f: Field): Field => {
  if (!f.component) return f;
  assert.ok(config.components[f.component], `composant inconnu : ${f.component}`);
  return { ...config.components[f.component], ...f };
};

function compare(fields: Field[], value: Record<string, unknown>, where: string, out: string[]) {
  const known = new Map(fields.map((f) => [f.name, resolve(f)]));
  for (const [key, v] of Object.entries(value)) {
    const field = known.get(key);
    if (!field) { out.push(`${where}.${key} : absent de .pages.yml`); continue; }
    if (v == null || v === '') continue;
    if (field.fields) for (const item of field.list ? v as object[] : [v]) compare(field.fields, item as Record<string, unknown>, `${where}.${key}`, out);
    if (field.pattern && !new RegExp(field.pattern.regex).test(String(v))) out.push(`${where}.${key} : « ${v} » serait refusé par le formulaire`);
    if (field.options?.values && !field.options.values.some((o) => o.value === v)) out.push(`${where}.${key} : « ${v} » absent de la liste`);
  }
  for (const f of known.values()) if (f.required && (value[f.name] == null || value[f.name] === '')) out.push(`${where}.${f.name} : obligatoire mais vide`);
}

test('chaque clé de src/data a son champ dans les formulaires', () => {
  const out: string[] = [];
  for (const entry of config.content) {
    assert.ok(existsSync(entry.path), entry.path);
    if (!entry.fields) continue;
    const data = load(readFileSync(entry.path, 'utf8')) as Record<string, unknown> | Record<string, unknown>[];
    assert.equal(Array.isArray(data), !!entry.list, entry.path);
    for (const item of Array.isArray(data) ? data : [data]) compare(entry.fields, item, entry.name, out);
  }
  assert.deepEqual(out, []);
});

test('dossiers d’images et listes liées existent', () => {
  for (const m of config.media) assert.ok(existsSync(m.input), m.input);
  const media = config.media.map((m) => m.name), lists = config.content.filter((c) => c.list).map((c) => c.name);
  for (const f of [...config.content.flatMap((c) => c.fields ?? []), ...Object.values(config.components)].map(resolve)) {
    if (f.type === 'image') assert.ok(media.includes(f.options?.media ?? ''), f.name);
    if (f.type === 'reference') assert.ok(lists.includes(f.options?.collection ?? ''), f.name);
  }
});

test('nettoie les champs vides et les chemins d’images enregistrés par les formulaires', () => {
  assert.deepEqual(dropEmpty([{ a: '', b: null, c: { fr: ' ', en: '' }, d: ['', 'x'], e: 0, f: false }]), [{ d: ['x'], e: 0, f: false }]);
  assert.equal(fileName('/images/team/a.jpg'), 'a.jpg');
  assert.equal(fileName('a.jpg'), 'a.jpg');
  assert.equal(fileName(undefined), undefined);
});
