// End-to-end test of the website + the staff actions, against the local Firebase emulators.
// Run from e2e/:  npm test   (starts the emulators, the website in emulator mode, and Edge headless)
//
// Staff actions (admin seeding, doctor confirming, cancelling…) are done with the Firebase JS SDK using
// the same writes as the Flutter app (mobile/lib/data/repo.dart), through the real security rules.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import {
  getFirestore, connectFirestoreEmulator, doc, setDoc, getDoc, getDocs, collection, query, where, writeBatch,
  serverTimestamp, arrayUnion, arrayRemove, updateDoc,
} from 'firebase/firestore';

const PORT = 5179;
const SITE = `http://localhost:${PORT}`;
// Password for the admin account in the local test database only (never the real one).
const ADMIN_TEST_PASSWORD = 'local-test-admin-1';
mkdirSync('screenshots', { recursive: true });

// ---------- Firebase clients (each its own app = its own login) ----------
function client(name) {
  const app = initializeApp({ apiKey: 'demo-key', projectId: 'demo-second-home', authDomain: 'localhost' }, name);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8181);
  return { auth, db };
}
const admin = client('admin');
const doctor = client('doctor');
const doctor2 = client('doctor2');
const other = client('other');

// ---------- checks ----------
let n = 0;
let failed = 0;
let page;
async function check(name, fn) {
  n++;
  try {
    await fn();
    console.log('  ok -', name);
  } catch (e) {
    failed++;
    console.log('  FAIL -', name, '\n     ', String(e.message || e).split('\n')[0]);
    await page?.screenshot({ path: `screenshots/fail-${n}.png`, fullPage: true }).catch(() => {});
  }
}
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, msg, ms = 15000) {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    try {
      last = await fn();
      if (last) return last;
    } catch (e) {
      last = e;
    }
    await sleep(250);
  }
  throw new Error(`${msg} (timed out)`);
}

// ---------- start the website in emulator mode ----------
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], {
  cwd: '../web',
  shell: true,
  env: { ...process.env, VITE_FIREBASE_EMULATORS: '1', BROWSER: 'none' },
  stdio: 'ignore',
});
const stop = () => {
  try {
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(vite.pid), '/T', '/F']);
    else vite.kill();
  } catch {}
};
process.on('exit', stop);
await until(async () => (await fetch(SITE)).ok, 'website did not start', 60000);

// ---------- what the admin does in the app ----------
console.log('\nAdmin sets up the clinic (as in the staff app)');
const DOCTOR_EMAIL = 'dr.ayesha@secondhome.com';
const DOCTOR2_EMAIL = 'dr.bilal@secondhome.com';
const everyDay = Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, { start: '09:00', end: '13:00' }]));
let doctorUid;
let doctor2Uid;

await check('the fixed admin account signs in', async () => {
  await createUserWithEmailAndPassword(admin.auth, 'admin@secondhome.com', ADMIN_TEST_PASSWORD);
  expect(admin.auth.currentUser.email === 'admin@secondhome.com', 'not signed in');
});
await check('admin saves clinic settings, services and fees', async () => {
  const b = writeBatch(admin.db);
  b.set(doc(admin.db, 'config/clinic'), {
    name: 'Second Home', phoneDisplay: '0316 8019173', phoneHref: 'tel:+923168019173', whatsapp: '923168019173',
    payAtClinic: true, bankTransfer: true, bookingDaysAhead: 14,
    bank: { bankName: 'Meezan Bank', accountTitle: 'Second Home Clinic', accountNumber: '0123-4567890', iban: 'PK00MEZN0000000123456789', note: { en: 'Use your child’s name as reference.', ur: '' } },
  });
  b.set(doc(admin.db, 'services/counselling'), { name: { en: 'Counselling', ur: 'کونسلنگ' }, fee: 3000, unit: { en: 'per session', ur: 'فی سیشن' }, online: true, active: true, order: 0, icon: '💬' });
  b.set(doc(admin.db, 'services/occupational-therapy'), { name: { en: 'Occupational therapy', ur: 'آکیوپیشنل تھراپی' }, fee: 4000, online: false, active: true, order: 1, icon: '🧸' });
  b.set(doc(admin.db, 'services/day-care'), { name: { en: 'Day care', ur: 'ڈے کیئر' }, fee: 5000, online: false, active: false, order: 2 });
  await b.commit();
});
await check('admin adds two doctors with logins and timings', async () => {
  for (const [c, email, name, services] of [
    [doctor, DOCTOR_EMAIL, 'Dr Ayesha Khan', ['counselling', 'occupational-therapy']],
    [doctor2, DOCTOR2_EMAIL, 'Dr Bilal Ahmed', ['counselling']],
  ]) {
    const cred = await createUserWithEmailAndPassword(c.auth, email, 'doctor123'); // the app uses a 2nd Firebase app for this
    const uid = cred.user.uid;
    const b = writeBatch(admin.db);
    b.set(doc(admin.db, 'users', uid), { role: 'doctor', name, email, phone: '', active: true, createdAt: serverTimestamp(), createdBy: admin.auth.currentUser.uid });
    b.set(doc(admin.db, 'doctors', uid), { name, title: 'Clinical psychologist', services, slotMinutes: 60, schedule: everyDay, offDates: [], active: true, order: name.includes('Ayesha') ? 1 : 2 });
    await b.commit();
    if (name.includes('Ayesha')) doctorUid = uid;
    else doctor2Uid = uid;
  }
});

// ---------- website ----------
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
ctx.setDefaultTimeout(12000);
page = await ctx.newPage();
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));
const go = (path) => page.goto(SITE + path, { waitUntil: 'load' });

console.log('\nWebsite: visitor');
await check('home page loads with the header', async () => {
  await go('/');
  await page.getByRole('link', { name: /Second Home/ }).first().waitFor();
});
await check('home page: animated scene plays and everything ends up visible', async () => {
  await page.locator('.ks-scene svg[role=img]').waitFor();
  await sleep(3500); // let the entrance animation finish
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll('.gs-hero .gs-word, .gs-hero .gs-fade, .ks-kid1, .ks-kid2, .ks-block, .ks-balloon')]
      .filter((e) => getComputedStyle(e).visibility === 'hidden' || Number(getComputedStyle(e).opacity) < 0.95).length);
  expect(hidden === 0, `${hidden} hero items still hidden after the intro`);
  await page.screenshot({ path: 'screenshots/home-hero.png', timeout: 30000 });
  // scroll through the page: every section should reveal
  for (let y = 0; y < 9000; y += 600) {
    await page.mouse.wheel(0, 600);
    await sleep(120);
  }
  await sleep(1500);
  const stillHidden = await page.evaluate(() =>
    [...document.querySelectorAll('.gs-reveal, .gs-card, .gs-step')].filter((e) => Number(getComputedStyle(e).opacity) < 0.95).length);
  expect(stillHidden === 0, `${stillHidden} sections never appeared after scrolling`);
  await page.screenshot({ path: 'screenshots/home-full.png', fullPage: true, timeout: 30000 });
  const counts = await page.locator('.gs-count').allInnerTexts();
  expect(counts.every((c) => Number(c) > 0), 'counters stuck at ' + counts.join(','));
});
await check('home page with "reduce motion": everything shows straight away', async () => {
  const p2 = await ctx.newPage();
  await p2.emulateMedia({ reducedMotion: 'reduce' });
  await p2.goto(SITE + '/', { waitUntil: 'load' });
  await p2.locator('.ks-scene').waitFor();
  const hidden = await p2.evaluate(() =>
    [...document.querySelectorAll('.gs-word, .gs-fade, .gs-reveal, .gs-card, .gs-step, .ks-block')].filter((e) => Number(getComputedStyle(e).opacity) < 0.95).length);
  await p2.close();
  expect(hidden === 0, `${hidden} items hidden with reduced motion`);
});
await check('home page on a phone: no sideways scrolling', async () => {
  const p3 = await ctx.newPage();
  await p3.setViewportSize({ width: 390, height: 844 });
  await p3.goto(SITE + '/', { waitUntil: 'load' });
  await sleep(3000);
  const wide = await p3.evaluate(() => document.documentElement.scrollWidth);
  await p3.screenshot({ path: 'screenshots/home-phone.png' });
  await p3.close();
  expect(wide <= 390, 'page is ' + wide + 'px wide');
});
await check('signed-out header shows "Sign in" at the far right', async () => {
  await go('/');
  const signIn = page.locator('header').getByRole('link', { name: 'Sign in' });
  await signIn.waitFor();
  await assertRightmost(signIn);
});
await check('fees page shows the admin’s live fee', async () => {
  await go('/fees');
  await page.getByText('Rs 3,000').first().waitFor({ timeout: 10000 });
});
await check('team page lists the doctors added in the app', async () => {
  await go('/team');
  await page.getByRole('heading', { name: 'Dr Ayesha Khan' }).waitFor();
  await page.getByRole('heading', { name: 'Dr Bilal Ahmed' }).waitFor();
});
await check('hidden service (day care) is not bookable', async () => {
  await go('/book');
  await page.locator('#service option[value="occupational-therapy"]').waitFor({ state: 'attached' });
  const options = await until(async () => {
    const o = await page.locator('#service option').allTextContents();
    return o.length === 3 && o; // "Select…" + the 2 bookable services
  }, 'service list did not switch to the admin’s services');
  expect(!options.some((o) => o.includes('Day care')), 'Day care offered: ' + options.join(' | '));
  expect(options.some((o) => o.includes('Counselling') && o.includes('Rs 3,000')), 'fee not shown in list');
});

console.log('\nWebsite: parent creates an account');
const PARENT = { name: 'Sara Malik', email: 'sara@example.com', phone: '0300 1234567', password: 'sara12345' };
await check('register → straight to booking, signed in', async () => {
  await go('/account?register=1');
  await page.fill('#name', PARENT.name);
  await page.fill('#email', PARENT.email);
  await page.fill('#phone', PARENT.phone);
  await page.fill('#password', PARENT.password);
  await page.locator('form button[type=submit]').click();
  await page.waitForURL('**/book');
  await page.getByText('Welcome, Sara!').waitFor();
});
await check('header shows the parent’s name at the far right', async () => {
  const chip = page.locator('header').getByRole('button', { name: /Signed in as Sara Malik/ });
  await chip.waitFor();
  expect((await chip.innerText()).includes('Sara'), 'name not visible');
  await assertRightmost(chip);
  await page.locator('header').screenshot({ path: 'screenshots/header-signed-in.png' });
});
await check('account menu opens with name, email, bookings and sign out', async () => {
  await page.locator('header').getByRole('button', { name: /Signed in as/ }).click();
  const menu = page.getByRole('menu');
  await menu.getByText('sara@example.com').waitFor();
  await menu.getByRole('menuitem', { name: /My bookings/ }).waitFor();
  await menu.getByRole('menuitem', { name: /Sign out/ }).waitFor();
  await page.screenshot({ path: 'screenshots/account-menu.png', clip: { x: 766, y: 0, width: 600, height: 420 } });
  await page.keyboard.press('Escape');
  expect(!(await menu.isVisible()), 'menu did not close');
});
await check('parent name and phone are pre-filled on the booking form', async () => {
  expect((await page.inputValue('#parentName')) === PARENT.name, 'name not filled');
  expect((await page.inputValue('#phone')).replace(/\s/g, '') === '03001234567', 'phone not filled');
});

let firstRef;
let firstDate;
let firstTime;
async function chooseService(service) {
  await page.locator(`#service option[value="${service}"]`).waitFor({ state: 'attached' });
  await page.selectOption('#service', service);
}
async function chooseDoctor(name) {
  const opt = page.locator('#doctor option', { hasText: name });
  await opt.waitFor({ state: 'attached' });
  await page.selectOption('#doctor', await opt.getAttribute('value'));
}
async function pickSlot({ service = 'counselling', doctorName, dayIndex = 1, timeIndex = 0 } = {}) {
  await chooseService(service);
  if (doctorName) await chooseDoctor(doctorName);
  const days = page.locator('#date [role=radio]');
  await days.nth(dayIndex).waitFor();
  await days.nth(dayIndex).click();
  const times = page.locator('#time [role=radio]');
  await times.nth(timeIndex).waitFor();
  const label = await times.nth(timeIndex).innerText();
  await times.nth(timeIndex).click();
  return label;
}
async function fillChild(name = 'Ali', age = '4 years') {
  await page.fill('#childName', name);
  await page.fill('#childAge', age);
}

console.log('\nWebsite: booking');
await check('book a free time with Dr Ayesha, pay at clinic', async () => {
  firstTime = await pickSlot({ doctorName: 'Dr Ayesha Khan' });
  expect(firstTime.includes('9:00 AM'), 'first time should be 9:00 AM, got ' + firstTime);
  await fillChild();
  await page.locator('#paymentMethod [role=radio]', { hasText: 'Pay at the clinic' }).click();
  await page.getByRole('button', { name: /Request appointment/ }).click();
  await page.getByText('Thank you! Your request is in.').waitFor();
  firstRef = (await page.locator('strong[dir=ltr]').first().innerText()).trim();
  expect(/^SH-[A-Z0-9]{5}$/.test(firstRef), 'bad reference ' + firstRef);
});
let firstBooking;
await check('booking is saved in Firestore with the right fee, doctor and status', async () => {
  const q = await getDocs(query(collection(admin.db, 'bookings'), where('reference', '==', firstRef)));
  expect(q.size === 1, 'not found');
  firstBooking = { id: q.docs[0].id, ...q.docs[0].data() };
  firstDate = firstBooking.date;
  expect(firstBooking.fee === 3000, 'fee ' + firstBooking.fee);
  expect(firstBooking.doctorId === doctorUid, 'doctor');
  expect(firstBooking.status === 'pending' && firstBooking.paymentStatus === 'unpaid', 'status');
  expect(firstBooking.phone === '03001234567', 'phone not cleaned: ' + firstBooking.phone);
  expect(firstBooking.patientUid !== null, 'not linked to account');
  const slot = await getDoc(doc(admin.db, 'slots', `${doctorUid}_${firstDate}`));
  expect(slot.data().taken.includes('09:00'), 'slot not claimed');
});
await check('the booked time is no longer offered for that doctor', async () => {
  await go('/book');
  await chooseService('counselling');
  await chooseDoctor('Dr Ayesha Khan');
  await page.locator('#date [role=radio]').nth(1).click();
  await page.locator('#time [role=radio]').first().waitFor();
  const times = await page.locator('#time [role=radio]').allInnerTexts();
  expect(!times.some((x) => x.startsWith('9:00')), '9:00 still offered: ' + times.join(','));
});
await check('"any clinician" still offers 9:00 (Dr Bilal is free) and assigns him', async () => {
  await page.selectOption('#doctor', 'any');
  await page.locator('#date [role=radio]').nth(1).click();
  await page.locator('#time [role=radio]', { hasText: '9:00 AM' }).click();
  await page.getByText('with Dr Bilal Ahmed').waitFor();
});
await check('if someone takes the time first, the form stops the booking', async () => {
  // Another family books Dr Bilal at 9:00 while this page has it selected.
  const id = doc(collection(other.db, 'bookings')).id;
  const b = writeBatch(other.db);
  b.set(doc(other.db, 'bookings', id), {
    reference: 'SH-OTHER', patientUid: null, service: 'counselling', doctorId: doctor2Uid, doctorName: 'Dr Bilal Ahmed', mode: 'clinic',
    date: firstDate, time: '09:00', childName: 'Zara', childAge: '5', parentName: 'Hina', phone: '03111111111', confirmVia: 'sms', notes: '',
    language: 'en', source: 'web', fee: 3000, paymentMethod: 'clinic', paymentStatus: 'unpaid', paymentProofPath: '', status: 'pending', createdAt: serverTimestamp(),
  });
  b.set(doc(other.db, 'slots', `${doctor2Uid}_${firstDate}`), { doctorId: doctor2Uid, date: firstDate, taken: arrayUnion('09:00'), lastBookingId: id }, { merge: true });
  await b.commit();
  await fillChild('Hamza', '6 years');
  await page.locator('#paymentMethod [role=radio]', { hasText: 'Pay at the clinic' }).click();
  await page.getByRole('button', { name: /Request appointment/ }).click();
  await until(async () => (await page.getByText(/someone has just booked that time|Please choose one/).count()) > 0, 'no warning shown');
  const q = await getDocs(query(collection(admin.db, 'bookings'), where('childName', '==', 'Hamza')));
  expect(q.size === 0, 'double booking was saved');
});
await check('bank transfer: shows the bank details and needs a proof', async () => {
  await go('/book');
  await pickSlot({ service: 'occupational-therapy', dayIndex: 2 });
  await fillChild('Ali', '4 years');
  await page.locator('#paymentMethod [role=radio]', { hasText: 'Online payment to the clinic' }).click();
  await page.getByText('Meezan Bank').waitFor();
  await page.getByText('PK00MEZN0000000123456789').waitFor();
  await page.getByRole('button', { name: /Request appointment/ }).click();
  await page.getByText('Please upload your payment proof').waitFor();
});
let bankRef;
await check('bank transfer with a screenshot upload is saved', async () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await page.setInputFiles('#proof', { name: 'receipt.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: /Request appointment/ }).click();
  await page.getByText('Thank you! Your request is in.').waitFor();
  await page.getByText('We’ll check your payment and confirm.').waitFor();
  bankRef = (await page.locator('strong[dir=ltr]').first().innerText()).trim();
});
let bankBooking;
await check('the proof is stored in Firestore and the doctor can open it', async () => {
  const q = await getDocs(query(collection(admin.db, 'bookings'), where('reference', '==', bankRef)));
  bankBooking = { id: q.docs[0].id, ...q.docs[0].data() };
  expect(bankBooking.fee === 4000 && bankBooking.paymentStatus === 'submitted', 'bad booking');
  expect(bankBooking.paymentProofPath === `uploads/pay_${bankBooking.id}`, 'bad path ' + bankBooking.paymentProofPath);
  await signInWithEmailAndPassword(doctor.auth, DOCTOR_EMAIL, 'doctor123');
  const meta = await getDoc(doc(doctor.db, bankBooking.paymentProofPath));
  expect(meta.data().type === 'image/png' && meta.data().chunks === 1, 'bad file details');
  const chunks = await getDocs(collection(doctor.db, bankBooking.paymentProofPath, 'chunks'));
  const bytes = Buffer.from(chunks.docs.map((d) => d.data().data).join(''), 'base64');
  expect(bytes.subarray(1, 4).toString() === 'PNG', 'file content wrong');
});

console.log('\nWebsite: My account');
await check('My bookings lists both bookings with their status', async () => {
  await go('/account');
  await page.getByText(firstRef).waitFor();
  await page.getByText(bankRef).waitFor();
  expect((await page.getByText('Waiting for confirmation').count()) === 2, 'expected 2 pending');
  await page.getByText('Payment being checked').waitFor();
});

console.log('\nDoctor works in the app (same writes as the app)');
const updateBooking = async (c, b, patch) => {
  // = Repo.updateBooking in mobile/lib/data/repo.dart
  const batch = writeBatch(c.db);
  batch.update(doc(c.db, 'bookings', b.id), { ...patch, updatedAt: serverTimestamp(), updatedBy: c.auth.currentUser.uid });
  const next = patch.status ?? b.status;
  if (['pending', 'confirmed'].includes(b.status) && ['cancelled', 'rejected'].includes(next)) {
    batch.set(doc(c.db, 'slots', `${b.doctorId}_${b.date}`), { taken: arrayRemove(b.time) }, { merge: true });
  }
  await batch.commit();
};
await check('doctor sees the new bookings (their own list)', async () => {
  const q = await getDocs(query(collection(doctor.db, 'bookings'), where('doctorId', '==', doctorUid)));
  expect(q.size === 2, 'expected 2, got ' + q.size);
});
await check('doctor sees the parent is a returning patient (history by phone)', async () => {
  const q = await getDocs(query(collection(doctor.db, 'bookings'), where('phone', 'in', ['03001234567', '923001234567', '+923001234567'])));
  expect(q.size === 2, 'history size ' + q.size);
});
await check('doctor verifies the bank payment and confirms → parent sees it live', async () => {
  await updateBooking(doctor, bankBooking, { status: 'confirmed', paymentStatus: 'verified' });
  await until(async () => (await page.getByText('Confirmed', { exact: true }).count()) === 1, 'status not updated on the website');
  await page.getByText('Paid', { exact: true }).waitFor();
});
await check('doctor cannot change Dr Bilal’s booking', async () => {
  const q = await getDocs(query(collection(admin.db, 'bookings'), where('reference', '==', 'SH-OTHER')));
  const b = { id: q.docs[0].id, ...q.docs[0].data() };
  let refused = false;
  await updateBooking(doctor, b, { status: 'confirmed' }).catch(() => (refused = true));
  expect(refused, 'was allowed');
});
await check('doctor cancels the 9:00 booking → parent sees “Cancelled” and the time is free again', async () => {
  await updateBooking(doctor, firstBooking, { status: 'cancelled' });
  await until(async () => (await page.getByText('Cancelled', { exact: true }).count()) === 1, 'not shown as cancelled');
  await go('/book');
  await chooseService('counselling');
  await chooseDoctor('Dr Ayesha Khan');
  await page.locator('#date [role=radio]').nth(1).click();
  await page.locator('#time [role=radio]', { hasText: '9:00 AM' }).waitFor();
});
await check('doctor marks a leave day → that day disappears from booking', async () => {
  const day = await page.locator('#date [role=radio]').nth(3).innerText();
  const d = new Date();
  d.setDate(d.getDate() + 3);
  const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  await updateDoc(doc(doctor.db, 'doctors', doctorUid), { offDates: [ymd], updatedAt: serverTimestamp() });
  await until(async () => (await page.locator('#date [role=radio]').nth(3).innerText()) !== day, 'leave day still offered');
});

console.log('\nAdmin changes things in the app → website updates');
await check('admin changes a fee → fees page shows it', async () => {
  await updateDoc(doc(admin.db, 'services/counselling'), { fee: 3500 });
  await go('/fees');
  await page.getByText('Rs 3,500').first().waitFor();
});
await check('admin publishes an article → it shows with headings and lists', async () => {
  await setDoc(doc(admin.db, 'articles/test-article'), {
    title: { en: 'Test article', ur: 'ٹیسٹ' }, excerpt: { en: 'Short summary', ur: '' }, icon: '🧪', color: 'teal', readTime: 2,
    body: { en: 'First paragraph.\n\n## A heading\n- item one\n- item two', ur: '' }, service: 'counselling', active: true, order: 0,
  });
  await go('/resources/test-article');
  await page.getByRole('heading', { name: 'A heading' }).waitFor();
  await page.getByText('item two').waitFor();
});
await check('admin adds an FAQ → parents page shows it', async () => {
  await setDoc(doc(admin.db, 'faqs/faq99'), { q: { en: 'Is parking available?', ur: '' }, a: { en: 'Yes, outside the clinic.', ur: '' }, active: true, order: 0 });
  await go('/resources');
  await page.getByText('Is parking available?').waitFor();
});
await check('admin changes the clinic phone → footer shows it', async () => {
  await updateDoc(doc(admin.db, 'config/clinic'), { phoneDisplay: '0321 5550000', phoneHref: 'tel:+923215550000' });
  await go('/contact');
  await page.getByText('0321 5550000').first().waitFor();
});
await check('admin dashboard numbers (counts and revenue)', async () => {
  const all = await getDocs(collection(admin.db, 'bookings'));
  const paid = all.docs.map((d) => d.data()).filter((b) => b.paymentStatus === 'verified').reduce((a, b) => a + b.fee, 0);
  const patients = await getDocs(query(collection(admin.db, 'users'), where('role', '==', 'patient')));
  expect(all.size === 3, 'bookings ' + all.size);
  expect(paid === 4000, 'revenue ' + paid);
  expect(patients.size === 1, 'patients ' + patients.size);
});
await check('admin switches a doctor off → no longer bookable, and loses access', async () => {
  const b = writeBatch(admin.db);
  b.update(doc(admin.db, 'users', doctor2Uid), { active: false });
  b.update(doc(admin.db, 'doctors', doctor2Uid), { active: false });
  await b.commit();
  await go('/book');
  await chooseService('counselling');
  const options = await until(async () => {
    const o = await page.locator('#doctor option').allTextContents();
    return !o.some((x) => x.includes('Bilal')) && o;
  }, 'Dr Bilal still listed').catch(() => ['Bilal']);
  expect(!options.some((o) => o.includes('Bilal')), 'still listed');
  await signInWithEmailAndPassword(doctor2.auth, DOCTOR2_EMAIL, 'doctor123');
  let refused = false;
  await getDocs(query(collection(doctor2.db, 'bookings'), where('doctorId', '==', doctor2Uid))).catch(() => (refused = true));
  expect(refused, 'switched-off doctor could still read bookings');
});

console.log('\nWebsite: concession, language, sign out');
await check('concession request with a document is saved (admin can read it)', async () => {
  await go('/concession');
  await page.fill('#childName', 'Ali');
  await page.fill('#childAge', '4 years');
  await page.fill('#parentName', 'Sara Malik');
  await page.fill('#phone', '03001234567');
  await page.selectOption('#service', 'counselling');
  await page.selectOption('#reasonType', 'reason1');
  await page.setInputFiles('#document', { name: 'salary.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') });
  await page.check('#consent');
  await page.getByRole('button', { name: /Send my request/ }).click();
  await page.getByText('Your request has been received').waitFor();
  const q = await getDocs(collection(admin.db, 'concessions'));
  const c = q.docs[0].data();
  expect(c.documentPath.startsWith('uploads/con_'), 'no document');
  const chunks = await getDocs(collection(admin.db, c.documentPath, 'chunks'));
  expect(Buffer.from(chunks.docs[0].data().data, 'base64').toString().startsWith('%PDF'), 'document content');
});
await check('a doctor cannot read concession requests', async () => {
  let refused = false;
  await getDocs(collection(doctor.db, 'concessions')).catch(() => (refused = true));
  expect(refused, 'doctor could read');
});
await check('Urdu switches the booking page to right-to-left', async () => {
  await go('/book');
  await page.locator('header').getByRole('button', { name: 'Switch language' }).click();
  await until(async () => (await page.getAttribute('html', 'dir')) === 'rtl', 'not rtl');
  await page.getByText('اپائنٹمنٹ بک کریں').first().waitFor();
  await page.locator('header').screenshot({ path: 'screenshots/header-urdu.png' });
  await page.locator('header').getByRole('button', { name: 'Switch language' }).click();
});
await check('sign out from the account menu → header shows "Sign in" again', async () => {
  await page.locator('header').getByRole('button', { name: /Signed in as/ }).click();
  await page.getByRole('menuitem', { name: /Sign out/ }).click();
  await page.waitForURL(SITE + '/');
  await page.locator('header').getByRole('link', { name: 'Sign in' }).waitFor();
});
await check('wrong password shows a clear message', async () => {
  await go('/account');
  await page.fill('#email', PARENT.email);
  await page.fill('#password', 'wrong-password');
  await page.locator('form button[type=submit]').click();
  await page.getByText('Email or password is not right.').waitFor();
});
await check('sign in again → back to booking with details filled', async () => {
  await page.fill('#password', PARENT.password);
  await page.locator('form button[type=submit]').click();
  await page.waitForURL('**/book');
  await until(async () => (await page.inputValue('#parentName')) === PARENT.name, 'not pre-filled');
});
await check('guest booking (no account) works', async () => {
  await page.locator('header').getByRole('button', { name: /Signed in as/ }).click();
  await page.getByRole('menuitem', { name: /Sign out/ }).click();
  await page.waitForURL(SITE + '/');
  await go('/book');
  await pickSlot({ service: 'counselling', dayIndex: 1, timeIndex: 2 });
  await fillChild('Guest Child', '3 years');
  await page.fill('#parentName', 'Guest Parent');
  await page.fill('#phone', '+92 333 7654321');
  await page.locator('#paymentMethod [role=radio]', { hasText: 'Pay at the clinic' }).click();
  await page.getByRole('button', { name: /Request appointment/ }).click();
  await page.getByText('Thank you! Your request is in.').waitFor();
  const q = await getDocs(query(collection(admin.db, 'bookings'), where('childName', '==', 'Guest Child')));
  expect(q.size === 1 && q.docs[0].data().patientUid === null && q.docs[0].data().phone === '03337654321', 'guest booking wrong');
  expect(q.docs[0].data().fee === 3500, 'new fee not used: ' + q.docs[0].data().fee);
});
await check('the admin account on the website gets the staff message, not a parent profile', async () => {
  await go('/account');
  await page.fill('#email', 'admin@secondhome.com');
  await page.fill('#password', ADMIN_TEST_PASSWORD);
  await page.locator('form button[type=submit]').click();
  await page.waitForURL('**/book'); // wait for the sign-in to finish
  await go('/account');
  await page.getByText('This is a clinic staff account').waitFor();
  const profile = await getDoc(doc(admin.db, 'users', admin.auth.currentUser.uid));
  expect(!profile.exists(), 'a parent profile was created for the admin');
});
await check('phone-size screen: header fits, account button visible', async () => {
  await page.setViewportSize({ width: 390, height: 800 });
  await go('/');
  const box = await page.locator('header').getByRole('button', { name: /Signed in as/ }).boundingBox();
  expect(box && box.x + box.width <= 390, 'off screen');
  await page.locator('header').screenshot({ path: 'screenshots/header-phone.png' });
});

console.log('\nWebsite: three ways to pay');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const payRadio = (name) => page.locator('#paymentMethod [role=radio]', { hasText: name });
let toDoctorBooking;
await check('admin switches on “online transfer to the doctor”; Dr Ayesha has her own account', async () => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await go('/account');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await updateDoc(doc(admin.db, 'config/clinic'), { payToDoctor: true });
  await updateDoc(doc(admin.db, 'doctors', doctorUid), {
    payAccount: { bankName: 'JazzCash', accountTitle: 'Ayesha Khan', accountNumber: '0300-7654321', iban: '' }, updatedAt: serverTimestamp(),
  });
});
await check('all three ways show; a transfer to the doctor shows her own account and needs a screenshot', async () => {
  await go('/book');
  await pickSlot({ doctorName: 'Dr Ayesha Khan', dayIndex: 4 });
  await payRadio('Online transfer to the doctor').waitFor();
  expect((await page.locator('#paymentMethod [role=radio]').count()) === 3, 'expected 3 ways to pay');
  await payRadio('Online transfer to the doctor').click();
  await page.getByText('Send the fee to Dr Ayesha Khan’s account').waitFor();
  await page.getByText('0300-7654321').waitFor();
  expect((await page.getByText('Meezan Bank').count()) === 0, 'the clinic account is shown for a transfer to the doctor');
  await fillChild('Mahnoor', '5 years');
  await page.fill('#parentName', 'Mahnoor’s mother');
  await page.fill('#phone', '03004445556');
  await page.getByRole('button', { name: /Request appointment/ }).click();
  await page.getByText('Please upload your payment proof').waitFor();
  await page.setInputFiles('#proof', { name: 'jazzcash.png', mimeType: 'image/png', buffer: PNG });
  await page.getByRole('button', { name: /Request appointment/ }).click();
  await page.getByText('Thank you! Your request is in.').waitFor();
  await page.getByText('We’ll check your payment and confirm.').waitFor();
  const q = await getDocs(query(collection(admin.db, 'bookings'), where('childName', '==', 'Mahnoor')));
  toDoctorBooking = { id: q.docs[0].id, ...q.docs[0].data() };
  expect(toDoctorBooking.paymentMethod === 'doctor' && toDoctorBooking.paymentStatus === 'submitted', 'saved as ' + toDoctorBooking.paymentMethod);
  expect(toDoctorBooking.doctorId === doctorUid && toDoctorBooking.paymentProofPath === `uploads/pay_${toDoctorBooking.id}`, 'wrong doctor or proof');
});
await check('busy day: “pay at the clinic” is switched off on that date only', async () => {
  await go('/book');
  await chooseService('counselling');
  await chooseDoctor('Dr Ayesha Khan');
  const days = page.locator('#date [role=radio]');
  await days.nth(6).waitFor();
  const busy = await days.nth(5).getAttribute('data-date');
  const other = await days.nth(6).getAttribute('data-date');
  await updateDoc(doc(admin.db, 'config/clinic'), { payOff: { clinic: [busy] } });
  await page.locator(`#date [data-date="${busy}"]`).click();
  await page.getByText('Not available on this day: Pay at the clinic.').waitFor();
  await payRadio('Online payment to the clinic').waitFor();
  expect((await payRadio('Pay at the clinic').count()) === 0, 'pay at the clinic offered on a busy day');
  await page.locator(`#date [data-date="${other}"]`).click();
  await payRadio('Pay at the clinic').waitFor();
  expect((await page.getByText(/Not available on this day/).count()) === 0, 'busy-day note on a normal day');
});

// ======================= staff panels on the website =======================
// Expected wallet numbers, worked out here independently of the website's code.
async function expectedEarnings(doctorId) {
  const q = await getDocs(query(collection(admin.db, 'bookings'), where('paymentStatus', '==', 'verified')));
  const paid = q.docs.map((d) => d.data()).filter((b) => !doctorId || b.doctorId === doctorId);
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const ym = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const fmt = (n) => 'Rs ' + n.toLocaleString('en-PK');
  return {
    total: fmt(paid.reduce((a, b) => a + b.fee, 0)),
    month: fmt(paid.filter((b) => b.date.startsWith(ym)).reduce((a, b) => a + b.fee, 0)),
    count: paid.length,
  };
}

console.log('\nAdmin panel (/secondhomeadmin)');
const actx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
actx.setDefaultTimeout(15000);
const ap = await actx.newPage();
ap.on('pageerror', (e) => pageErrors.push('admin panel: ' + e.message));
const A = (path = '') => ap.goto(SITE + '/secondhomeadmin' + path, { waitUntil: 'load' });
const getBooking = async (where_) => {
  const q = await getDocs(query(collection(admin.db, 'bookings'), where(...where_)));
  return { id: q.docs[0].id, ...q.docs[0].data() };
};
page = ap; // failure screenshots

await check('admin panel asks to sign in and refuses a wrong password', async () => {
  await A();
  await ap.getByRole('heading', { name: 'Sign in' }).waitFor();
  expect((await ap.getByLabel('Email').inputValue()) === 'admin@secondhome.com', 'admin email not pre-filled');
  await ap.getByLabel('Password').fill('nope-nope');
  await ap.getByRole('button', { name: 'Sign in' }).click();
  await ap.getByText('Email or password is not right.').waitFor();
});
await check('admin signs in → dashboard with live numbers and revenue', async () => {
  await ap.getByLabel('Password').fill(ADMIN_TEST_PASSWORD);
  await ap.getByRole('button', { name: 'Sign in' }).click();
  await ap.getByRole('heading', { name: 'Dashboard' }).waitFor();
  await ap.getByRole('region', { name: 'Revenue' }).getByText('All time', { exact: true }).waitFor();
  await ap.getByText('Rs 4,000').first().waitFor();
  await ap.getByText('By doctor', { exact: true }).waitFor();
  await sleep(1500);
  expect((await ap.getByText(/New booking:/).count()) === 0, 'old bookings were announced as new');
  const box = await ap.getByText('By doctor', { exact: true }).boundingBox();
  expect(box.x + 300 < 1366, 'By doctor card pushed off screen');
  expect((await ap.evaluate(() => document.documentElement.scrollWidth)) <= 1366, 'dashboard wider than the screen');
  await ap.screenshot({ path: 'screenshots/admin-dashboard.png' });
});
await check('bookings: filter and search find the guest booking', async () => {
  await A('/bookings');
  await ap.getByRole('button', { name: 'Latest 150' }).click();
  await ap.getByPlaceholder('Search child').fill('guest child');
  await until(async () => (await ap.getByText('1 booking', { exact: true }).count()) === 1, 'search did not narrow to 1');
});
let guest;
await check('admin opens the booking and confirms it', async () => {
  await ap.getByRole('button', { name: /Guest Child/ }).click();
  await ap.getByRole('heading', { name: 'Guest Child' }).waitFor();
  await ap.getByText('New patient').waitFor();
  await ap.getByRole('button', { name: /Confirm booking/ }).click();
  guest = await until(async () => {
    const b = await getBooking(['childName', '==', 'Guest Child']);
    return b.status === 'confirmed' && b;
  }, 'not confirmed in Firestore');
  await ap.getByRole('button', { name: /Session done/ }).waitFor();
});
await check('admin adds a staff note and marks the fee received', async () => {
  await ap.getByRole('button', { name: 'Add note' }).click();
  await ap.locator('[role=dialog] textarea').fill('Prefers morning slots');
  await ap.locator('[role=dialog]').getByRole('button', { name: 'Save' }).click();
  await ap.getByText('Prefers morning slots').waitFor();
  await ap.getByRole('button', { name: /Fee received at clinic/ }).click();
  await until(async () => (await getBooking(['childName', '==', 'Guest Child'])).paymentStatus === 'verified', 'not marked paid');
});
await check('services: admin changes a fee', async () => {
  await A('/services/counselling');
  await ap.getByLabel('Fee (Rs)').fill('3800');
  await ap.getByRole('button', { name: '💾 Save', exact: true }).click();
  await until(async () => (await getDoc(doc(admin.db, 'services/counselling'))).data().fee === 3800, 'fee not saved');
});
await check('services: admin creates a service, then deletes it', async () => {
  await A('/services/new');
  await ap.getByLabel('Short id').fill('play-therapy');
  await ap.getByLabel('Name (English)').fill('Play therapy');
  await ap.getByLabel('Fee (Rs)').fill('2000');
  await ap.getByRole('button', { name: '💾 Save', exact: true }).click();
  await until(async () => (await getDoc(doc(admin.db, 'services/play-therapy'))).exists(), 'not created');
  await ap.getByRole('button', { name: /Delete service/ }).click();
  await ap.locator('[role=dialog]').getByRole('button', { name: 'Delete' }).click();
  await until(async () => !(await getDoc(doc(admin.db, 'services/play-therapy'))).exists(), 'not deleted');
  const removed = (await getDoc(doc(admin.db, 'config/clinic'))).data().removed?.services || [];
  expect(removed.includes('play-therapy'), 'not remembered as removed');
});
await check('doctors: admin adds a doctor with a login', async () => {
  await A('/doctors/new');
  await ap.getByLabel('Full name').fill('Dr Sana Iqbal');
  await ap.getByLabel('Title', { exact: false }).first().fill('Occupational therapist');
  await ap.getByLabel('Email').fill('dr.sana@secondhome.com');
  await ap.getByLabel('Starting password').fill('sana12345');
  await ap.getByRole('button', { name: /Occupational therapy/ }).click();
  await ap.getByRole('button', { name: '💾 Save' }).first().click();
  await ap.getByText('Doctor added').waitFor();
  const q = await getDocs(query(collection(admin.db, 'doctors'), where('name', '==', 'Dr Sana Iqbal')));
  expect(q.size === 1 && q.docs[0].data().services.includes('occupational-therapy'), 'doctor not saved');
  // the admin stayed signed in (the new login was made on the side)
  await ap.getByText('Totals').waitFor();
});
await check('clinic settings: admin changes how far ahead parents can book', async () => {
  await A('/clinic');
  await ap.getByLabel('How many days ahead').fill('20');
  await ap.getByRole('button', { name: /Save clinic settings/ }).click();
  await until(async () => (await getDoc(doc(admin.db, 'config/clinic'))).data().bookingDaysAhead === 20, 'not saved');
});
await check('website content: admin adds an FAQ', async () => {
  await A('/content/faqs/new');
  await ap.getByLabel('Question (English)').fill('Do you offer home visits?');
  await ap.getByRole('button', { name: '💾 Save' }).click();
  await until(async () => (await getDocs(query(collection(admin.db, 'faqs'), where('q.en', '==', 'Do you offer home visits?')))).size === 1, 'FAQ not saved');
});
await check('concessions: admin views the document and approves', async () => {
  await A('/concessions');
  await ap.getByRole('link', { name: /Ali/ }).first().click();
  await ap.getByText('salary.pdf').waitFor();
  await ap.getByRole('button', { name: /Approve/ }).click();
  await ap.locator('[role=dialog] textarea').fill('50% off for 3 months');
  await ap.locator('[role=dialog]').getByRole('button', { name: 'Approve' }).click();
  await until(async () => (await getDocs(collection(admin.db, 'concessions'))).docs[0].data().status === 'approved', 'not approved');
});
await check('registered parents lists Sara with her bookings', async () => {
  await A('/parents');
  await ap.getByRole('link', { name: /Sara Malik/ }).click();
  await ap.getByText(bankRef).waitFor();
});
await check('revenue: dashboard and Revenue page show today / week / month / all time, split by doctor', async () => {
  const x = await expectedEarnings(null);
  await A();
  const strip = ap.getByRole('region', { name: 'Revenue' });
  for (const label of ['Today', 'This week', 'This month', 'All time']) await strip.getByText(label, { exact: true }).waitFor();
  await strip.getByText(x.total).first().waitFor();
  await A('/revenue');
  await ap.getByRole('button', { name: /All time/ }).click();
  await ap.getByText('All time – by doctor').waitFor();
  await ap.getByText(`All time – payments (${x.count})`).waitFor();
  await ap.getByRole('button', { name: /This month/ }).click();
  await ap.getByRole('button', { name: /This month/ }).getByText(x.month).waitFor();
  await ap.screenshot({ path: 'screenshots/admin-revenue.png' });
});
await check('clinic settings: three ways to pay, and busy days saved straight away', async () => {
  await A('/clinic');
  await ap.getByText('🩺 Online transfer to the doctor').waitFor();
  await ap.getByText(/^1 of \d+$/).waitFor(); // doctors with their own account
  const field = ap.getByLabel('Day without Pay at the clinic');
  await field.waitFor(); // open: the busy day set earlier is listed
  const box = field.locator('xpath=ancestor::details');
  const d = new Date();
  d.setDate(d.getDate() + 12);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  await field.fill(day);
  await box.getByRole('button', { name: 'Switch off on this day' }).click();
  const offDays = async () => (await getDoc(doc(admin.db, 'config/clinic'))).data().payOff?.clinic || [];
  await until(async () => (await offDays()).includes(day), 'busy day not saved');
  await ap.screenshot({ path: 'screenshots/admin-clinic-payments.png' });
  while ((await box.getByRole('button', { name: /^Remove / }).count()) > 0) {
    const n = (await offDays()).length;
    await box.getByRole('button', { name: /^Remove / }).first().click();
    await until(async () => (await offDays()).length < n, 'busy day not removed');
  }
  expect((await offDays()).length === 0, 'busy days left over');
});
await check('admin panel on a phone: menu opens', async () => {
  await ap.setViewportSize({ width: 390, height: 844 });
  await A();
  await ap.getByRole('button', { name: 'Menu' }).click();
  await ap.getByRole('link', { name: /Concession requests/ }).last().waitFor();
  await ap.screenshot({ path: 'screenshots/admin-phone-menu.png' });
  const wide = await ap.evaluate(() => [...document.querySelectorAll('body *')]
    .filter((e) => e.getBoundingClientRect().right > 391 && getComputedStyle(e).position !== 'fixed')
    .slice(0, 4).map((e) => `${e.tagName}.${String(e.className).slice(0, 60)} (${Math.round(e.getBoundingClientRect().right)}px)`));
  expect((await ap.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'sideways scrolling: ' + wide.join(' | '));
});

console.log('\nDoctor panel (/secondhomedoctor)');
const dctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
dctx.setDefaultTimeout(15000);
const dp = await dctx.newPage();
dp.on('pageerror', (e) => pageErrors.push('doctor panel: ' + e.message));
const D = (path = '') => dp.goto(SITE + '/secondhomedoctor' + path, { waitUntil: 'load' });
page = dp;
await check('doctor signs in and sees their own bookings', async () => {
  await D();
  await dp.getByLabel('Email').fill(DOCTOR_EMAIL);
  await dp.getByLabel('Password').fill('doctor123');
  await dp.getByRole('button', { name: 'Sign in' }).click();
  await dp.getByRole('heading', { name: 'Hello, Dr Ayesha Khan' }).waitFor();
  await dp.getByRole('tab', { name: /Upcoming/ }).click();
  await dp.getByText('Guest Child').waitFor();
});
await check('a new booking pops up for the doctor straight away', async () => {
  const id = doc(collection(other.db, 'bookings')).id;
  const b = writeBatch(other.db);
  b.set(doc(other.db, 'bookings', id), {
    reference: 'SH-ZAIN1', patientUid: null, service: 'counselling', doctorId: doctorUid, doctorName: 'Dr Ayesha Khan', mode: 'clinic',
    date: firstDate, time: '12:00', childName: 'Zain', childAge: '7', parentName: 'Hira', phone: '03221234567', confirmVia: 'whatsapp', notes: '',
    language: 'en', source: 'web', fee: 3800, paymentMethod: 'clinic', paymentStatus: 'unpaid', paymentProofPath: '', status: 'pending', createdAt: serverTimestamp(),
  });
  b.set(doc(other.db, 'slots', `${doctorUid}_${firstDate}`), { doctorId: doctorUid, date: firstDate, taken: arrayUnion('12:00'), lastBookingId: id }, { merge: true });
  await b.commit();
  await dp.getByText(/New booking: Zain/).waitFor();
  await dp.getByRole('tab', { name: /Requests/ }).click();
  await dp.getByRole('button', { name: /Zain/ }).click();
  await dp.getByRole('button', { name: /Confirm booking/ }).click();
  await until(async () => (await getBooking(['reference', '==', 'SH-ZAIN1'])).status === 'confirmed', 'not confirmed');
});
await check('doctor adds a leave day', async () => {
  await D('/profile');
  const d = new Date();
  d.setDate(d.getDate() + 9);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  await dp.getByLabel('Leave day').fill(day);
  await dp.getByRole('button', { name: 'Add leave day' }).click();
  await until(async () => ((await getDoc(doc(admin.db, 'doctors', doctorUid))).data().offDates || []).includes(day), 'leave day not saved');
});
await check('doctor wallet shows only their own payments', async () => {
  const mine = await expectedEarnings(doctorUid);
  const all = await expectedEarnings(null);
  await D('/wallet');
  await dp.getByRole('heading', { name: 'My wallet' }).waitFor();
  await dp.getByRole('button', { name: /All time/ }).click();
  await dp.getByRole('button', { name: /All time/ }).getByText(mine.total).waitFor();
  await dp.getByText(`All time – payments (${mine.count})`).waitFor();
  expect((await dp.getByText('by doctor').count()) === 0, 'doctor sees the split by doctor');
  expect(mine.total !== all.total || mine.count === all.count, 'test data should include other doctors');
  await dp.screenshot({ path: 'screenshots/doctor-wallet.png' });
});
await check('payment proof: admin and doctor see the picture, open it full size, and the doctor accepts it', async () => {
  // Put the bank booking back to "proof to check" (as “Undo paid” does).
  await updateBooking(admin, bankBooking, { paymentStatus: 'submitted' });
  const card = (p) => p.getByRole('region', { name: 'Check the payment proof' });
  const pictureShown = (p) => card(p).locator('img').evaluate((img) => img.complete && img.naturalWidth > 0);
  // Admin
  await A(`/bookings/${bankBooking.id}`);
  await card(ap).getByText('Rs 4,000').waitFor();
  await card(ap).getByRole('button', { name: /Payment received/ }).waitFor();
  await until(() => pictureShown(ap), 'admin cannot see the proof picture');
  // Doctor
  await D(`/bookings/${bankBooking.id}`);
  await card(dp).getByText(`Ref ${bankBooking.reference}`).waitFor();
  await until(() => pictureShown(dp), 'doctor cannot see the proof picture');
  await card(dp).getByRole('button', { name: '🔍 Full size' }).click();
  const viewer = dp.getByRole('dialog', { name: 'Payment proof, full size' });
  await viewer.waitFor();
  await dp.screenshot({ path: 'screenshots/proof-full-size.png' });
  await dp.keyboard.press('Escape');
  await viewer.waitFor({ state: 'detached' });
  await dp.screenshot({ path: 'screenshots/doctor-proof-check.png', fullPage: true });
  await card(dp).getByRole('button', { name: /Payment received/ }).click();
  await card(dp).waitFor({ state: 'detached' });
  await until(async () => (await getDoc(doc(admin.db, 'bookings', bankBooking.id))).data().paymentStatus === 'verified', 'proof not accepted');
  expect((await getDoc(doc(admin.db, 'bookings', bankBooking.id))).data().status === 'confirmed', 'status should stay confirmed');
  await dp.getByRole('heading', { name: 'Payment proof' }).waitFor(); // the picture stays on the booking afterwards
});
await check('doctor updates their own account for online transfers', async () => {
  await D('/profile');
  await dp.getByRole('heading', { name: 'Timings, leave and account' }).waitFor();
  await dp.getByLabel('Account number').fill('0300-1112223');
  await dp.getByRole('button', { name: /Save account/ }).click();
  await until(async () => (await getDoc(doc(admin.db, 'doctors', doctorUid))).data().payAccount?.accountNumber === '0300-1112223', 'account not saved');
});
await check('doctor checks the screenshot of a transfer to their own account and accepts it', async () => {
  await D(`/bookings/${toDoctorBooking.id}`);
  const card = dp.getByRole('region', { name: 'Check the payment proof' });
  await card.getByText('straight into Dr Ayesha Khan’s own account').waitFor();
  await until(() => card.locator('img').evaluate((img) => img.complete && img.naturalWidth > 0), 'doctor cannot see the picture');
  await card.getByRole('button', { name: /Payment received – confirm booking/ }).click();
  await until(async () => {
    const b = (await getDoc(doc(admin.db, 'bookings', toDoctorBooking.id))).data();
    return b.paymentStatus === 'verified' && b.status === 'confirmed';
  }, 'transfer not accepted');
  await D('/wallet');
  await dp.getByText('Straight to my account').waitFor();
});
await check('a doctor cannot use the admin panel', async () => {
  await dp.goto(SITE + '/secondhomeadmin', { waitUntil: 'load' });
  await dp.getByText('No access here').waitFor();
});
await check('the doctor added in the admin panel can sign in to the doctor panel', async () => {
  await dp.getByRole('button', { name: 'Sign out' }).click();
  await D();
  await dp.getByLabel('Email').fill('dr.sana@secondhome.com');
  await dp.getByLabel('Password').fill('sana12345');
  await dp.getByRole('button', { name: 'Sign in' }).click();
  await dp.getByRole('heading', { name: 'Hello, Dr Sana Iqbal' }).waitFor();
  await dp.screenshot({ path: 'screenshots/doctor-panel.png' });
});
page = ap;
await check('no JavaScript errors on any page', async () => {
  expect(pageErrors.length === 0, pageErrors.join(' | '));
});

async function assertRightmost(locator) {
  const me = await locator.boundingBox();
  const others = await page.locator('header a:visible, header button:visible').evaluateAll((els) =>
    els.map((e) => { const r = e.getBoundingClientRect(); return { right: r.right, w: r.width, text: e.innerText.slice(0, 20) }; }));
  const maxRight = Math.max(...others.filter((o) => o.w > 0).map((o) => o.right));
  expect(Math.abs(me.x + me.width - maxRight) < 1, `not the right-most item (${me.x + me.width} vs ${maxRight})`);
}

await browser.close();
stop();
console.log(failed ? `\n${failed} of ${n} checks FAILED.` : `\nAll ${n} end-to-end checks passed.`);
process.exit(failed ? 1 : 0);
