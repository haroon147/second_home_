/**
 * FEES — placeholders until Second Home confirms its fee list (proposal section 9).
 * Replace each [fee] / [price] with e.g. 'PKR 3,500'.
 */
export const sessionFees = [
  { slug: 'speech-language-therapy', fee: '[fee]', unit: { en: 'per session', ur: 'فی سیشن' } },
  { slug: 'developmental-psychological-assessment', fee: '[fee]', unit: { en: 'incl. written report', ur: 'تحریری رپورٹ سمیت' } },
  { slug: 'aba-behaviour-therapy', fee: '[fee]', unit: { en: 'per session', ur: 'فی سیشن' } },
  { slug: 'counselling', fee: '[fee]', unit: { en: 'per session', ur: 'فی سیشن' } },
  { slug: 'parent-caregiver-training', fee: '[fee]', unit: { en: 'per session', ur: 'فی سیشن' } },
  { slug: 'school-support', fee: '[fee]', unit: { en: 'per workshop', ur: 'فی ورکشاپ' } },
  { slug: 'online-video-consultation', fee: '[fee]', unit: { en: 'per session', ur: 'فی سیشن' } },
  { slug: 'occupational-therapy', fee: '[fee]', unit: { en: 'per session', ur: 'فی سیشن' } },
  { slug: 'day-care', fee: '[fee]', unit: { en: 'per day / month', ur: 'یومیہ / ماہانہ' } },
  { slug: 'physician-consultation', fee: '[fee]', unit: { en: 'per consultation', ur: 'فی مشاورت' } },
];

export const packages = [
  {
    id: 'monthly',
    icon: '🗓️',
    name: { en: 'Monthly Therapy Package', ur: 'ماہانہ تھراپی پیکج' },
    price: '[price]',
    features: {
      en: ['[Number] sessions per month', 'Progress review with parents', 'Home activity plan'],
      ur: ['ماہانہ [تعداد] سیشن', 'والدین کے ساتھ پیش رفت کا جائزہ', 'گھر کے لیے سرگرمیوں کا پلان'],
    },
  },
  {
    id: 'assessment',
    icon: '🧩',
    featured: true,
    name: { en: 'Assessment + Plan Package', ur: 'جانچ + پلان پیکج' },
    price: '[price]',
    features: {
      en: ['Full developmental assessment', 'Written report', 'Feedback meeting and therapy plan'],
      ur: ['نشوونما کی مکمل جانچ', 'تحریری رپورٹ', 'فیڈ بیک ملاقات اور تھراپی پلان'],
    },
  },
  {
    id: 'intensive',
    icon: '🌱',
    name: { en: 'Intensive ABA Package', ur: 'انٹینسیو اے بی اے پیکج' },
    price: '[price]',
    features: {
      en: ['[Number] sessions per week', 'Parent training included', 'Monthly progress report'],
      ur: ['ہفتہ وار [تعداد] سیشن', 'والدین کی تربیت شامل', 'ماہانہ پیش رفت رپورٹ'],
    },
  },
];
