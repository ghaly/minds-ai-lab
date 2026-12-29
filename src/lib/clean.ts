// Les formulaires de l'espace d'administration (.pages.yml) enregistrent parfois des champs vides
// (« », null, {}) et le chemin complet des images. Ces fonctions ramènent tout au format attendu par le site.

/** Retire, à tous les niveaux, les champs vides d'une fiche. */
export function dropEmpty<T>(value: T): T {
  if (Array.isArray(value)) return value.map(dropEmpty).filter((v) => !isEmpty(v)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, dropEmpty(v)]).filter(([, v]) => !isEmpty(v))) as T;
  }
  return value;
}
const isEmpty = (v: unknown): boolean =>
  v == null || (typeof v === 'string' && !v.trim()) || (typeof v === 'object' && Object.keys(v).length === 0);

/** « /images/team/amina.jpg » ou « amina.jpg » → « amina.jpg ». */
export const fileName = (path?: string) => path?.split('/').pop();
