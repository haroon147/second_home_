// Checks firestore.rules and storage.rules in the local emulator.
// Run from backend/:  npm test
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getBytes } from 'firebase/storage';

const env = await initializeTestEnvironment({
  projectId: 'demo-second-home',
  firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  storage: { rules: readFileSync('storage.rules', 'utf8') },
});

const visitor = env.unauthenticatedContext();
const staff = env.authenticatedContext('staff1', { staff: true });
const db = visitor.firestore();

const booking = () => ({
  reference: 'SH-AB12C', service: 'counselling', clinician: 'any', mode: 'clinic',
  date: '2027-01-05', time: '10:00', childName: 'Ali', childAge: '4 years', parentName: 'Sara',
  phone: '03001234567', confirmVia: 'whatsapp', notes: '', language: 'en',
  source: 'web', status: 'new', createdAt: serverTimestamp(),
});
const concession = (id, extra = {}) => ({
  childName: 'Ali', childAge: '4 years', parentName: 'Sara', phone: '03001234567',
  service: 'counselling', reasonType: 'reason1', reason: 'Limited income', consent: true,
  documentPath: `concessions/${id}/proof.pdf`, language: 'ur', source: 'web', status: 'new',
  createdAt: serverTimestamp(), ...extra,
});

let passed = 0;
async function check(name, fn) {
  await fn();
  passed++;
  console.log('  ok -', name);
}

await check('visitor can create a valid booking', () => assertSucceeds(setDoc(doc(db, 'bookings/b1'), booking())));
await check('visitor cannot read bookings', () => assertFails(getDoc(doc(db, 'bookings/b1'))));
await check('staff can read bookings', () => assertSucceeds(getDoc(doc(staff.firestore(), 'bookings/b1'))));
await check('bad phone is refused', () => assertFails(setDoc(doc(db, 'bookings/b2'), { ...booking(), phone: '12345' })));
await check('extra fields are refused', () => assertFails(setDoc(doc(db, 'bookings/b3'), { ...booking(), admin: true })));
await check('status must be new', () => assertFails(setDoc(doc(db, 'bookings/b4'), { ...booking(), status: 'confirmed' })));
await check('huge notes are refused', () => assertFails(setDoc(doc(db, 'bookings/b5'), { ...booking(), notes: 'x'.repeat(2001) })));
await check('visitor cannot overwrite a booking', () => assertFails(setDoc(doc(db, 'bookings/b1'), booking())));

await check('visitor can create a valid concession', () => assertSucceeds(setDoc(doc(db, 'concessions/c1'), concession('c1'))));
await check('concession without consent is refused', () => assertFails(setDoc(doc(db, 'concessions/c2'), concession('c2', { consent: false }))));
await check('document path must match the request', () => assertFails(setDoc(doc(db, 'concessions/c3'), concession('c3', { documentPath: 'concessions/other/x.pdf' }))));
await check('visitor cannot read concessions', () => assertFails(getDoc(doc(db, 'concessions/c1'))));
await check('other collections are closed', () => assertFails(setDoc(doc(db, 'notes/n1'), { a: 1 })));

const st = visitor.storage();
const pdf = new Uint8Array([37, 80, 68, 70]);
await check('visitor can upload a small PDF', () => assertSucceeds(uploadBytes(ref(st, 'concessions/c1/proof.pdf'), pdf, { contentType: 'application/pdf' })));
await check('other file types are refused', () => assertFails(uploadBytes(ref(st, 'concessions/c1/run.exe'), pdf, { contentType: 'application/x-msdownload' })));
await check('files over 5 MB are refused', () => assertFails(uploadBytes(ref(st, 'concessions/c1/big.pdf'), new Uint8Array(5 * 1024 * 1024 + 1), { contentType: 'application/pdf' })));
await check('visitor cannot download documents', () => assertFails(getBytes(ref(st, 'concessions/c1/proof.pdf'))));
await check('staff can download documents', () => assertSucceeds(getBytes(ref(staff.storage(), 'concessions/c1/proof.pdf'))));

await env.cleanup();
assert.equal(passed, 18);
console.log(`\nAll ${passed} rule checks passed.`);
process.exit(0);
