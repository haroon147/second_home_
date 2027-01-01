// Checks firestore.rules in the local emulator.
// Run from backend/:  npm test
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  doc, getDoc, getDocs, collection, query, where, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, arrayUnion, arrayRemove,
} from 'firebase/firestore';

const env = await initializeTestEnvironment({
  projectId: 'demo-second-home',
  firestore: { rules: readFileSync('firestore.rules', 'utf8') },
});

// ---------- seed a clinic ----------
await env.withSecurityRulesDisabled(async (ctx) => {
  const d = ctx.firestore();
  await setDoc(doc(d, 'config/clinic'), { bankTransfer: true, payAtClinic: true, phoneDisplay: '0316 8019173' });
  // Someone whose profile SAYS admin – must not get admin rights (only admin@secondhome.com is admin).
  await setDoc(doc(d, 'users/fake'), { role: 'admin', name: 'Fake', email: 'f@x.pk', active: true });
  await setDoc(doc(d, 'users/doc1'), { role: 'doctor', name: 'Dr One', email: 'd1@x.pk', active: true });
  await setDoc(doc(d, 'users/doc2'), { role: 'doctor', name: 'Dr Two', email: 'd2@x.pk', active: true });
  await setDoc(doc(d, 'users/gone'), { role: 'doctor', name: 'Old', email: 'o@x.pk', active: false });
  await setDoc(doc(d, 'doctors/doc1'), { name: 'Dr One', active: true, services: ['counselling'] });
  await setDoc(doc(d, 'doctors/doc2'), { name: 'Dr Two', active: true, services: ['counselling'],
    payAccount: { bankName: 'JazzCash', accountTitle: 'Dr Two', accountNumber: '03001112223', iban: '' } });
  await setDoc(doc(d, 'services/counselling'), { fee: 3000, active: true, online: true });
  await setDoc(doc(d, 'services/day-care'), { fee: 5000, active: true, online: false });
});

const guest = env.unauthenticatedContext().firestore();
const patientCtx = env.authenticatedContext('pat1', { email: 'p@x.pk' });
const patient = patientCtx.firestore();
const ADMIN = { email: 'admin@secondhome.com', firebase: { sign_in_provider: 'password' } };
const admin = env.authenticatedContext('admin1', ADMIN).firestore();
const fake = env.authenticatedContext('fake', { email: 'f@x.pk', firebase: { sign_in_provider: 'password' } }).firestore();
const doc1 = env.authenticatedContext('doc1').firestore();
const doc2 = env.authenticatedContext('doc2').firestore();
const gone = env.authenticatedContext('gone').firestore();

let n = 0;
let failed = 0;
async function check(name, fn) {
  n++;
  try {
    await fn();
    console.log('  ok -', name);
  } catch (e) {
    failed++;
    console.log('  FAIL -', name, '\n     ', e.message.split('\n')[0]);
  }
}

const booking = (over = {}) => ({
  reference: 'SH-AB12C', patientUid: null, service: 'counselling', doctorId: 'doc1', doctorName: 'Dr One',
  mode: 'clinic', date: '2027-01-05', time: '10:00', childName: 'Ali', childAge: '4 years', parentName: 'Sara',
  phone: '03001234567', confirmVia: 'whatsapp', notes: '', language: 'en', source: 'web', fee: 3000,
  paymentMethod: 'clinic', paymentStatus: 'unpaid', paymentProofPath: '', status: 'pending',
  createdAt: serverTimestamp(), ...over,
});

/** What the website does for a file: one doc with the details + base64 chunks, in one batch. */
function upload(db, id, { kind = 'payment', type = 'image/jpeg', size = 4, chunks = ['JVBERg=='], meta = {} } = {}) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'uploads', id), { kind, name: 'proof.jpg', type, size, chunks: chunks.length, createdAt: serverTimestamp(), ...meta });
  chunks.forEach((data, i) => batch.set(doc(db, 'uploads', id, 'chunks', String(i)), { data }));
  return batch.commit();
}

/** What the website does: booking + claim its slot, in one batch. */
function book(db, id, over = {}) {
  const b = booking(over);
  const batch = writeBatch(db);
  batch.set(doc(db, 'bookings', id), b);
  batch.set(doc(db, 'slots', `${b.doctorId}_${b.date}`), { doctorId: b.doctorId, date: b.date, taken: arrayUnion(b.time), lastBookingId: id }, { merge: true });
  return batch.commit();
}

console.log('\nBookings');
await check('guest can book a free slot (pay at clinic)', () => assertSucceeds(book(guest, 'b1')));
await check('the same slot cannot be booked twice', () => assertFails(book(guest, 'b2')));
await check('another time on the same day works', () => assertSucceeds(book(guest, 'b3', { time: '11:00' })));
await check('booking without claiming a slot is refused', () => assertFails(setDoc(doc(guest, 'bookings/b4'), booking({ time: '12:00' }))));
await check('blocking a slot without a booking is refused', () =>
  assertFails(setDoc(doc(guest, 'slots/doc1_2027-01-09'), { doctorId: 'doc1', date: '2027-01-09', taken: ['09:00'], lastBookingId: 'nope' })));
await check('wrong fee is refused', () => assertFails(book(guest, 'b5', { time: '13:00', fee: 1 })));
await check('doctor who does not offer the service is refused', () =>
  assertFails(book(guest, 'b6', { time: '13:00', service: 'day-care', fee: 5000 })));
await check('online mode for a clinic-only service is refused', () =>
  assertFails(book(guest, 'b7', { time: '13:00', mode: 'online', doctorId: 'doc1' , service: 'day-care', fee: 5000 })));
await check('bank transfer needs a proof path for this booking', () =>
  assertFails(book(guest, 'b8', { time: '14:00', paymentMethod: 'bank', paymentStatus: 'submitted', paymentProofPath: '' })));
const BANK = 'bankBooking0001';
await check('bank transfer pointing at a missing file is refused', () =>
  assertFails(book(guest, BANK, { time: '14:00', paymentMethod: 'bank', paymentStatus: 'submitted', paymentProofPath: `uploads/pay_${BANK}` })));
await check('guest can upload a payment proof', () => assertSucceeds(upload(guest, `pay_${BANK}`)));
await check('bank transfer with proof works', () =>
  assertSucceeds(book(guest, BANK, { time: '14:00', paymentMethod: 'bank', paymentStatus: 'submitted', paymentProofPath: `uploads/pay_${BANK}` })));

// Online transfer to the doctor's own account
const TO_DOC = (id, over = {}) => ({ doctorId: 'doc2', doctorName: 'Dr Two', paymentMethod: 'doctor', paymentStatus: 'submitted', paymentProofPath: `uploads/pay_${id}`, ...over });
await check('guest can upload proofs for transfers to a doctor', async () => {
  for (const id of ['toDoctor0001', 'toDoctor0002', 'toDoctor0003']) await assertSucceeds(upload(guest, `pay_${id}`));
});
await check('transfer to the doctor is refused while the admin has it switched off', () =>
  assertFails(book(guest, 'toDoctor0001', { time: '09:00', date: '2027-02-01', ...TO_DOC('toDoctor0001') })));
await check('admin switches on transfer to the doctor', () => assertSucceeds(updateDoc(doc(admin, 'config/clinic'), { payToDoctor: true })));
await check('transfer to a doctor with no account details is refused', () =>
  assertFails(book(guest, 'toDoctor0002', { time: '09:00', date: '2027-02-01', ...TO_DOC('toDoctor0002', { doctorId: 'doc1', doctorName: 'Dr One' }) })));
await check('transfer to the doctor needs its proof', () =>
  assertFails(book(guest, 'noProof0001x', { time: '09:00', date: '2027-02-01', ...TO_DOC('noProof0001x') })));
await check('transfer to the doctor with proof works', () =>
  assertSucceeds(book(guest, 'toDoctor0001', { time: '09:00', date: '2027-02-01', ...TO_DOC('toDoctor0001') })));
await check('a transfer to the doctor cannot pretend to be unpaid without proof', () =>
  assertFails(book(guest, 'toDoctor0003', { time: '10:00', date: '2027-02-01', ...TO_DOC('toDoctor0003', { paymentStatus: 'unpaid', paymentProofPath: '' }) })));

// Busy days: a way to pay switched off on chosen dates
await check('admin switches paying at the clinic off on a busy day', () =>
  assertSucceeds(updateDoc(doc(admin, 'config/clinic'), { payOff: { clinic: ['2027-02-02'] } })));
await check('pay at the clinic is refused on that day', () => assertFails(book(guest, 'busy1', { time: '09:00', date: '2027-02-02' })));
await check('pay at the clinic still works on other days', () => assertSucceeds(book(guest, 'busy2', { time: '09:00', date: '2027-02-03' })));
await check('online payment still works on the busy day', async () => {
  await assertSucceeds(upload(guest, 'pay_busyBank0001'));
  await assertSucceeds(book(guest, 'busyBank0001', { time: '10:00', date: '2027-02-02', paymentMethod: 'bank', paymentStatus: 'submitted', paymentProofPath: 'uploads/pay_busyBank0001' }));
});

await check('unknown confirmation channel is refused', () => assertFails(book(guest, 'b14', { time: '15:00', confirmVia: 'fax' })));
await check('status must start as pending', () => assertFails(book(guest, 'b10', { time: '15:00', status: 'confirmed' })));
await check('guest cannot pretend to be a patient account', () => assertFails(book(guest, 'b11', { time: '15:00', patientUid: 'pat1' })));
await check('signed-in patient can book for themselves', () => assertSucceeds(book(patient, 'b12', { time: '16:00', patientUid: 'pat1' })));
await check('patient can read their own booking', () => assertSucceeds(getDoc(doc(patient, 'bookings/b12'))));
await check('patient can list their own bookings', () => assertSucceeds(getDocs(query(collection(patient, 'bookings'), where('patientUid', '==', 'pat1')))));
await check('patient cannot read someone else’s booking', () => assertFails(getDoc(doc(patient, 'bookings/b1'))));
await check('guest cannot read bookings', () => assertFails(getDoc(doc(guest, 'bookings/b1'))));
await check('anyone can read booked times (no names)', () => assertSucceeds(getDoc(doc(guest, 'slots/doc1_2027-01-05'))));
await check('patient cannot change a booking', () => assertFails(updateDoc(doc(patient, 'bookings/b12'), { status: 'confirmed' })));

console.log('\nDoctors');
await check('doctor can read bookings (for patient history)', () => assertSucceeds(getDoc(doc(doc1, 'bookings/b1'))));
await check('doctor can confirm their own booking and verify payment', () =>
  assertSucceeds(updateDoc(doc(doc1, 'bookings', BANK), { status: 'confirmed', paymentStatus: 'verified', updatedBy: 'doc1', updatedAt: serverTimestamp() })));
await check('doctor cannot update another doctor’s booking', () =>
  assertFails(updateDoc(doc(doc2, 'bookings/b1'), { status: 'confirmed', updatedBy: 'doc2' })));
await check('doctor cannot change the fee', () => assertFails(updateDoc(doc(doc1, 'bookings/b1'), { fee: 0, updatedBy: 'doc1' })));
await check('doctor can free a slot when cancelling', () =>
  assertSucceeds(updateDoc(doc(doc1, 'slots/doc1_2027-01-05'), { taken: arrayRemove('11:00') })));
await check('doctor can mark leave days on own profile', () => assertSucceeds(updateDoc(doc(doc1, 'doctors/doc1'), { offDates: ['2027-01-20'] })));
await check('doctor can set their own account for transfers', () =>
  assertSucceeds(updateDoc(doc(doc1, 'doctors/doc1'), { payAccount: { bankName: 'Meezan Bank', accountTitle: 'Dr One', accountNumber: '0101', iban: 'PK00' } })));
await check('doctor cannot add other fields to the account', () =>
  assertFails(updateDoc(doc(doc1, 'doctors/doc1'), { payAccount: { accountNumber: '1', verified: true } })));
await check('doctor cannot set another doctor’s account', () =>
  assertFails(updateDoc(doc(doc1, 'doctors/doc2'), { payAccount: { accountNumber: '999' } })));
await check('doctor cannot change own services or name', () => assertFails(updateDoc(doc(doc1, 'doctors/doc1'), { name: 'Prof' })));
await check('doctor cannot change fees', () => assertFails(updateDoc(doc(doc1, 'services/counselling'), { fee: 1, active: true })));
await check('doctor cannot read concessions', () => assertFails(getDoc(doc(doc1, 'concessions/c1'))));
await check('deactivated doctor loses access', () => assertFails(getDoc(doc(gone, 'bookings/b1'))));

console.log('\nAdmin');
await check('admin can change a fee', () => assertSucceeds(updateDoc(doc(admin, 'services/counselling'), { fee: 3500, active: true })));
await check('admin can add a doctor', () => assertSucceeds(setDoc(doc(admin, 'users/doc3'), { role: 'doctor', name: 'Dr Three', email: 'd3@x.pk', active: true })));
await check('admin can update any booking', () => assertSucceeds(updateDoc(doc(admin, 'bookings/b1'), { status: 'completed', updatedBy: 'admin1' })));
await check('admin can list patients', () => assertSucceeds(getDocs(query(collection(admin, 'users'), where('role', '==', 'patient')))));
await check('admin can edit clinic settings', () => assertSucceeds(updateDoc(doc(admin, 'config/clinic'), { payAtClinic: false })));
await check('booking at clinic is refused once admin turns it off', () => assertFails(book(guest, 'b13', { time: '17:00', fee: 3500 })));

console.log('\nAccounts');
await check('patient can create their own profile', () =>
  assertSucceeds(setDoc(doc(patient, 'users/pat1'), { role: 'patient', name: 'Sara', email: 'p@x.pk', phone: '03001234567', active: true, createdAt: serverTimestamp() })));
await check('nobody can sign up as a doctor', () =>
  assertFails(setDoc(doc(env.authenticatedContext('evil', { email: 'e@x.pk' }).firestore(), 'users/evil'), { role: 'doctor', name: 'E', email: 'e@x.pk', active: true, createdAt: serverTimestamp() })));
await check('patient cannot make themselves admin', () => assertFails(updateDoc(doc(patient, 'users/pat1'), { role: 'admin' })));
await check('patient can update their name and phone', () => assertSucceeds(updateDoc(doc(patient, 'users/pat1'), { name: 'Sara K', phone: '03111234567' })));
await check('patient cannot read other users', () => assertFails(getDoc(doc(patient, 'users/doc1'))));
await check('a profile saying "admin" gives no admin rights', () => assertFails(updateDoc(doc(fake, 'services/counselling'), { fee: 1, active: true })));
await check('a profile saying "admin" cannot read patients', () => assertFails(getDocs(query(collection(fake, 'users'), where('role', '==', 'patient')))));
await check('the admin cannot create a second admin', () =>
  assertFails(setDoc(doc(admin, 'users/admin2'), { role: 'admin', name: 'Two', email: 'two@x.pk', active: true })));
await check('the admin cannot turn a doctor into an admin', () => assertFails(updateDoc(doc(admin, 'users/doc1'), { role: 'admin' })));
await check('the admin email is only admin with a password login', () =>
  assertFails(updateDoc(doc(env.authenticatedContext('x', { email: 'admin@secondhome.com', firebase: { sign_in_provider: 'anonymous' } }).firestore(), 'config/clinic'), { payAtClinic: true })));
await check('the admin cannot sign up as a patient', () =>
  assertFails(setDoc(doc(admin, 'users/admin1'), { role: 'patient', name: 'A', email: 'admin@secondhome.com', phone: '', active: true, createdAt: serverTimestamp() })));
console.log('\nConcessions');
const concession = (over = {}) => ({
  childName: 'Ali', childAge: '4', parentName: 'Sara', phone: '03001234567', service: 'counselling',
  reasonType: 'reason1', reason: '', consent: true, documentPath: '', language: 'en', source: 'web', patientUid: null,
  status: 'new', createdAt: serverTimestamp(), ...over,
});
await check('guest can send a concession request', () => assertSucceeds(setDoc(doc(guest, 'concessions/c1'), concession())));
await check('concession without consent is refused', () => assertFails(setDoc(doc(guest, 'concessions/c2'), concession({ consent: false }))));
await check('admin can read and approve a concession', () =>
  assertSucceeds(updateDoc(doc(admin, 'concessions/c1'), { status: 'approved', reviewNote: 'ok', updatedBy: 'admin1' })));

console.log('\nFiles (stored in Firestore)');
const read = (db, id) => getDocs(collection(db, 'uploads', id, 'chunks'));
await check('a stored proof cannot be replaced', () => assertFails(upload(guest, `pay_${BANK}`)));
await check('other file types are refused', () => assertFails(upload(guest, 'pay_otherBooking01', { type: 'application/x-msdownload' })));
await check('files over 5 MB are refused', () => assertFails(upload(guest, 'pay_otherBooking02', { size: 5 * 1024 * 1024 + 1 })));
await check('more chunks than declared are refused', () => {
  const batch = writeBatch(guest);
  batch.set(doc(guest, 'uploads/pay_otherBooking03'), { kind: 'payment', name: 'a.jpg', type: 'image/jpeg', size: 4, chunks: 1, createdAt: serverTimestamp() });
  batch.set(doc(guest, 'uploads/pay_otherBooking03/chunks/0'), { data: 'AAAA' });
  batch.set(doc(guest, 'uploads/pay_otherBooking03/chunks/1'), { data: 'AAAA' });
  return assertFails(batch.commit());
});
await check('a chunk over 700,000 characters is refused', () => assertFails(upload(guest, 'pay_otherBooking04', { chunks: ['A'.repeat(700001)] })));
await check('a payment file cannot use a concession name', () => assertFails(upload(guest, 'con_otherBooking05', { kind: 'payment' })));
await check('guest cannot download payment proofs', () => assertFails(read(guest, `pay_${BANK}`)));
await check('doctor can view payment proofs', () => assertSucceeds(read(doc1, `pay_${BANK}`)));
await check('doctor can read the file details', () => assertSucceeds(getDoc(doc(doc1, 'uploads', `pay_${BANK}`))));
await check('deactivated doctor cannot view payment proofs', () => assertFails(read(gone, `pay_${BANK}`)));
await check('guest can upload a concession document', () => assertSucceeds(upload(guest, 'con_concession0001', { kind: 'concession', type: 'application/pdf' })));
await check('concession pointing at its document works', () =>
  assertSucceeds(setDoc(doc(guest, 'concessions/concession0001'), concession({ documentPath: 'uploads/con_concession0001' }))));
await check('concession pointing at a missing document is refused', () =>
  assertFails(setDoc(doc(guest, 'concessions/concession0002'), concession({ documentPath: 'uploads/con_concession0002' }))));
await check('doctor cannot view concession documents', () => assertFails(read(doc1, 'con_concession0001')));
await check('admin can view concession documents', () => assertSucceeds(read(admin, 'con_concession0001')));

console.log('\nWebsite content');
await check('anyone can read articles, FAQs and packages', () =>
  Promise.all(['articles', 'faqs', 'packages'].map((c) => assertSucceeds(getDocs(collection(guest, c))))));
await check('admin can edit an article', () => assertSucceeds(setDoc(doc(admin, 'articles/what-is-aba'), { title: { en: 'What is ABA?' } })));
await check('admin can edit a package price', () => assertSucceeds(setDoc(doc(admin, 'packages/monthly'), { price: 'PKR 20,000' })));
await check('doctor cannot edit website content', () => assertFails(setDoc(doc(doc1, 'faqs/f1'), { q: { en: 'x' } })));
await check('guest cannot edit website content', () => assertFails(setDoc(doc(guest, 'packages/monthly'), { price: '1' })));
await check('doctor cannot delete a service', () => assertFails(deleteDoc(doc(doc1, 'services/day-care'))));
await check('guest cannot delete a service', () => assertFails(deleteDoc(doc(guest, 'services/day-care'))));
await check('admin can delete a service and note it as removed', async () => {
  const b = writeBatch(admin);
  b.delete(doc(admin, 'services/day-care'));
  b.set(doc(admin, 'config/clinic'), { removed: { services: arrayUnion('day-care') } }, { merge: true });
  await assertSucceeds(b.commit());
});
await check('a deleted service can no longer be booked', () =>
  assertFails(book(guest, 'b20', { time: '15:00', service: 'day-care', fee: 5000 })));
await check('admin can delete an article', () => assertSucceeds(deleteDoc(doc(admin, 'articles/what-is-aba'))));
await env.cleanup();
console.log(failed ? `\n${failed} of ${n} checks FAILED.` : `\nAll ${n} rule checks passed.`);
process.exit(failed ? 1 : 0);
