/**
 * SAVING TO FIREBASE (rules: backend/firestore.rules)
 *
 * - Bookings      → `bookings/{id}` plus the time claimed in `slots/{doctorId}_{date}`, in ONE batch,
 *                   so two parents can never get the same time. The bank-transfer proof is saved
 *                   first as `uploads/pay_{id}` (see files.js).
 * - Concessions   → `concessions/{id}`, optional document in `uploads/con_{id}`
 * - Parent accounts → Firebase Auth + `users/{uid}` with role 'patient'
 *
 * Every function throws on failure so the page can show an error and offer WhatsApp instead.
 */
import { cleanPhone } from './schedule';
import { saveFile } from './files';

export { MAX_FILE, okFileType } from './files';

const loadData = () => import('./firebase-data');

export const makeRef = () => 'SH-' + Math.random().toString(36).slice(2, 7).toUpperCase();

/** Thrown when someone else took the time between choosing and sending. */
export class SlotTakenError extends Error {}

export async function submitBooking(data, proofFile) {
  const f = await loadData();
  const { db, collection, doc, writeBatch, serverTimestamp, arrayUnion, getDoc, auth } = f;
  const bookingRef = doc(collection(db, 'bookings'));
  const id = bookingRef.id;

  // Online payment to the clinic ('bank') or to the doctor ('doctor') comes with a screenshot.
  const withProof = data.paymentMethod === 'bank' || data.paymentMethod === 'doctor';
  let paymentProofPath = '';
  if (withProof) paymentProofPath = await saveFile(f, `pay_${id}`, 'payment', proofFile);

  const record = {
    reference: data.reference,
    patientUid: auth.currentUser?.uid ?? null,
    service: data.service,
    doctorId: data.doctor.id,
    doctorName: data.doctor.name,
    mode: data.mode,
    date: data.date,
    time: data.time,
    childName: data.childName.trim(),
    childAge: data.childAge.trim(),
    parentName: data.parentName.trim(),
    phone: cleanPhone(data.phone),
    confirmVia: data.confirmVia,
    notes: data.notes.trim(),
    language: data.language,
    source: 'web',
    fee: data.fee,
    paymentMethod: data.paymentMethod,
    paymentStatus: withProof ? 'submitted' : 'unpaid',
    paymentProofPath,
    status: 'pending',
    createdAt: serverTimestamp(),
  };

  const slotRef = doc(db, 'slots', `${data.doctor.id}_${data.date}`);
  const batch = writeBatch(db);
  batch.set(bookingRef, record);
  batch.set(slotRef, { doctorId: data.doctor.id, date: data.date, taken: arrayUnion(data.time), lastBookingId: id }, { merge: true });
  try {
    await batch.commit();
  } catch (err) {
    // Was it refused because the time is gone?
    const slot = await getDoc(slotRef).catch(() => null);
    if (slot?.exists() && (slot.data().taken || []).includes(data.time)) throw new SlotTakenError('Slot taken');
    throw err;
  }
  return { id, ...record };
}

/** Concession requests may include a supporting document (PDF, JPG or PNG, up to 5 MB). */
export async function submitConcession(data, file) {
  const f = await loadData();
  const { db, collection, doc, serverTimestamp, setDoc, auth } = f;
  const docRef = doc(collection(db, 'concessions'));
  const documentPath = file ? await saveFile(f, `con_${docRef.id}`, 'concession', file) : '';
  await setDoc(docRef, {
    childName: data.childName.trim(),
    childAge: data.childAge.trim(),
    parentName: data.parentName.trim(),
    phone: cleanPhone(data.phone),
    service: data.service,
    reasonType: data.reasonType,
    reason: data.reason.trim(),
    consent: data.consent === true,
    documentPath,
    language: data.language,
    source: 'web',
    patientUid: auth.currentUser?.uid ?? null,
    status: 'new',
    createdAt: serverTimestamp(),
  });
  return { ok: true };
}

// ---------- parent accounts ----------
// While an account is being created, the user is already signed in but has no profile yet.
// ensureParentProfile waits for this so it never writes a stand-in profile over the real one.
let signingUp = null;

export async function registerParent({ name, email, phone, password }) {
  const { auth, db, doc, setDoc, serverTimestamp, createUserWithEmailAndPassword, updateProfile } = await loadData();
  const profile = { role: 'patient', name: name.trim(), email: email.trim(), phone: phone ? cleanPhone(phone) : '', active: true };
  const job = (async () => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    profile.email = cred.user.email;
    await updateProfile(cred.user, { displayName: profile.name }).catch(() => {});
    try {
      await setDoc(doc(db, 'users', cred.user.uid), { ...profile, createdAt: serverTimestamp() });
    } catch (e) {
      // A profile already exists (e.g. another tab made one): just put the right name and phone on it.
      await updateParent(cred.user.uid, profile).catch(() => {
        throw e;
      });
    }
  })();
  signingUp = job.catch(() => {});
  try {
    await job;
  } finally {
    signingUp = null;
  }
  return profile;
}

export async function signInParent(email, password) {
  const { auth, signInWithEmailAndPassword } = await loadData();
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function signOutParent() {
  const { auth, signOut } = await loadData();
  await signOut(auth);
}

export async function resetPassword(email) {
  const { auth, sendPasswordResetEmail } = await loadData();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function updateParent(uid, { name, phone }) {
  const { db, doc, setDoc, serverTimestamp } = await loadData();
  const patch = { name: name.trim(), phone: phone ? cleanPhone(phone) : '', updatedAt: serverTimestamp() };
  await setDoc(doc(db, 'users', uid), patch, { merge: true });
  return patch;
}

/** Creates the profile for an account that signed up but has none yet (e.g. setDoc failed). */
export async function ensureParentProfile(user, name = '') {
  if (signingUp) await signingUp;
  const { db, doc, getDoc, setDoc, serverTimestamp } = await loadData();
  const ref = doc(db, 'users', user.uid);
  const have = await getDoc(ref);
  if (have.exists()) return have.data();
  const profile = { role: 'patient', name: (name || user.displayName || user.email.split('@')[0]).slice(0, 100), email: user.email, phone: '', active: true };
  await setDoc(ref, { ...profile, createdAt: serverTimestamp() });
  return profile;
}

/** Live list of the signed-in parent's bookings, newest first. Returns an unsubscribe function. */
export async function watchMyBookings(uid, onData, onError) {
  const { db, collection, query, where, onSnapshot } = await loadData();
  // Only an equality filter (no orderBy), so it needs no composite index; sorted here instead.
  return onSnapshot(
    query(collection(db, 'bookings'), where('patientUid', '==', uid)),
    (q) =>
      onData(
        q.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)),
      ),
    (err) => {
      console.error('Could not load bookings', err);
      onError?.(err);
    },
  );
}

/** Live list of booked times for each doctor on a date: { [doctorId]: ['09:00', ...] }. */
export async function watchTaken(doctorIds, date, onData) {
  const { db, doc, onSnapshot } = await loadData();
  const taken = {};
  const stops = doctorIds.map((id) =>
    onSnapshot(
      doc(db, 'slots', `${id}_${date}`),
      (d) => {
        taken[id] = d.exists() ? d.data().taken || [] : [];
        if (Object.keys(taken).length === doctorIds.length) onData({ ...taken });
      },
      () => {
        taken[id] = [];
        if (Object.keys(taken).length === doctorIds.length) onData({ ...taken });
      },
    ),
  );
  return () => stops.forEach((s) => s());
}

export function authMessage(err, t) {
  const code = err?.code || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(code)) return t('account.wrongLogin');
  if (code.includes('email-already-in-use')) return t('account.emailInUse');
  if (code.includes('weak-password')) return t('account.weakPassword');
  if (code.includes('invalid-email')) return t('account.badEmail');
  if (code.includes('too-many-requests')) return t('account.tooMany');
  return t('common.sendFailedText');
}
