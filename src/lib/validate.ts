// Contrôle du contenu de src/data. Chaque problème est décrit en français,
// avec le fichier et l'entrée concernés, pour être corrigé sans connaître le code.
import type { Dataset, Localized, Member, NewsItem, Opening, Project, Site, Theme } from './data';
import type { Publication } from './bibtex';

export interface Content {
  site: Site; themes: Theme[]; team: Member[]; projects: Project[];
  news: NewsItem[]; datasets: Dataset[]; openings: Opening[]; publications: Publication[];
}

const TODO = '[à confirmer]';
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

/** Seules les adresses web normales sont acceptées (jamais « javascript: », « data: »…). */
export function isWebUrl(value: string): boolean {
  if (/\s/.test(value)) return false;
  try {
    return ['https:', 'http:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const name = (v: Localized | undefined): string => (typeof v === 'string' ? v : v?.fr) ?? '';

export function validateContent(c: Content, fileExists: (path: string) => boolean): string[] {
  const out: string[] = [];
  const themeIds = new Set(c.themes.map((t) => t.id));

  const url = (where: string, field: string, v?: string | null) => {
    if (v && !isWebUrl(v)) out.push(`${where} : « ${field} » doit être une adresse commençant par https:// (reçu : ${v}).`);
  };
  const links = (where: string, all?: Record<string, string> | null) =>
    Object.entries(all ?? {}).forEach(([k, v]) => url(where, k, v));
  const email = (where: string, v?: string | null) => {
    if (v && !v.includes(TODO) && !EMAIL.test(v)) out.push(`${where} : adresse e-mail incorrecte (${v}).`);
  };
  const theme = (where: string, id: string) => {
    if (!themeIds.has(id)) out.push(`${where} : l'axe « ${id} » n'existe pas dans themes.yaml (axes connus : ${[...themeIds].join(', ')}).`);
  };
  const oneOf = (where: string, field: string, v: string | undefined, allowed: string[]) => {
    if (!v || !allowed.includes(v)) out.push(`${where} : « ${field} » doit valoir ${allowed.join(', ')} (reçu : ${v ?? 'rien'}).`);
  };
  const title = (where: string, v?: Localized) => { if (!name(v).trim()) out.push(`${where} : titre français manquant.`); };
  const file = (where: string, path: string) => { if (!fileExists(path)) out.push(`${where} : le fichier public/${path} est introuvable.`); };
  const ids = (where: string, all: string[]) => all.forEach((id, i) => {
    if (!ID.test(id ?? '')) out.push(`${where} : identifiant « ${id ?? ''} » incorrect (minuscules sans accent, chiffres et tirets).`);
    else if (all.indexOf(id) !== i) out.push(`${where} : identifiant « ${id} » utilisé deux fois.`);
  });

  (['name', 'university', 'mission'] as const).forEach((k) => {
    if (!name(c.site[k]).trim()) out.push(`site.yaml : « ${k} » est vide.`);
  });
  email('site.yaml', c.site.contact.email);
  url('site.yaml', 'map_url', c.site.contact.map_url);
  links('site.yaml', c.site.links);

  ids('themes.yaml', c.themes.map((t) => t.id));
  c.themes.forEach((t) => title(`themes.yaml, ${t.id}`, t.title));

  c.team.forEach((m, i) => {
    const where = `team.yaml, ${m.name || `membre n° ${i + 1}`}`;
    if (!m.name) out.push(`${where} : nom manquant.`);
    oneOf(where, 'role', m.role, ['head', 'permanent', 'postdoc', 'engineer', 'phd', 'alumni']);
    m.themes?.forEach((id) => theme(where, id));
    if (m.photo) file(where, `images/team/${m.photo}`);
    email(where, m.email);
    links(where, m.links);
  });

  ids('projects.yaml', c.projects.map((p) => p.id));
  c.projects.forEach((p) => {
    const where = `projects.yaml, ${p.id}`;
    title(where, p.title);
    theme(where, p.theme ?? '');
    if (p.status) oneOf(where, 'status', p.status, ['ongoing', 'completed']);
    url(where, 'url', p.url);
  });

  ids('news.yaml', c.news.map((n) => n.slug));
  c.news.forEach((n) => {
    const where = `news.yaml, ${n.slug}`;
    title(where, n.title);
    if (!isDate(n.date)) out.push(`${where} : date incorrecte (« ${n.date} »), écrire "AAAA-MM-JJ" entre guillemets.`);
    if (n.image) {
      file(where, `images/news/${n.image}`);
      if (!name(n.image_alt).trim()) out.push(`${where} : décrivez l'image dans « image_alt » (pour les personnes qui ne la voient pas).`);
    }
  });

  ids('datasets.yaml', c.datasets.map((d) => d.id));
  const keys = c.publications.map((p) => p.key);
  c.datasets.forEach((d) => {
    const where = `datasets.yaml, ${d.id}`;
    title(where, d.title);
    oneOf(where, 'kind', d.kind, ['dataset', 'tool']);
    if (d.theme) theme(where, d.theme);
    if (d.cite && !keys.includes(d.cite)) out.push(`${where} : la publication « ${d.cite} » n'existe pas dans publications.bib.`);
    url(where, 'url', d.url);
  });

  c.openings.forEach((o, i) => {
    const where = `openings.yaml, offre n° ${i + 1}`;
    title(where, o.title);
    oneOf(where, 'kind', o.kind, ['internship', 'phd', 'postdoc', 'engineer']);
    if (o.deadline && !isDate(String(o.deadline))) out.push(`${where} : date limite incorrecte (« ${o.deadline} »), écrire "AAAA-MM-JJ" entre guillemets.`);
    url(where, 'url', o.url);
  });

  c.publications.forEach((p, i) => {
    const where = `publications.bib, ${p.key || 'entrée sans clé'}`;
    if (keys.indexOf(p.key) !== i) out.push(`${where} : entrée présente deux fois.`);
    if (!p.title) out.push(`${where} : titre manquant.`);
    if (!p.authors.length) out.push(`${where} : auteurs manquants.`);
    if (!/^\d{4}$/.test(p.year)) out.push(`${where} : année incorrecte (« ${p.year} »).`);
    if (p.doi && !/^(https?:\/\/(dx\.)?doi\.org\/)?10\.\d{4,}\/\S+$/.test(p.doi)) out.push(`${where} : DOI incorrect (${p.doi}).`);
    p.themes.forEach((id) => theme(where, id));
    url(where, 'url', p.url); url(where, 'pdf', p.pdf); url(where, 'code', p.code);
  });

  return out;
}
