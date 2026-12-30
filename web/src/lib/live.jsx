/**
 * LIVE DATA from Firestore: services (with their fees and descriptions), doctors with their timings,
 * clinic settings, articles, FAQs, packages, and the signed-in parent's account. The admin edits all of this in the staff app.
 *
 * Until it loads (or if Firebase is unreachable) the site falls back to the static
 * content in src/data, so pages always render.
 */
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { clinic } from '../data/clinic';
import { services as serviceList } from '../data/services';
import { articles as articleList, faqs as faqList } from '../data/resources';
import { packages as packageList } from '../data/fees';
import '../data/builtin'; // keeps a copy of the built-in content before it is replaced below

const LiveContext = createContext({ ready: false, services: {}, doctors: [], config: null, user: null, profile: null, authReady: false });
export const useLive = () => useContext(LiveContext);

/** The clinic's single admin account (uses the staff app, not the website). */
export const ADMIN_EMAIL = 'admin@secondhome.com';
export const isAdminUser = (user) => (user?.email || '').toLowerCase() === ADMIN_EMAIL;

const load = () => import('./firebase-data');

/** Copies admin-edited contact details onto the static `clinic` object used across the site. */
function applyClinic(cfg) {
  if (!cfg) return;
  for (const k of ['name', 'phoneDisplay', 'phoneHref', 'whatsapp', 'email', 'mapQuery']) {
    if (typeof cfg[k] === 'string' && cfg[k].trim()) clinic[k] = cfg[k].trim();
  }
  if (cfg.address?.en) clinic.address = cfg.address;
  if (Array.isArray(cfg.hours) && cfg.hours.length) clinic.hours = cfg.hours;
}

// The built-in content, kept so live documents can be merged onto it.
const builtIn = {
  services: Object.fromEntries(serviceList.map((s) => [s.slug, s])),
  articles: Object.fromEntries(articleList.map((a) => [a.slug, a])),
};
const blank = { en: '', ur: '' };
const blankList = { en: [], ur: [] };
const byOrder = (a, b) => (a.order ?? 99) - (b.order ?? 99);
const replace = (arr, items) => arr.splice(0, arr.length, ...items);

/** Swaps the site's content lists (used by every page) for what is stored in Firestore. */
function applyServices(docs) {
  if (!docs.length) return;
  replace(
    serviceList,
    docs.filter((d) => d.active !== false).sort(byOrder).map((d) => ({
      icon: '✨', color: 'teal', short: blank, intro: blank, who: blank, offer: blankList, session: blankList, team: [],
      ...builtIn.services[d.id],
      ...d,
      slug: d.id,
    })),
  );
}
function applyArticles(docs) {
  if (!docs.length) return;
  replace(
    articleList,
    docs.filter((d) => d.active !== false).sort(byOrder).map((d) => ({
      icon: '📄', color: 'teal', readTime: 3, excerpt: blank, sections: [], ...builtIn.articles[d.id], ...d, slug: d.id,
    })),
  );
}
function applyList(arr, docs) {
  if (docs.length) replace(arr, docs.filter((d) => d.active !== false).sort(byOrder));
}

export function LiveProvider({ children }) {
  const [state, setState] = useState({ ready: false, error: null, services: {}, doctors: [], config: null });
  const [account, setAccount] = useState({ user: null, profile: null, authReady: false });

  useEffect(() => {
    let stop = [];
    let cancelled = false;
    load()
      .then((f) => {
        if (cancelled) return;
        const { db, collection, doc, onSnapshot } = f;
        const fail = (error) => {
          console.warn('Live data unavailable, using built-in content', error);
          setState((s) => ({ ...s, ready: true, error }));
        };
        let got = { services: false, doctors: false, config: false, articles: false, faqs: false, packages: false };
        const mark = (k, patch) =>
          setState((s) => {
            got = { ...got, [k]: true };
            return { ...s, ...patch, ready: Object.values(got).every(Boolean) };
          });
        stop.push(
          onSnapshot(collection(db, 'services'), (q) => {
            const docs = q.docs.map((d) => ({ id: d.id, ...d.data() }));
            applyServices(docs);
            mark('services', { services: Object.fromEntries(docs.map((d) => [d.id, d])) });
          }, fail),
          onSnapshot(collection(db, 'articles'), (q) => {
            applyArticles(q.docs.map((d) => ({ id: d.id, ...d.data() })));
            mark('articles', { contentVersion: Date.now() });
          }, fail),
          onSnapshot(collection(db, 'faqs'), (q) => {
            applyList(faqList, q.docs.map((d) => ({ id: d.id, ...d.data() })));
            mark('faqs', { contentVersion: Date.now() });
          }, fail),
          onSnapshot(collection(db, 'packages'), (q) => {
            applyList(packageList, q.docs.map((d) => ({ id: d.id, ...d.data() })));
            mark('packages', { contentVersion: Date.now() });
          }, fail),
          onSnapshot(collection(db, 'doctors'), (q) => {
            const list = q.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || String(a.name).localeCompare(b.name));
            mark('doctors', { doctors: list });
          }, fail),
          onSnapshot(doc(db, 'config/clinic'), (d) => {
            const config = d.exists() ? d.data() : null;
            applyClinic(config);
            mark('config', { config });
          }, fail),
        );

        // Parent account
        stop.push(
          f.onAuthStateChanged(f.auth, async (user) => {
            if (!user) return setAccount({ user: null, profile: null, authReady: true });
            setAccount((a) => ({ ...a, user, profile: a.user?.uid === user.uid ? a.profile : null, authReady: false }));
            // Right after sign-up the profile may still be saving: keep one that was already set for this user.
            const keep = (a) => (a.user?.uid === user.uid ? a.profile : null);
            try {
              const p = await f.getDoc(doc(db, 'users', user.uid));
              setAccount((a) => ({ user, profile: p.exists() ? p.data() : keep(a), authReady: true }));
            } catch {
              setAccount((a) => ({ user, profile: keep(a), authReady: true }));
            }
          }),
        );
      })
      .catch((error) => setState((s) => ({ ...s, ready: true, error })));
    return () => {
      cancelled = true;
      stop.forEach((u) => u());
    };
  }, []);

  const value = useMemo(() => ({ ...state, ...account, setProfile: (profile) => setAccount((a) => ({ ...a, profile })) }), [state, account]);
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

/** Live fee for a service: a number, or null when not set/loaded. */
export function useFee(slug) {
  const { services } = useLive();
  const fee = services[slug]?.fee;
  return typeof fee === 'number' && fee > 0 ? fee : null;
}

export const formatFee = (n, lang = 'en') => `${lang === 'ur' ? 'روپے' : 'Rs'} ${Number(n).toLocaleString('en-PK')}`;

/** Active doctors offering a service, as configured in the staff app. */
export function doctorsFor(doctors, slug) {
  return doctors.filter((d) => d.active === true && (d.services || []).includes(slug));
}
