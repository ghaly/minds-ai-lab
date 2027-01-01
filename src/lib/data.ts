// Lecture des fichiers de contenu (src/data) et petites fonctions utiles.
import { existsSync } from 'node:fs';
import { load } from 'js-yaml';
import { defaultLang, typo, type Lang } from '../i18n/ui';
import { parseBibtex, type Publication } from './bibtex';
import { validateContent } from './validate';
import { dropEmpty, fileName } from './clean';

import siteRaw from '../data/site.yaml?raw';
import themesRaw from '../data/themes.yaml?raw';
import teamRaw from '../data/team.yaml?raw';
import projectsRaw from '../data/projects.yaml?raw';
import newsRaw from '../data/news.yaml?raw';
import datasetsRaw from '../data/datasets.yaml?raw';
import openingsRaw from '../data/openings.yaml?raw';
import bibRaw from '../data/publications.bib?raw';

export type Localized = string | Partial<Record<Lang, string>>;

export interface Site {
  name: string;
  university: Localized;
  motto?: string;
  mission: Localized;
  numbers: { value?: string | number | null; label: Localized }[];
  contact: { email?: string; phone?: string; address?: Localized; map_url?: string };
  links: Record<string, string>;
}
export interface Theme { id: string; icon?: string; title: Localized; short?: Localized; summary: Localized }
export type Role = 'head' | 'permanent' | 'postdoc' | 'engineer' | 'phd' | 'alumni';
export interface Member {
  name: string; role: Role; title?: Localized; bio?: Localized; photo?: string;
  themes?: string[]; email?: string; links?: Record<string, string>;
}
export interface Project {
  id: string; theme?: string; status?: 'ongoing' | 'completed'; start?: string; end?: string;
  title: Localized; summary?: Localized; funders?: string[]; partners?: string[]; url?: string;
}
export interface NewsItem { slug: string; date: string; title: Localized; summary?: Localized; body?: Localized; image?: string; image_alt?: Localized }
export interface Dataset { id: string; kind: 'dataset' | 'tool'; theme?: string; title: Localized; summary?: Localized; license?: string; url?: string; cite?: string }
export interface Opening { kind: 'internship' | 'phd' | 'postdoc' | 'engineer'; deadline?: string; title: Localized; summary?: Localized; url?: string }

function yaml<T>(raw: string, file: string): T {
  try {
    return (load(raw) ?? []) as T;
  } catch (e) {
    throw new Error(`Erreur de syntaxe dans src/data/${file} : ${(e as Error).message}`);
  }
}

/** Fichier contenant une liste de fiches. */
const yamlList = <T>(raw: string, file: string) => dropEmpty(yaml<T[]>(raw, file));

const siteData = dropEmpty(yaml<Partial<Site>>(siteRaw, 'site.yaml'));
/** Une rubrique entièrement vidée dans le formulaire ne doit pas bloquer la publication. */
export const site: Site = { name: '', university: '', mission: '', ...siteData, numbers: siteData.numbers ?? [], contact: siteData.contact ?? {}, links: siteData.links ?? {} };
export const themes = yamlList<Theme>(themesRaw, 'themes.yaml');
const allMembers = yamlList<Member>(teamRaw, 'team.yaml').map((m) => ({ ...m, photo: fileName(m.photo) }));
export const team = allMembers.filter((m) => m.name && !m.name.includes('[à confirmer]'));
export const projects = yamlList<Project>(projectsRaw, 'projects.yaml');
export const news = yamlList<NewsItem>(newsRaw, 'news.yaml')
  .map((n) => ({ ...n, date: String(n.date), image: fileName(n.image) }))
  .sort((a, b) => b.date.localeCompare(a.date));
export const datasets = yamlList<Dataset>(datasetsRaw, 'datasets.yaml');
const allOpenings = yamlList<Opening>(openingsRaw, 'openings.yaml');
/** Offres dont la date limite n'est pas dépassée (vérifié à chaque publication du site). */
const today = new Date().toISOString().slice(0, 10);
export const openings = allOpenings.filter((o) => !o.deadline || String(o.deadline) >= today);
export const publications: Publication[] = parseBibtex(bibRaw);

// Une erreur dans src/data arrête la construction du site avec un message clair,
// plutôt que de publier une page incomplète.
const problems = validateContent(
  { site, themes, team: allMembers, projects, news, datasets, openings: allOpenings, publications },
  (path) => existsSync(`public/${path}`),
);
if (problems.length) throw new Error(`Contenu à corriger dans src/data :\n- ${problems.join('\n- ')}`);

/** Choisit la bonne langue d'un champ traduit ; repli sur le français. */
export function tr(value: Localized | undefined, lang: Lang): string {
  if (value == null) return '';
  if (typeof value === 'string') return typo(value, lang);
  if (value[lang]) return typo(value[lang], lang);
  return typo(value[defaultLang] ?? '', defaultLang) || Object.values(value).find(Boolean) || '';
}

/** Adresse interne, en tenant compte du sous-dossier GitHub Pages. */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.replace(/^\//, '');
  return `${base}/${clean}${clean && !clean.endsWith('/') && !clean.includes('.') ? '/' : ''}`;
}

export function pageUrl(lang: Lang, page = ''): string {
  return url(page ? `${lang}/${page}/` : `${lang}/`);
}

export function formatDate(iso: string, lang: Lang): string {
  const d = new Date(iso + 'T12:00:00');
  if (isNaN(d.getTime())) return iso;
  const locale = lang === 'ar' ? 'ar-MR-u-nu-latn' : lang === 'en' ? 'en-GB' : 'fr-FR';
  return d.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' });
}

export function themeById(id?: string) {
  return themes.find((t) => t.id === id);
}

/** Nom court d'un axe pour les étiquettes et les filtres ; à défaut, son titre. */
export const themeLabel = (th: Theme, lang: Lang) => plain(tr(th.short ?? th.title, lang));

/** Grille adaptée au nombre de cartes, pour ne pas laisser une carte seule sur sa ligne. */
export const gridCols = (n: number) => n === 1 ? '' : n % 3 === 0 ? 'grid--3' : 'grid--2';

export const TODO = '[à confirmer]';
/** Texte sans la mention « [à confirmer] ». */
export const plain = (s = '') => s.replace(/\s*\[à confirmer\]/g, '').trim();
/** Information validée : ni vide, ni marquée « [à confirmer] ». */
export const known = (s?: string) => !!s && !s.includes(TODO);
/** Le visiteur a-t-il un moyen d'écrire ou d'appeler ? Sinon, pas de bouton « Nous écrire ». */
export const hasContact = known(site.contact.email) || known(site.contact.phone);
/** Nom affiché des liens externes. */
export const linkLabels: Record<string, string> = { github: 'GitHub', linkedin: 'LinkedIn', scholar: 'Google Scholar', hal: 'HAL', orcid: 'ORCID', website: 'Web' };

/** Pour getStaticPaths : une page par langue. */
import { langList } from '../i18n/ui';
export function langPaths() {
  return langList.map((lang) => ({ params: { lang } }));
}

/** Deux-points selon la typographie de la langue (espace avant en français). */
export function colon(lang: Lang): string {
  return lang === 'fr' ? '\u00a0:' : ':';
}
