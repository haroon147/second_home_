/**
 * Services from the proposal (section 2). Each service has its own page:
 * a short description, who it is for, what a session looks like, and a Book now button.
 */
export const services = [
  {
    slug: 'speech-language-therapy',
    icon: '🗣️',
    color: 'teal',
    online: true,
    name: { en: 'Speech and Language Therapy', ur: 'اسپیچ اور لینگویج تھراپی' },
    short: {
      en: 'Helping children and adults find their words, their voice and their confidence.',
      ur: 'بچوں اور بڑوں کو الفاظ، آواز اور اعتماد ڈھونڈنے میں مدد۔',
    },
    intro: {
      en: 'Communication is how we connect with the people we love. Our speech and language therapy supports clear speech, fluent talking and understanding language, using play and everyday routines so progress carries over into home and school.',
      ur: 'بات چیت ہی وہ ذریعہ ہے جس سے ہم اپنے پیاروں سے جڑتے ہیں۔ ہماری اسپیچ اور لینگویج تھراپی واضح بولنے، روانی سے بات کرنے اور زبان سمجھنے میں مدد دیتی ہے۔ ہم کھیل اور روزمرہ معمولات کے ذریعے کام کرتے ہیں تاکہ بہتری گھر اور اسکول تک پہنچے۔',
    },
    offer: {
      en: [
        'Articulation (clear speech sounds)',
        'Stammering and fluency',
        'Speech and language delay',
        'Voice difficulties',
        'Communication difficulties linked to autism, hearing loss, cerebral palsy and cleft lip/palate',
      ],
      ur: [
        'آرٹیکولیشن (آوازوں کی درست ادائیگی)',
        'ہکلاہٹ اور روانی',
        'بول چال اور زبان میں تاخیر',
        'آواز کے مسائل',
        'آٹزم، سماعت کی کمی، سیریبرل پالسی اور کٹے ہونٹ/تالو سے جڑی بات چیت کی مشکلات',
      ],
    },
    who: { en: 'Children and adults', ur: 'بچے اور بالغ افراد' },
    session: {
      en: [
        'A warm welcome and a few minutes of play so your child feels settled.',
        'Focused games and activities built around the goals in their plan.',
        'A short chat with you about what went well and what comes next.',
        'Simple practice ideas to weave into your week at home.',
      ],
      ur: [
        'گرمجوشی سے استقبال اور چند منٹ کا کھیل تاکہ بچہ پُرسکون ہو جائے۔',
        'بچے کے پلان کے اہداف کے مطابق کھیل اور سرگرمیاں۔',
        'آپ کے ساتھ مختصر گفتگو کہ کیا اچھا ہوا اور آگے کیا کرنا ہے۔',
        'گھر پر ہفتے بھر کرنے کے لیے آسان مشقیں۔',
      ],
    },
    team: ['maria'],
  },
  {
    slug: 'developmental-psychological-assessment',
    icon: '🧩',
    color: 'lavender',
    online: true,
    name: { en: 'Developmental and Psychological Assessment', ur: 'نشوونما اور نفسیاتی جانچ' },
    short: {
      en: 'Clear answers, a written report and a plan you can act on.',
      ur: 'واضح جوابات، تحریری رپورٹ اور عملی لائحہ عمل۔',
    },
    intro: {
      en: 'When you have questions about how your child is developing, a careful assessment gives you clarity. We use formal and informal assessment and diagnose using DSM-5 criteria, then explain the results in plain language and agree a therapy plan with you.',
      ur: 'جب آپ کے ذہن میں بچے کی نشوونما کے بارے میں سوالات ہوں تو ایک محتاط جانچ وضاحت فراہم کرتی ہے۔ ہم باقاعدہ اور غیر رسمی جانچ کرتے ہیں اور DSM-5 کے معیار کے مطابق تشخیص کرتے ہیں، پھر نتائج آسان زبان میں سمجھا کر آپ کے ساتھ تھراپی پلان طے کرتے ہیں۔',
    },
    offer: {
      en: ['Formal and informal assessment', 'Diagnosis using DSM-5 criteria', 'A written report', 'A personalised therapy plan'],
      ur: ['باقاعدہ اور غیر رسمی جانچ', 'DSM-5 معیار کے مطابق تشخیص', 'تحریری رپورٹ', 'بچے کے لیے مخصوص تھراپی پلان'],
    },
    who: {
      en: 'Children with ASD, ADHD, learning disabilities, intellectual disability and developmental delay',
      ur: 'آٹزم (ASD)، اے ڈی ایچ ڈی، سیکھنے کی مشکلات، ذہنی معذوری اور نشوونما میں تاخیر کے شکار بچے',
    },
    session: {
      en: [
        'We listen first: your concerns, your child’s history and daily life.',
        'Your child takes part in play-based and structured activities.',
        'We bring together observations, test results and what you have told us.',
        'You receive a written report and a feedback meeting to plan next steps.',
      ],
      ur: [
        'پہلے ہم سنتے ہیں: آپ کی فکریں، بچے کی ہسٹری اور روزمرہ زندگی۔',
        'بچہ کھیل پر مبنی اور منظم سرگرمیوں میں حصہ لیتا ہے۔',
        'ہم مشاہدات، ٹیسٹ کے نتائج اور آپ کی بتائی باتوں کو یکجا کرتے ہیں۔',
        'آپ کو تحریری رپورٹ ملتی ہے اور اگلے اقدامات طے کرنے کے لیے فیڈ بیک ملاقات ہوتی ہے۔',
      ],
    },
    team: ['maria'],
  },
  {
    slug: 'aba-behaviour-therapy',
    icon: '🌱',
    color: 'green',
    online: false,
    name: { en: 'ABA and Behaviour Therapy', ur: 'اے بی اے اور رویّہ جاتی تھراپی' },
    short: {
      en: 'Building new skills and calmer days, one small step at a time.',
      ur: 'نئی مہارتیں اور پُرسکون دن — ایک ایک چھوٹے قدم کے ساتھ۔',
    },
    intro: {
      en: 'Behaviour is a form of communication. Our behaviour therapies help children learn useful skills, understand their feelings and handle difficult moments, while supporting the whole family.',
      ur: 'رویّہ بھی بات چیت کی ایک شکل ہے۔ ہماری رویّہ جاتی تھراپیز بچوں کو مفید مہارتیں سیکھنے، اپنے احساسات سمجھنے اور مشکل لمحات سنبھالنے میں مدد دیتی ہیں، اور پورے خاندان کا ساتھ دیتی ہیں۔',
    },
    offer: {
      en: ['Applied Behaviour Analysis (ABA)', 'Positive behaviour support', 'Cognitive behavioural therapy (CBT)', 'Family therapy'],
      ur: ['اپلائیڈ بیہیویئر اینالسس (ABA)', 'مثبت رویّے کی معاونت', 'کوگنیٹو بیہیویئرل تھراپی (CBT)', 'فیملی تھراپی'],
    },
    who: {
      en: 'Children with ASD, ADHD and behavioural difficulties',
      ur: 'آٹزم، اے ڈی ایچ ڈی اور رویّے کی مشکلات والے بچے',
    },
    session: {
      en: [
        'Short, clear activities broken into small, achievable steps.',
        'Lots of encouragement and rewards that matter to your child.',
        'Progress is noted each session so we can see what is working.',
        'Regular check-ins with you so strategies work at home too.',
      ],
      ur: [
        'مختصر اور واضح سرگرمیاں، چھوٹے اور قابلِ حصول مراحل میں۔',
        'بھرپور حوصلہ افزائی اور ایسے انعامات جو بچے کے لیے اہم ہوں۔',
        'ہر سیشن میں پیش رفت نوٹ کی جاتی ہے تاکہ معلوم ہو کیا کارآمد ہے۔',
        'آپ سے باقاعدہ رابطہ تاکہ یہ طریقے گھر پر بھی کام کریں۔',
      ],
    },
    team: ['maria', 'aba'],
  },
  {
    slug: 'counselling',
    icon: '💬',
    color: 'coral',
    online: true,
    name: { en: 'Counselling', ur: 'کاؤنسلنگ' },
    short: {
      en: 'A safe, private space to talk things through.',
      ur: 'بات کرنے کے لیے ایک محفوظ اور نجی جگہ۔',
    },
    intro: {
      en: 'Sometimes worries, big feelings or pressure at school get in the way of everyday life. Individual counselling offers a calm, confidential space to understand what is happening and find ways forward.',
      ur: 'کبھی پریشانیاں، شدید جذبات یا اسکول کا دباؤ روزمرہ زندگی میں رکاوٹ بن جاتے ہیں۔ انفرادی کاؤنسلنگ ایک پُرسکون اور رازدارانہ ماحول فراہم کرتی ہے جہاں مسئلہ سمجھ کر آگے بڑھنے کے راستے تلاش کیے جاتے ہیں۔',
    },
    offer: {
      en: ['Individual counselling for emotional concerns', 'Support with behavioural concerns', 'Help with academic stress and concerns'],
      ur: ['جذباتی مسائل کے لیے انفرادی کاؤنسلنگ', 'رویّے سے متعلق مسائل میں مدد', 'تعلیمی دباؤ اور مسائل میں رہنمائی'],
    },
    who: { en: 'Children, adolescents and adults', ur: 'بچے، نوجوان اور بالغ افراد' },
    session: {
      en: [
        'A private conversation at a pace that feels comfortable.',
        'Together we name what is hard and what helps.',
        'Practical tools for managing feelings and situations.',
        'A plan for what to try before the next session.',
      ],
      ur: [
        'آرام دہ رفتار سے نجی گفتگو۔',
        'مل کر سمجھتے ہیں کہ کیا مشکل ہے اور کیا مددگار ہے۔',
        'جذبات اور حالات سنبھالنے کے عملی طریقے۔',
        'اگلے سیشن سے پہلے آزمانے کے لیے لائحہ عمل۔',
      ],
    },
    team: ['maria'],
  },
  {
    slug: 'parent-caregiver-training',
    icon: '👪',
    color: 'yellow',
    online: true,
    name: { en: 'Parent and Caregiver Training', ur: 'والدین اور نگہداشت کرنے والوں کی تربیت' },
    short: {
      en: 'You are your child’s first and best teacher. We help you feel confident.',
      ur: 'آپ اپنے بچے کے پہلے اور بہترین استاد ہیں۔ ہم آپ کا اعتماد بڑھاتے ہیں۔',
    },
    intro: {
      en: 'Children learn most in the everyday moments they share with the people who love them. We show parents and caregivers simple, practical ways to support communication and development at home.',
      ur: 'بچے سب سے زیادہ ان روزمرہ لمحوں میں سیکھتے ہیں جو وہ اپنے پیاروں کے ساتھ گزارتے ہیں۔ ہم والدین اور نگہداشت کرنے والوں کو گھر پر بات چیت اور نشوونما میں مدد کے آسان اور عملی طریقے سکھاتے ہیں۔',
    },
    offer: {
      en: ['Home-based activities', 'Parent counselling', 'Guidance on communication development'],
      ur: ['گھر پر کی جانے والی سرگرمیاں', 'والدین کی کاؤنسلنگ', 'بات چیت کی نشوونما کے بارے میں رہنمائی'],
    },
    who: { en: 'Parents and caregivers', ur: 'والدین اور نگہداشت کرنے والے' },
    session: {
      en: [
        'We talk about your family’s routines and what feels hardest.',
        'We demonstrate strategies, then you try them with support.',
        'You take home activities that fit into real life.',
        'We follow up on how things went and adjust together.',
      ],
      ur: [
        'ہم آپ کے گھر کے معمولات اور سب سے مشکل پہلوؤں پر بات کرتے ہیں۔',
        'ہم طریقے کر کے دکھاتے ہیں، پھر آپ ہماری مدد سے آزماتے ہیں۔',
        'آپ ایسی سرگرمیاں ساتھ لے جاتے ہیں جو حقیقی زندگی میں آسانی سے ہو سکیں۔',
        'ہم پیش رفت دیکھ کر مل کر تبدیلیاں کرتے ہیں۔',
      ],
    },
    team: ['maria', 'aba'],
  },
  {
    slug: 'school-support',
    icon: '🏫',
    color: 'sky',
    online: true,
    name: { en: 'School Support', ur: 'اسکول سپورٹ' },
    short: {
      en: 'Workshops that help teachers support every learner.',
      ur: 'ورکشاپس جو اساتذہ کو ہر طالب علم کی مدد کے قابل بناتی ہیں۔',
    },
    intro: {
      en: 'Teachers see children every day and can make a huge difference. We offer workshops and training for teachers and educators on recognising and supporting speech, language and learning difficulties in the classroom.',
      ur: 'اساتذہ روزانہ بچوں کے ساتھ ہوتے ہیں اور بڑا فرق ڈال سکتے ہیں۔ ہم اساتذہ اور معلمین کے لیے ورکشاپس اور تربیت فراہم کرتے ہیں تاکہ وہ کلاس روم میں بول چال، زبان اور سیکھنے کی مشکلات پہچان کر ان میں مدد کر سکیں۔',
    },
    offer: {
      en: ['Workshops for teachers and educators', 'Training on speech and language difficulties', 'Training on learning difficulties'],
      ur: ['اساتذہ اور معلمین کے لیے ورکشاپس', 'بول چال اور زبان کی مشکلات پر تربیت', 'سیکھنے کی مشکلات پر تربیت'],
    },
    who: { en: 'Schools', ur: 'اسکول' },
    session: {
      en: [
        'We agree the topics that matter most to your school.',
        'An interactive workshop with real classroom examples.',
        'Practical strategies teachers can use the very next day.',
        'Resources to keep and share with colleagues.',
      ],
      ur: [
        'ہم آپ کے اسکول کے لیے اہم موضوعات طے کرتے ہیں۔',
        'کلاس روم کی حقیقی مثالوں کے ساتھ ایک انٹرایکٹو ورکشاپ۔',
        'عملی طریقے جو اساتذہ اگلے ہی دن استعمال کر سکیں۔',
        'رکھنے اور ساتھیوں سے شیئر کرنے کے لیے مواد۔',
      ],
    },
    team: ['maria'],
  },
  {
    slug: 'online-video-consultation',
    icon: '💻',
    color: 'teal',
    online: true,
    name: { en: 'Online Video Consultation', ur: 'آن لائن ویڈیو مشاورت' },
    short: {
      en: 'Expert care from home, wherever you are.',
      ur: 'گھر بیٹھے ماہرانہ نگہداشت، آپ جہاں بھی ہوں۔',
    },
    intro: {
      en: 'Distance should not stand between your family and good care. We offer assessment, therapy and follow-up by video for families who cannot travel to the clinic.',
      ur: 'فاصلہ آپ کے خاندان اور اچھی نگہداشت کے درمیان رکاوٹ نہیں بننا چاہیے۔ جو خاندان کلینک نہیں آ سکتے ان کے لیے ہم ویڈیو کے ذریعے جانچ، تھراپی اور فالو اپ فراہم کرتے ہیں۔',
    },
    offer: {
      en: ['Assessment by video', 'Therapy by video', 'Follow-up appointments by video'],
      ur: ['ویڈیو کے ذریعے جانچ', 'ویڈیو کے ذریعے تھراپی', 'ویڈیو کے ذریعے فالو اپ'],
    },
    who: { en: 'Families who cannot travel', ur: 'وہ خاندان جو سفر نہیں کر سکتے' },
    session: {
      en: [
        'You receive a video link before your appointment.',
        'Find a quiet corner with good light and a few favourite toys.',
        'The clinician guides you and your child through the session.',
        'You get notes and next steps afterwards.',
      ],
      ur: [
        'اپائنٹمنٹ سے پہلے آپ کو ویڈیو لنک بھیجا جاتا ہے۔',
        'اچھی روشنی والا ایک پُرسکون کونا اور بچے کے چند پسندیدہ کھلونے رکھیں۔',
        'ماہر سیشن کے دوران آپ اور بچے کی رہنمائی کرتا ہے۔',
        'بعد میں آپ کو نوٹس اور اگلے اقدامات بتائے جاتے ہیں۔',
      ],
    },
    team: ['maria', 'physician'],
  },
  {
    slug: 'occupational-therapy',
    icon: '✋',
    color: 'coral',
    online: false,
    name: { en: 'Occupational Therapy', ur: 'آکیوپیشنل تھراپی' },
    short: {
      en: 'Growing the skills for play, learning and everyday independence.',
      ur: 'کھیل، تعلیم اور روزمرہ خود مختاری کی مہارتوں کی نشوونما۔',
    },
    intro: {
      en: 'Occupational therapy helps children with the skills they need for daily life — from holding a pencil and getting dressed to coping with busy, noisy places. [Provided by our OT clinician — name to be added.]',
      ur: 'آکیوپیشنل تھراپی بچوں کو روزمرہ زندگی کی مہارتیں سکھاتی ہے — پنسل پکڑنے اور کپڑے پہننے سے لے کر شور اور ہجوم والی جگہوں میں خود کو سنبھالنے تک۔ [ہمارے او ٹی ماہر کی جانب سے — نام شامل کیا جائے گا۔]',
    },
    offer: {
      en: ['Sensory skills', 'Fine and gross motor skills', 'Daily-living skills'],
      ur: ['حسیاتی مہارتیں', 'باریک اور بڑی حرکی مہارتیں', 'روزمرہ زندگی کی مہارتیں'],
    },
    who: { en: 'Children', ur: 'بچے' },
    session: {
      en: [
        'Movement and sensory play that feels like fun.',
        'Hands-on practice of the skills your child is working on.',
        'Ideas to make home routines easier.',
        'Regular updates on progress.',
      ],
      ur: [
        'حرکت اور حسیاتی کھیل جو بچے کو مزے دار لگے۔',
        'بچے کی مطلوبہ مہارتوں کی عملی مشق۔',
        'گھر کے معمولات آسان بنانے کے طریقے۔',
        'پیش رفت کے بارے میں باقاعدہ آگاہی۔',
      ],
    },
    team: ['ot'],
  },
  {
    slug: 'day-care',
    icon: '🧸',
    color: 'yellow',
    online: false,
    name: { en: 'Day Care for Children', ur: 'بچوں کے لیے ڈے کیئر' },
    short: {
      en: 'A calm, caring and structured day in a place that understands your child.',
      ur: 'ایک پُرسکون، شفیق اور منظم دن — ایسی جگہ جو آپ کے بچے کو سمجھتی ہے۔',
    },
    intro: {
      en: 'Our day care gives children a safe, predictable routine with people who understand their needs, and gives parents peace of mind while they work or rest. [Hours, age range and details to be confirmed by Second Home.]',
      ur: 'ہماری ڈے کیئر بچوں کو ایسے لوگوں کے ساتھ ایک محفوظ اور منظم معمول فراہم کرتی ہے جو ان کی ضروریات سمجھتے ہیں، اور والدین کو کام یا آرام کے دوران اطمینان دیتی ہے۔ [اوقات، عمر کی حد اور تفصیلات کی تصدیق سیکنڈ ہوم کرے گا۔]',
    },
    offer: {
      en: ['A predictable daily routine', 'Play, learning and social activities', 'Support with everyday self-care skills', 'Staff who understand autism and developmental needs'],
      ur: ['روزانہ کا منظم معمول', 'کھیل، تعلیم اور سماجی سرگرمیاں', 'روزمرہ خود نگہداشت کی مہارتوں میں مدد', 'ایسا عملہ جو آٹزم اور نشوونما کی ضروریات سمجھتا ہے'],
    },
    who: { en: 'Children', ur: 'بچے' },
    session: {
      en: [
        'A gentle welcome and a visual plan of the day.',
        'Play, learning and group activities at a comfortable pace.',
        'Snack, rest and quiet time built into the routine.',
        'A short update for parents at pick-up.',
      ],
      ur: [
        'نرمی سے استقبال اور دن کا تصویری پلان۔',
        'آرام دہ رفتار سے کھیل، تعلیم اور گروپ سرگرمیاں۔',
        'معمول میں اسنیک، آرام اور خاموش وقت شامل۔',
        'واپسی پر والدین کو مختصر اپ ڈیٹ۔',
      ],
    },
    team: ['aba', 'ot'],
  },
  {
    slug: 'physician-consultation',
    icon: '🩺',
    color: 'lavender',
    online: true,
    name: { en: 'Physician Consultation', ur: 'ڈاکٹر سے مشاورت' },
    short: {
      en: 'Medical review as part of your child’s complete care.',
      ur: 'بچے کی مکمل نگہداشت کے حصے کے طور پر طبی معائنہ۔',
    },
    intro: {
      en: 'Some developmental concerns have medical sides that deserve attention. Our physician offers a medical review so that your child’s care is joined up. [By Associate Professor — name and speciality to be added.]',
      ur: 'نشوونما کے بعض مسائل کے طبی پہلو بھی ہوتے ہیں جن پر توجہ ضروری ہے۔ ہمارے ڈاکٹر طبی معائنہ کرتے ہیں تاکہ بچے کی نگہداشت ہر پہلو سے مربوط رہے۔ [ایسوسی ایٹ پروفیسر کی جانب سے — نام اور شعبہ شامل کیا جائے گا۔]',
    },
    offer: {
      en: ['Medical review', 'Guidance alongside therapy', 'Referral advice where needed'],
      ur: ['طبی معائنہ', 'تھراپی کے ساتھ طبی رہنمائی', 'ضرورت پڑنے پر ریفرل کے بارے میں مشورہ'],
    },
    who: { en: 'Children and families', ur: 'بچے اور خاندان' },
    session: {
      en: [
        'Bring any previous reports, prescriptions or test results.',
        'The physician reviews your child’s health and history with you.',
        'Any medical questions are answered clearly.',
        'Advice is shared with the therapy team, with your consent.',
      ],
      ur: [
        'پچھلی رپورٹس، نسخے یا ٹیسٹ کے نتائج ساتھ لائیں۔',
        'ڈاکٹر آپ کے ساتھ بچے کی صحت اور ہسٹری کا جائزہ لیتے ہیں۔',
        'طبی سوالات کے واضح جوابات دیے جاتے ہیں۔',
        'آپ کی اجازت سے مشورہ تھراپی ٹیم کے ساتھ شیئر کیا جاتا ہے۔',
      ],
    },
    team: ['physician'],
  },
];

export const getService = (slug) => services.find((s) => s.slug === slug);
