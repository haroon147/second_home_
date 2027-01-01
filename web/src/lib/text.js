/**
 * Tidy capital letters in text typed by staff (service names, packages, doctor profiles...),
 * so the website looks consistent even when something was typed in small letters.
 * Only English is changed; Urdu has no capital letters.
 */

// Words that stay small inside a title ("Day Care for Children").
const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'nor', 'of', 'on', 'or', 'per', 'the', 'to', 'via', 'vs', 'with']);

const upFirst = (w) => w.replace(/^(\P{L}*)(\p{Ll})/u, (_, lead, c) => lead + c.toUpperCase());

/** "nothing to add" → "Nothing to add" */
export const capFirst = (s) => (typeof s === 'string' ? upFirst(s.replace(/^\s+/, '')) : s);

/** "day care for children" → "Day Care for Children". Words that already have a capital (ABA, WhatsApp) are kept. */
export function titleCase(s) {
  if (typeof s !== 'string') return s;
  const parts = s.trim().split(/(\s+)/);
  const words = parts.filter((p) => p.trim());
  let i = -1;
  return parts
    .map((p) => {
      if (!p.trim()) return p;
      i++;
      if (p.split('-').some((seg) => /^\P{L}*\p{L}.*\p{Lu}/u.test(seg))) return p; // ABA, WhatsApp: keep as typed
      const edge = i === 0 || i === words.length - 1;
      return p
        .split('-')
        .map((seg, j) => (!edge && j === 0 && SMALL.has(seg.toLowerCase()) ? seg : upFirst(seg)))
        .join('-');
    })
    .join('');
}

/** Applies fn to the English side of a bilingual value ({ en, ur }) or to a plain string. */
export const en = (v, fn) => (typeof v === 'string' ? fn(v) : v && typeof v === 'object' && !Array.isArray(v) ? { ...v, en: fn(v.en) } : v);

/** A bilingual list ({ en: [...], ur: [...] }) or a plain list: each English line starts with a capital. */
export const enLines = (v) =>
  Array.isArray(v) ? v.map(capFirst) : v && typeof v === 'object' ? { ...v, en: Array.isArray(v.en) ? v.en.map(capFirst) : v.en } : v;

/** "[price]" or "[Email address]" – a placeholder nobody filled in yet. */
export const isPlaceholder = (v) => typeof v === 'string' && /^\s*\[[^\]]*\]\s*$/.test(v);

// ---------- one tidy function per kind of content ----------
/** Returns a copy of d with fn applied to each listed field that d actually has. */
function tidy(d, fields) {
  const out = { ...d };
  for (const [k, fn] of Object.entries(fields)) if (d[k] != null) out[k] = fn(d[k]);
  return out;
}
const enTitle = (v) => en(v, titleCase);
const enCap = (v) => en(v, capFirst);

export const tidyService = (d) => tidy(d, { name: enTitle, short: enCap, intro: enCap, who: enCap, offer: enLines, session: enLines });
export const tidyArticle = (d) => tidy(d, { title: enTitle, excerpt: enCap });
export const tidyFaq = (d) => tidy(d, { q: enCap, a: enCap });
export const tidyPackage = (d) => tidy(d, { name: enTitle, features: enLines });
// The name is left exactly as stored: a booking must carry it unchanged (the security rules check it).
export const tidyDoctor = (d) => tidy(d, { title: capFirst, bio: capFirst, qualifications: (l) => (Array.isArray(l) ? l.map(capFirst) : l) });
