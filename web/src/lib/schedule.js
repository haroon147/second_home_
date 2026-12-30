/**
 * Doctor timings → bookable times. Same logic as mobile/lib/data/models.dart (slotsFor).
 * schedule: { mon: { start: '09:00', end: '17:00' }, ... }  (missing day = not working)
 */
export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const minutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const hhmm = (mins) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

/** JS getDay(): 0 = Sunday. */
export const weekdayKey = (date) => WEEKDAYS[(date.getDay() + 6) % 7];

export function slotsFor(doctor, date) {
  if (!doctor) return [];
  const key = ymd(date);
  if ((doctor.offDates || []).includes(key)) return [];
  const span = doctor.schedule?.[weekdayKey(date)];
  const step = Number(doctor.slotMinutes) || 60;
  if (!span?.start || !span?.end) return [];
  const out = [];
  for (let t = minutes(span.start); t + step <= minutes(span.end); t += step) out.push(hhmm(t));
  return out;
}

/** Times not yet taken, and (for today) at least `leadMinutes` from now. */
export function freeSlots(doctor, date, taken = [], now = new Date(), leadMinutes = 120) {
  const isToday = ymd(date) === ymd(now);
  const earliest = now.getHours() * 60 + now.getMinutes() + leadMinutes;
  return slotsFor(doctor, date).filter((t) => !taken.includes(t) && (!isToday || minutes(t) >= earliest));
}

/** The next `days` dates (from today) on which at least one of `doctors` works. */
export function openDays(doctors, days = 30, now = new Date()) {
  const out = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (doctors.some((doc) => slotsFor(doc, d).length > 0)) out.push(d);
  }
  return out;
}

/** "0300 123-4567" / "+92 300..." → "03001234567" (the form staff search by). */
export function cleanPhone(v) {
  const s = String(v).replace(/[\s-]/g, '');
  if (/^\+?923\d{9}$/.test(s)) return '0' + s.replace(/^\+?92/, '');
  return s;
}
