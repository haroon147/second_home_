/**
 * FORM SUBMISSION — saves requests to Firebase (see /backend).
 *
 * - Bookings      → Firestore `bookings`
 * - Concessions   → Firestore `concessions`, with the optional document in
 *                   Storage under `concessions/{requestId}/`
 *
 * The security rules only let visitors CREATE these records; only staff
 * accounts can read them. Each function throws if the save fails, so the
 * page can show an error and offer WhatsApp instead.
 */
const loadData = () => import('./firebase-data');

export const makeRef = () => 'SH-' + Math.random().toString(36).slice(2, 7).toUpperCase();

/** "0300 123-4567" → "03001234567", matching the format the rules check. */
const cleanPhone = (v) => String(v).replace(/[\s-]/g, '');

const meta = (serverTimestamp) => ({ source: 'web', status: 'new', createdAt: serverTimestamp() });

export async function submitBooking(data) {
  const { db, collection, doc, serverTimestamp, setDoc } = await loadData();
  const record = {
    reference: data.reference,
    service: data.service,
    clinician: data.clinician,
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
    ...meta(serverTimestamp),
  };
  await setDoc(doc(collection(db, 'bookings')), record);
  return { ok: true };
}

/** Concession requests may include a supporting document (PDF, JPG or PNG, up to 5 MB). */
export async function submitConcession(data, file) {
  const { db, storage, collection, doc, ref, serverTimestamp, setDoc, uploadBytes } = await loadData();
  const docRef = doc(collection(db, 'concessions'));
  let documentPath = '';
  if (file) {
    const safeName = file.name.replace(/[^\w.-]+/g, '_').slice(-80);
    const fileRef = ref(storage, `concessions/${docRef.id}/${safeName}`);
    await uploadBytes(fileRef, file, { contentType: file.type });
    documentPath = fileRef.fullPath;
  }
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
    ...meta(serverTimestamp),
  });
  return { ok: true };
}
