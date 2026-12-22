// Lecteur BibTeX minimal, suffisant pour les exports de Google Scholar, HAL, DBLP et Zotero.
// Gère les valeurs {…} imbriquées, "…", les nombres, et les accents LaTeX courants.

export interface Publication {
  key: string;
  type: string;           // article, inproceedings, phdthesis…
  title: string;
  authors: string[];
  year: string;
  venue: string;
  doi?: string;
  url?: string;
  pdf?: string;
  code?: string;
  note?: string;
  themes: string[];
  raw: string;
}

// Accents LaTeX -> caractères Unicode combinants, assemblés ensuite par normalize('NFC').
const combining: Record<string, string> = {
  "'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308', '~': '\u0303', '=': '\u0304', '.': '\u0307',
  c: '\u0327', v: '\u030c', u: '\u0306', H: '\u030b', k: '\u0328', r: '\u030a',
};
const letters: Record<string, string> = { ss: 'ß', o: 'ø', O: 'Ø', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', aa: 'å', AA: 'Å', l: 'ł', L: 'Ł', i: 'i', j: 'j' };

function cleanLatex(s: string): string {
  return s
    .replace(/\\([`'^"~=.])\s*\{?\\?([a-zA-Z])\}?/g, (_, acc, ch) => ch + combining[acc])
    .replace(/\\([cvuHkr])(?:\s*\{\\?([a-zA-Z])\}|\s+([a-zA-Z]))/g, (_, acc, x, y) => (x ?? y) + combining[acc])
    .replace(/\\(ss|ae|AE|oe|OE|aa|AA|[oOlLij])(?![a-zA-Z])\s*/g, (_, l) => letters[l])
    .replace(/\\&/g, '&')
    .replace(/\\%/g, '%')
    .replace(/\\_/g, '_')
    .replace(/--/g, '–')
    .replace(/\\textit\{([^}]*)\}|\\emph\{([^}]*)\}|\\textbf\{([^}]*)\}/g, (_, a, b, c) => a ?? b ?? c)
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .normalize('NFC');
}

function formatAuthor(a: string): string {
  const name = cleanLatex(a);
  if (!name.includes(',')) return name;
  const [last, first] = name.split(',').map((s) => s.trim());
  return first ? `${first} ${last}` : last;
}

export function parseBibtex(src: string): Publication[] {
  const out: Publication[] = [];
  let i = 0;
  const n = src.length;

  while (i < n) {
    const at = src.indexOf('@', i);
    if (at === -1) break;
    // Ignore les « @ » situés dans une ligne de commentaire (%).
    const lineStart = src.lastIndexOf('\n', at) + 1;
    if (/^\s*%/.test(src.slice(lineStart, at + 1))) { i = at + 1; continue; }

    const m = /^@\s*(\w+)\s*[{(]/.exec(src.slice(at));
    if (!m) { i = at + 1; continue; }
    const type = m[1].toLowerCase();
    const j = at + m[0].length;

    // Trouve la fin de l'entrée en comptant les accolades.
    const open = m[0].trim().slice(-1);
    const close = open === '{' ? '}' : ')';
    let depth = 1, k = j;
    while (k < n && depth > 0) {
      const c = src[k];
      if (c === open) depth++;
      else if (c === close) depth--;
      k++;
    }
    if (depth > 0) {
      const line = src.slice(0, at).split('\n').length;
      throw new Error(`publications.bib, ligne ${line} : accolade fermante manquante dans l'entrée « ${src.slice(j, j + 40).split(',')[0]} ».`);
    }
    const body = src.slice(j, k - 1);
    const raw = src.slice(at, k).trim();
    i = k;
    if (['comment', 'string', 'preamble'].includes(type)) continue;

    const comma = body.indexOf(',');
    const key = body.slice(0, comma).trim();
    const fields: Record<string, string> = {};
    let p = comma + 1;

    while (p < body.length) {
      const fm = /^\s*([\w-]+)\s*=\s*/.exec(body.slice(p));
      if (!fm) break;
      const name = fm[1].toLowerCase();
      p += fm[0].length;
      let value = '';
      if (body[p] === '{') {
        let d = 1, q = p + 1;
        while (q < body.length && d > 0) { if (body[q] === '{') d++; else if (body[q] === '}') d--; q++; }
        value = body.slice(p + 1, q - 1);
        p = q;
      } else if (body[p] === '"') {
        let q = p + 1;
        while (q < body.length && !(body[q] === '"' && body[q - 1] !== '\\')) q++;
        value = body.slice(p + 1, q);
        p = q + 1;
      } else {
        const vm = /^[^,]*/.exec(body.slice(p))!;
        value = vm[0].trim();
        p += vm[0].length;
      }
      fields[name] = value;
      const next = body.indexOf(',', p);
      p = next === -1 ? body.length : next + 1;
    }

    const venue = fields.journal || fields.booktitle || fields.school || fields.publisher || fields.howpublished || '';
    out.push({
      key,
      type,
      title: cleanLatex(fields.title ?? ''),
      authors: (fields.author ?? '').split(/\s+and\s+/i).map(formatAuthor).filter(Boolean),
      year: (fields.year ?? '').trim(),
      venue: cleanLatex(venue),
      doi: fields.doi?.trim(),
      url: fields.url?.trim(),
      pdf: fields.pdf?.trim(),
      code: fields.code?.trim(),
      note: fields.note ? cleanLatex(fields.note) : undefined,
      themes: (fields.theme ?? fields.themes ?? '').split(/[,;]/).map((s) => s.trim()).filter(Boolean),
      raw,
    });
  }

  return out.sort((a, b) => b.year.localeCompare(a.year) || a.title.localeCompare(b.title));
}
