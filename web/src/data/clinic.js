/**
 * CLINIC DETAILS — edit this file once Second Home confirms its information.
 * Anything in [square brackets] is a placeholder from the proposal
 * ("Information needed from Second Home", section 9).
 */
export const clinic = {
  name: 'Second Home',

  // Phone shown on the site, and the number used for tel: links (from the logo)
  phoneDisplay: '0316 8019173',
  phoneHref: 'tel:+923168019173',

  // WhatsApp number in international format, digits only.
  // Assumed to be the same as the phone number — change if WhatsApp uses another number.
  whatsapp: '923168019173',

  email: '[Email address]',

  address: {
    en: 'House No. 1734, Street 15, Tulip Extension Block, Park View City, Lahore',
    ur: 'مکان نمبر 1734، گلی 15، ٹیولپ ایکسٹینشن بلاک، پارک ویو سٹی، لاہور',
  },

  // Used for the embedded Google Map and "Get directions" link
  mapQuery: 'Tulip Extension Block, Park View City, Lahore',

  hours: [
    { days: { en: 'Monday – Saturday', ur: 'پیر تا ہفتہ' }, time: { en: '[Timings to be confirmed]', ur: '[اوقات کی تصدیق باقی ہے]' } },
    { days: { en: 'Sunday', ur: 'اتوار' }, time: { en: '[To be confirmed]', ur: '[تصدیق باقی ہے]' } },
  ],

  // Appointment slots offered on the booking form (adjust to the clinic's booking rules)
  slots: ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'],

  // Concession: number of working days for a decision
  concessionDays: '[number]',

  social: {
    facebook: '#',
    instagram: '#',
    marham: '#',
    googleReview: '#',
  },
};

export const waLink = (text = '') =>
  `https://wa.me/${clinic.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export const mapsLink = () =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clinic.mapQuery)}`;
