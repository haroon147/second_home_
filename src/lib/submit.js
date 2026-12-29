/**
 * FORM SUBMISSION — frontend only.
 *
 * This site has no backend yet, so these functions simulate a successful
 * submission. To make the forms send real data, replace the body of
 * `send()` with a call to your chosen service, for example:
 *   - a form service (Formspree, Getform, Basin) — no server needed
 *   - an email/WhatsApp Business API integration
 *   - your own API later on
 *
 * Booking: the confirmation screen also offers a pre-filled WhatsApp message
 * to the clinic, so requests can reach the team today without a backend.
 */

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function send(kind, payload) {
  // TODO: connect to a real endpoint, e.g.
  // const res = await fetch('https://formspree.io/f/XXXX', { method: 'POST', body: payload });
  // if (!res.ok) throw new Error('Submission failed');
  await delay(700);
  if (import.meta.env.DEV) console.info(`[demo] ${kind} submitted`, payload);
  return { ok: true };
}

export const makeRef = () => 'SH-' + Math.random().toString(36).slice(2, 7).toUpperCase();

export function submitBooking(data) {
  return send('booking', data);
}

/** Concession requests may include a file, so they are sent as FormData. */
export function submitConcession(data, file) {
  const fd = new FormData();
  Object.entries(data).forEach(([k, v]) => fd.append(k, v));
  if (file) fd.append('document', file);
  return send('concession', Object.fromEntries(fd.entries()));
}
