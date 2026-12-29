/**
 * Team from the proposal (section 3). Replace [placeholders] and add a `photo`
 * (e.g. photo: '/team/maria.jpg' placed in /public/team) when available.
 */
export const team = [
  {
    id: 'maria',
    name: { en: 'Maria Ishtiaq', ur: 'ماریہ اشتیاق' },
    initials: 'MI',
    color: 'teal',
    photo: null,
    role: {
      en: 'Speech-Language Pathologist and Senior Clinical Psychologist',
      ur: 'اسپیچ لینگویج پیتھالوجسٹ اور سینئر کلینیکل سائیکالوجسٹ',
    },
    qualifications: {
      en: ['MS Speech and Language Pathology', 'MS Clinical Psychology', 'PACP Licence No. 197'],
      ur: ['ایم ایس اسپیچ اینڈ لینگویج پیتھالوجی', 'ایم ایس کلینیکل سائیکالوجی', 'پی اے سی پی لائسنس نمبر 197'],
    },
    experience: { en: '[Experience to be added]', ur: '[تجربے کی تفصیل شامل کی جائے گی]' },
    services: [
      'speech-language-therapy',
      'developmental-psychological-assessment',
      'aba-behaviour-therapy',
      'counselling',
      'parent-caregiver-training',
      'school-support',
      'online-video-consultation',
    ],
  },
  {
    id: 'physician',
    name: { en: '[Name]', ur: '[نام]' },
    initials: 'Dr',
    color: 'lavender',
    photo: null,
    role: { en: 'Associate Professor and Physician', ur: 'ایسوسی ایٹ پروفیسر اور فزیشن' },
    qualifications: { en: ['[Qualifications to be added]'], ur: ['[اہلیت شامل کی جائے گی]'] },
    experience: { en: '[Speciality and experience to be added]', ur: '[شعبہ اور تجربہ شامل کیا جائے گا]' },
    services: ['physician-consultation', 'online-video-consultation'],
  },
  {
    id: 'aba',
    name: { en: '[Name]', ur: '[نام]' },
    initials: 'ABA',
    color: 'green',
    photo: null,
    role: { en: 'ABA Therapist', ur: 'اے بی اے تھراپسٹ' },
    qualifications: { en: ['[Qualifications to be added]'], ur: ['[اہلیت شامل کی جائے گی]'] },
    experience: { en: '[Experience to be added]', ur: '[تجربہ شامل کیا جائے گا]' },
    services: ['aba-behaviour-therapy', 'parent-caregiver-training', 'day-care'],
  },
  {
    id: 'ot',
    name: { en: '[Name]', ur: '[نام]' },
    initials: 'OT',
    color: 'coral',
    photo: null,
    role: { en: 'Occupational Therapist', ur: 'آکیوپیشنل تھراپسٹ' },
    qualifications: { en: ['[Qualifications to be added]'], ur: ['[اہلیت شامل کی جائے گی]'] },
    experience: { en: '[Experience to be added]', ur: '[تجربہ شامل کیا جائے گا]' },
    services: ['occupational-therapy', 'day-care'],
  },
];

export const getMember = (id) => team.find((m) => m.id === id);
