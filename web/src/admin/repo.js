/**
 * Every Firestore read and write the web admin panel makes: the same writes as the staff app
 * (mobile/lib/data/repo.dart), checked by the same rules (backend/firestore.rules).
 */
import { initializeApp, getApps } from 'firebase/app';
import {
  collection, doc, getDoc, getDocs, onSnapshot, query, where, orderBy, limit, serverTimestamp, setDoc, updateDoc,
  writeBatch, arrayRemove, arrayUnion, getCountFromServer,
} from 'firebase/firestore';
import {
  getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail,
  EmailAuthProvider, reauthenticateWithCredential, updatePassword,
} from 'firebase/auth';
import { app, useEmulators } from '../lib/firebase';
import { db, auth } from '../lib/firebase-data';
import { builtin } from '../data/builtin';

export { db, auth };
export const ADMIN_EMAIL = 'admin@secondhome.com';
const uid = () => auth.currentUser?.uid;

// ---------- formatting (same as models.dart) ----------
export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const WEEKDAY_NAMES = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
const two = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const todayYmd = () => ymd(new Date());
export const parseYmd = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const minutesOf = (hm) => {
  const [h, m] = String(hm).split(':').map(Number);
  return h * 60 + m;
};
export function niceTime(hm) {
  if (!/^\d{2}:\d{2}$/.test(hm || '')) return hm || '';
  const m = minutesOf(hm);
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${two(m % 60)} ${h < 12 ? 'AM' : 'PM'}`;
}
export function niceDate(s) {
  try {
    return parseYmd(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return s;
  }
}
export const money = (n) => `Rs ${Math.round(Number(n) || 0).toLocaleString('en-PK')}`;
export const when = (ts) => (ts?.toDate ? ts.toDate().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');
export const en = (v) => (v && typeof v === 'object' ? v.en || '' : v || '');

export function normalPhone(v) {
  const d = String(v || '').replace(/[^\d]/g, '');
  return d.startsWith('92') && d.length === 12 ? '0' + d.slice(2) : d;
}
function phoneVariants(v) {
  const local = normalPhone(v);
  if (!local.startsWith('0')) return [v];
  const rest = local.slice(1);
  return [...new Set([v, local, '92' + rest, '+92' + rest])];
}
export const isPkPhone = (v) => /^(\+92|92|0)3\d{9}$/.test(String(v).replace(/[\s-]/g, ''));

export const STATUS_LABELS = {
  pending: 'Waiting for confirmation', confirmed: 'Confirmed', completed: 'Completed',
  no_show: 'No-show', cancelled: 'Cancelled', rejected: 'Rejected',
};
/** The three ways a parent can pay (booking.paymentMethod). */
export const PAY_METHODS = {
  bank: { label: 'Online to the clinic', long: 'Online payment to the clinic', icon: '🏦' },
  doctor: { label: 'Online to the doctor', long: 'Online transfer to the doctor', icon: '🩺' },
  clinic: { label: 'At the clinic', long: 'Pay at the clinic', icon: '🏠' },
};
export const payLabel = (m) => (PAY_METHODS[m] || PAY_METHODS.clinic).label;
/** Online payments come with a screenshot that staff check. */
export const hasProof = (b) => b.paymentMethod === 'bank' || b.paymentMethod === 'doctor';
export const PAYMENT_LABELS = { unpaid: 'Pay at clinic', submitted: 'Proof to check', verified: 'Paid', rejected: 'Proof rejected' };
export const REASONS = {
  reason1: 'Limited household income', reason2: 'More than one child needs therapy',
  reason3: 'Long-term therapy costs', reason4: 'Other',
};
export const COLORS = { teal: 'Teal', coral: 'Coral', lavender: 'Lavender', green: 'Green', yellow: 'Yellow', sky: 'Sky' };
export const slugOf = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Weekday schedule → "Mon 9:00 AM–5:00 PM · Tue …" */
export function scheduleSummary(schedule) {
  const days = WEEKDAYS.filter((d) => schedule?.[d]?.start && schedule?.[d]?.end);
  if (!days.length) return 'No timings set';
  return days.map((d) => `${d[0].toUpperCase()}${d.slice(1)} ${niceTime(schedule[d].start)}–${niceTime(schedule[d].end)}`).join(' · ');
}

/** "Doing this needs …" messages people can act on. */
export function friendlyError(e) {
  const code = e?.code || '';
  if (code.includes('permission-denied')) return 'Not allowed. Make sure you are signed in as the clinic admin (and the latest security rules are published).';
  if (code.includes('unavailable') || code.includes('network')) return 'No connection. Check the internet and try again.';
  if (code.includes('email-already-in-use')) return 'That email already has an account.';
  if (code.includes('invalid-email')) return 'That email address is not valid.';
  if (code.includes('weak-password')) return 'The password is too short (at least 6 characters).';
  if (code.includes('wrong-password') || code.includes('invalid-credential')) return 'The current password is not right.';
  if (code.includes('too-many-requests')) return 'Too many tries. Wait a few minutes and try again.';
  if (code.includes('failed-precondition')) return 'Firestore needs an index for this list. Publish backend/firestore.indexes.json.';
  return e?.message || 'Something went wrong. Please try again.';
}

// ---------- live lists ----------
const docs = (q) => q.docs.map((d) => ({ id: d.id, ...d.data() }));
const byOrder = (a, b) => (a.order ?? 99) - (b.order ?? 99) || String(en(a.name)).localeCompare(String(en(b.name)));
const byWhen = (a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);

/** Calls onData with fresh data whenever it changes; returns a stop function. */
export function watch(target, onData, onError, map = (x) => x) {
  return onSnapshot(target, (s) => onData(map(s)), (e) => {
    console.error(e);
    onError?.(e);
  });
}
export const watchServices = (cb, err) => watch(collection(db, 'services'), cb, err, (q) => docs(q).sort(byOrder));
export const watchDoctors = (cb, err) => watch(collection(db, 'doctors'), cb, err, (q) => docs(q).sort(byOrder));
export const watchDoc = (path, cb, err) => watch(doc(db, path), cb, err, (d) => (d.exists() ? { id: d.id, ...d.data() } : null));
export const watchCollection = (name, cb, err) => watch(collection(db, name), cb, err, (q) => docs(q).sort(byOrder));

/** filter: 'today' | 'upcoming' | 'all' | a status | 'proofs' */
export function watchBookings(filter, cb, err) {
  const col = collection(db, 'bookings');
  const today = todayYmd();
  if (filter === 'today') return watch(query(col, where('date', '==', today)), cb, err, (q) => docs(q).sort(byWhen));
  if (filter === 'upcoming') return watch(query(col, where('date', '>=', today), orderBy('date'), limit(300)), cb, err, (q) => docs(q).sort(byWhen));
  if (filter === 'proofs') return watch(query(col, where('paymentStatus', '==', 'submitted')), cb, err, (q) => docs(q).sort(byWhen));
  const q = filter === 'all' ? query(col, orderBy('createdAt', 'desc'), limit(150)) : query(col, where('status', '==', filter), orderBy('createdAt', 'desc'), limit(150));
  return watch(q, cb, err, docs);
}
// Doctor: only their own bookings (indexes: doctorId+createdAt, doctorId+date).
export const watchDoctorNewest = (id, cb, err) =>
  watch(query(collection(db, 'bookings'), where('doctorId', '==', id), orderBy('createdAt', 'desc'), limit(20)), cb, err, docs);
export const watchDoctorUpcoming = (id, cb, err) =>
  watch(query(collection(db, 'bookings'), where('doctorId', '==', id), where('date', '>=', todayYmd()), orderBy('date'), limit(300)), cb, err, (q) => docs(q).sort(byWhen));
export const watchDoctorPast = (id, cb, err) =>
  watch(query(collection(db, 'bookings'), where('doctorId', '==', id), where('date', '<', todayYmd()), orderBy('date', 'desc'), limit(100)), cb, err, (q) => docs(q).sort((a, b) => byWhen(b, a)));
export const watchBooking = (id, cb, err) => watchDoc(`bookings/${id}`, cb, err);
export const watchNewest = (cb, err) => watch(query(collection(db, 'bookings'), orderBy('createdAt', 'desc'), limit(20)), cb, err, docs);
export const watchUsers = (role, cb, err) =>
  watch(query(collection(db, 'users'), where('role', '==', role), orderBy('createdAt', 'desc'), limit(500)), cb, err, docs);
export const watchConcessions = (cb, err) => watch(query(collection(db, 'concessions'), orderBy('createdAt', 'desc'), limit(200)), cb, err, docs);
export const watchPatientBookings = (uidValue, cb, err) =>
  watch(query(collection(db, 'bookings'), where('patientUid', '==', uidValue)), cb, err, (q) => docs(q).sort((a, b) => byWhen(b, a)));

/** Every booking made with this phone number (any doctor), newest first. */
export async function history(phone) {
  const q = await getDocs(query(collection(db, 'bookings'), where('phone', 'in', phoneVariants(phone).slice(0, 10)), orderBy('createdAt', 'desc'), limit(50)));
  return docs(q);
}

// ---------- bookings ----------
/** Changes status and/or payment; frees the time when the booking stops holding it (same as the app). */
export async function updateBooking(b, patch) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'bookings', b.id), { ...patch, updatedAt: serverTimestamp(), updatedBy: uid() });
  const next = patch.status ?? b.status;
  const holds = b.status === 'pending' || b.status === 'confirmed';
  if (holds && (next === 'cancelled' || next === 'rejected')) {
    batch.set(doc(db, 'slots', `${b.doctorId}_${b.date}`), { taken: arrayRemove(b.time) }, { merge: true });
  }
  await batch.commit();
}

/** A file saved by the website (payment proof or concession document) → { meta, url } (url: a blob link). */
export async function loadFile(path) {
  const meta = await getDoc(doc(db, path));
  if (!meta.exists()) throw new Error('The file was not found.');
  const chunks = await getDocs(collection(db, path, 'chunks'));
  const b64 = chunks.docs.sort((a, b) => Number(a.id) - Number(b.id)).map((d) => d.data().data).join('');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const type = meta.data().type || 'application/octet-stream';
  return { meta: meta.data(), url: URL.createObjectURL(new Blob([bytes], { type })) };
}

// ---------- money received (wallet) ----------
// A paid fee counts on its appointment date (bookings store no separate "paid on" date). Weeks start on Monday.
function periods(now = new Date()) {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monday = new Date(day);
  monday.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const monthEnd = new Date(day.getFullYear(), day.getMonth() + 1, 0);
  return {
    today: { label: 'Today', from: ymd(day), to: ymd(day) },
    week: { label: 'This week', from: ymd(monday), to: ymd(sunday) },
    month: { label: 'This month', from: ymd(new Date(day.getFullYear(), day.getMonth(), 1)), to: ymd(monthEnd) },
    total: { label: 'All time', from: '0000-00-00', to: '9999-12-31' },
  };
}
export const inPeriod = (b, p) => String(b.date) >= p.from && String(b.date) <= p.to;
/** { today: { sum, count }, week, month, total } from a list of paid bookings. */
export function earnings(paid, now = new Date()) {
  const ps = periods(now);
  return Object.fromEntries(Object.entries(ps).map(([k, p]) => {
    const list = paid.filter((b) => inPeriod(b, p));
    return [k, { ...p, sum: list.reduce((a, b) => a + (Number(b.fee) || 0), 0), count: list.length }];
  }));
}
/** Live list of paid bookings (all, or one doctor's), newest appointment first. */
export function watchPaid(doctorId, cb, err) {
  const col = collection(db, 'bookings');
  const q = doctorId ? query(col, where('doctorId', '==', doctorId), where('paymentStatus', '==', 'verified')) : query(col, where('paymentStatus', '==', 'verified'));
  return watch(q, cb, err, (s) => docs(s).sort((a, b) => byWhen(b, a)));
}

// ---------- dashboard ----------
async function paidBookings(doctorId) {
  const q = await getDocs(query(collection(db, 'bookings'), where('paymentStatus', '==', 'verified')));
  const all = docs(q);
  return doctorId ? all.filter((b) => b.doctorId === doctorId) : all;
}
const count = async (q) => (await getCountFromServer(q)).data().count;

export async function stats() {
  const today = todayYmd();
  const month = today.slice(0, 7);
  const b = collection(db, 'bookings');
  const [patients, bookings, todayCount, pending, proofs, newConcessions, paid] = await Promise.all([
    count(query(collection(db, 'users'), where('role', '==', 'patient'))),
    count(b),
    count(query(b, where('date', '==', today))),
    count(query(b, where('status', '==', 'pending'))),
    count(query(b, where('paymentStatus', '==', 'submitted'))),
    count(query(collection(db, 'concessions'), where('status', '==', 'new'))),
    paidBookings(),
  ]);
  const total = (list) => list.reduce((a, x) => a + (Number(x.fee) || 0), 0);
  return {
    patients, bookings, today: todayCount, pending, proofs, newConcessions,
    revenue: total(paid), paidBookings: paid.length, monthRevenue: total(paid.filter((x) => String(x.date).startsWith(month))),
  };
}

export async function doctorTotals(doctorId) {
  const [n, paid] = await Promise.all([count(query(collection(db, 'bookings'), where('doctorId', '==', doctorId))), paidBookings(doctorId)]);
  return { bookings: n, revenue: paid.reduce((a, x) => a + (Number(x.fee) || 0), 0) };
}

// ---------- doctors ----------
/** Creates a doctor's login without signing the admin out (a second Firebase app), plus their profile. */
export async function createDoctor({ email, password, name, phone = '', profile }) {
  const second = getApps().find((a) => a.name === 'staff-create') || initializeApp(app.options, 'staff-create');
  const otherAuth = getAuth(second);
  if (useEmulators && !otherAuth.emulatorConfig) connectAuthEmulator(otherAuth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const cred = await createUserWithEmailAndPassword(otherAuth, email.trim(), password);
  const newUid = cred.user.uid;
  await signOut(otherAuth);
  const batch = writeBatch(db);
  batch.set(doc(db, 'users', newUid), {
    role: 'doctor', name, email: email.trim().toLowerCase(), phone, active: true, createdAt: serverTimestamp(), createdBy: uid(),
  });
  batch.set(doc(db, 'doctors', newUid), { ...profile, name, active: true, offDates: [], updatedAt: serverTimestamp() });
  await batch.commit();
  return newUid;
}

export async function saveDoctor(id, profile) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'doctors', id), { ...profile, updatedAt: serverTimestamp() }, { merge: true });
  if (profile.name) batch.update(doc(db, 'users', id), { name: profile.name, updatedAt: serverTimestamp() });
  await batch.commit();
}

export async function setActive(id, active, isDoctor = true) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', id), { active, updatedAt: serverTimestamp() });
  if (isDoctor) batch.set(doc(db, 'doctors', id), { active, updatedAt: serverTimestamp() }, { merge: true });
  await batch.commit();
}

/** The doctor's own account for "online transfer to the doctor". */
export const setPayAccount = (id, a) =>
  updateDoc(doc(db, 'doctors', id), {
    payAccount: { bankName: a.bankName.trim(), accountTitle: a.accountTitle.trim(), accountNumber: a.accountNumber.trim(), iban: a.iban.trim() },
    updatedAt: serverTimestamp(),
  });

export const setOffDates = (id, dates) =>
  updateDoc(doc(db, 'doctors', id), { offDates: [...new Set(dates)].sort(), updatedAt: serverTimestamp() });

export const getUser = async (id) => {
  const d = await getDoc(doc(db, 'users', id));
  return d.exists() ? { id: d.id, ...d.data() } : null;
};

export const sendReset = (email) => sendPasswordResetEmail(auth, email);

// ---------- services and website content ----------
export const saveDoc = (col, id, data) => setDoc(doc(db, col, id), { ...data, updatedAt: serverTimestamp() }, { merge: true });
export const docExists = async (col, id) => (await getDoc(doc(db, col, id))).exists();
export const newId = (col) => doc(collection(db, col)).id;

/** Deletes a service, article, FAQ or package; remembers it so the import never brings it back. */
export async function deleteContent(col, id) {
  const batch = writeBatch(db);
  batch.delete(doc(db, col, id));
  batch.set(doc(db, 'config/clinic'), { removed: { [col]: arrayUnion(id) } }, { merge: true });
  if (col === 'services') {
    const q = await getDocs(query(collection(db, 'doctors'), where('services', 'array-contains', id)));
    q.docs.forEach((d) => batch.update(d.ref, { services: arrayRemove(id), updatedAt: serverTimestamp() }));
  }
  await batch.commit();
}

/** Future bookings still waiting or confirmed for a service (shown before deleting it). */
export async function openBookingsFor(serviceId) {
  const q = await getDocs(query(collection(db, 'bookings'), where('service', '==', serviceId)));
  const today = todayYmd();
  return docs(q).filter((b) => ['pending', 'confirmed'].includes(b.status) && String(b.date) >= today).length;
}

/** Article sections ({h, p, list}) → the plain text the admin edits (same as sectionsToText in the app). */
function sectionsToText(sections, lang) {
  const pick = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v[lang] ?? v.en : v);
  return sections
    .map((s) => {
      const lines = [];
      const h = pick(s.h);
      if (h) lines.push('## ' + h);
      const p = pick(s.p);
      if (p) lines.push(p);
      const items = pick(s.list);
      if (Array.isArray(items)) lines.push(...items.map((x) => '- ' + x));
      return lines.join('\n');
    })
    .filter(Boolean)
    .join('\n\n');
}

/**
 * Copies the built-in website content into Firestore. Only fills in what is missing: edited fees and
 * texts are kept, and anything the admin deleted stays deleted. Returns how many items were added.
 */
export async function importContent() {
  const cols = ['services', 'articles', 'faqs', 'packages'];
  const existing = Object.fromEntries(
    await Promise.all(cols.map(async (c) => [c, Object.fromEntries((await getDocs(collection(db, c))).docs.map((d) => [d.id, d.data()]))])),
  );
  const clinicSnap = await getDoc(doc(db, 'config/clinic'));
  const haveClinic = clinicSnap.exists() ? clinicSnap.data() : {};
  const removed = haveClinic.removed || {};
  const batch = writeBatch(db);
  let added = 0;
  const put = (col, id, full) => {
    if ((removed[col] || []).includes(id)) return;
    const have = existing[col][id];
    const missing = have ? Object.fromEntries(Object.entries(full).filter(([k]) => !(k in have))) : full;
    if (!Object.keys(missing).length) return;
    if (!have) added++;
    batch.set(doc(db, col, id), missing, { merge: true });
  };
  const fees = Object.fromEntries(builtin.sessionFees.map((f) => [f.slug, f]));
  builtin.services.forEach((s, i) => {
    const fee = fees[s.slug];
    put('services', s.slug, {
      name: s.name, unit: fee?.unit || { en: 'per session', ur: 'فی سیشن' }, icon: s.icon, color: s.color, online: s.online === true,
      fee: Number(String(fee?.fee ?? '').replace(/[^\d.]/g, '')) || 0,
      short: s.short, intro: s.intro, who: s.who, offer: s.offer, session: s.session, team: s.team || [], active: true, order: i,
    });
  });
  builtin.articles.forEach((a, i) =>
    put('articles', a.slug, {
      title: a.title, excerpt: a.excerpt, icon: a.icon, color: a.color, readTime: a.readTime, service: a.service || '',
      body: { en: sectionsToText(a.sections || [], 'en'), ur: sectionsToText(a.sections || [], 'ur') }, active: true, order: i,
    }),
  );
  builtin.faqs.forEach((q, i) => put('faqs', `faq${two(i + 1)}`, { q: q.q, a: q.a, active: true, order: i }));
  builtin.packages.forEach((p, i) =>
    put('packages', p.id, { icon: p.icon, name: p.name, price: p.price, features: p.features, featured: p.featured === true, active: true, order: i }),
  );
  const c = builtin.clinic;
  const clinicDefaults = {
    name: c.name, phoneDisplay: c.phoneDisplay, phoneHref: c.phoneHref, whatsapp: c.whatsapp, email: c.email, address: c.address,
    mapQuery: c.mapQuery, hours: c.hours, payAtClinic: true, bankTransfer: false, payToDoctor: false,
    bank: { bankName: '', accountTitle: '', accountNumber: '', iban: '', note: { en: '', ur: '' } }, bookingDaysAhead: 30,
  };
  const missingClinic = Object.fromEntries(Object.entries(clinicDefaults).filter(([k]) => !(k in haveClinic)));
  if (Object.keys(missingClinic).length) batch.set(doc(db, 'config/clinic'), missingClinic, { merge: true });
  await batch.commit();
  return added;
}

export const clinicExists = async () => (await getDoc(doc(db, 'config/clinic'))).exists();
/** Days a way to pay is switched off (busy days), saved straight away. */
export const setPayOff = (method, dates) =>
  setDoc(doc(db, 'config/clinic'), { payOff: { [method]: [...new Set(dates)].sort() }, updatedAt: serverTimestamp() }, { merge: true });
export const saveClinic = (data) => setDoc(doc(db, 'config/clinic'), { ...data, updatedAt: serverTimestamp() }, { merge: true });

// ---------- concessions ----------
export const decideConcession = (id, status, reviewNote) =>
  updateDoc(doc(db, 'concessions', id), { status, reviewNote, updatedAt: serverTimestamp(), updatedBy: uid() });

// ---------- my password ----------
export async function changePassword(current, next) {
  const user = auth.currentUser;
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
  await updatePassword(user, next);
}
