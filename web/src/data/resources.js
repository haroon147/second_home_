/**
 * Parent resources: short articles and FAQs (proposal feature 6).
 * Content should be reviewed by Second Home's clinicians before launch.
 */
export const articles = [
  {
    slug: 'early-signs-of-speech-delay',
    icon: '🗣️',
    color: 'teal',
    readTime: 4,
    title: { en: 'Early Signs of Speech Delay', ur: 'بول چال میں تاخیر کی ابتدائی علامات' },
    excerpt: {
      en: 'Every child grows at their own pace, but some signs are worth a closer look. Here is what to watch for.',
      ur: 'ہر بچہ اپنی رفتار سے بڑھتا ہے، لیکن کچھ علامات پر توجہ دینا ضروری ہے۔ جانیے کن باتوں کا خیال رکھیں۔',
    },
    sections: [
      {
        p: {
          en: 'Children learn to talk at different speeds, and many “late talkers” catch up on their own. Still, getting advice early is never a waste — if there is a difficulty, early support makes a real difference, and if there is not, you gain peace of mind.',
          ur: 'بچے مختلف رفتار سے بولنا سیکھتے ہیں اور بہت سے دیر سے بولنے والے بچے خود ہی آگے نکل آتے ہیں۔ پھر بھی جلد مشورہ لینا کبھی بیکار نہیں — اگر کوئی مشکل ہو تو ابتدائی مدد بڑا فرق ڈالتی ہے، اور اگر نہ ہو تو آپ کو اطمینان مل جاتا ہے۔',
        },
      },
      {
        h: { en: 'Signs worth talking to a professional about', ur: 'وہ علامات جن پر ماہر سے بات کرنی چاہیے' },
        list: {
          en: [
            'Little or no babbling by around 12 months',
            'Not responding to their name or not pointing by around 12 months',
            'No single words by around 16 months',
            'Not joining two words together (“more milk”) by around 2 years',
            'Most of their speech is hard for family to understand by around 3 years',
            'Losing words or skills they used to have — at any age',
          ],
          ur: [
            'تقریباً 12 ماہ کی عمر تک بہت کم یا بالکل غوں غاں نہ کرنا',
            'تقریباً 12 ماہ تک اپنا نام سن کر ردِعمل نہ دینا یا انگلی سے اشارہ نہ کرنا',
            'تقریباً 16 ماہ تک ایک بھی لفظ نہ بولنا',
            'تقریباً 2 سال تک دو لفظ جوڑ کر نہ بولنا (جیسے "اور دودھ")',
            'تقریباً 3 سال تک بچے کی زیادہ تر بات گھر والوں کی سمجھ میں نہ آنا',
            'کسی بھی عمر میں پہلے سے سیکھے ہوئے الفاظ یا مہارتیں بھول جانا',
          ],
        },
      },
      {
        h: { en: 'What you can do today', ur: 'آپ آج کیا کر سکتے ہیں' },
        list: {
          en: [
            'Talk about what you are doing during meals, bath time and walks.',
            'Get down to your child’s eye level and follow their interests.',
            'Wait a little longer after you speak — give them a chance to reply.',
            'Read picture books together and name what you see.',
            'Keep screen time short and talk together instead.',
          ],
          ur: [
            'کھانے، نہانے اور چہل قدمی کے دوران جو کر رہے ہیں اس کے بارے میں باتیں کریں۔',
            'بچے کی آنکھوں کی سطح پر آ کر اس کی دلچسپی کی چیزوں پر توجہ دیں۔',
            'بات کرنے کے بعد تھوڑا انتظار کریں تاکہ بچے کو جواب دینے کا موقع ملے۔',
            'تصویری کتابیں ساتھ پڑھیں اور نظر آنے والی چیزوں کے نام لیں۔',
            'اسکرین کا وقت کم رکھیں اور اس کی بجائے آپس میں باتیں کریں۔',
          ],
        },
      },
      {
        p: {
          en: 'If any of these signs sound familiar, you are welcome to book a speech and language assessment. Trust your instincts — you know your child best.',
          ur: 'اگر ان میں سے کوئی علامت جانی پہچانی لگے تو آپ اسپیچ اور لینگویج کی جانچ کے لیے اپائنٹمنٹ بک کر سکتے ہیں۔ اپنے احساس پر بھروسہ کریں — آپ اپنے بچے کو سب سے بہتر جانتے ہیں۔',
        },
      },
    ],
    service: 'speech-language-therapy',
  },
  {
    slug: 'what-is-aba',
    icon: '🌱',
    color: 'green',
    readTime: 4,
    title: { en: 'What Is ABA Therapy?', ur: 'اے بی اے تھراپی کیا ہے؟' },
    excerpt: {
      en: 'A plain-language guide to Applied Behaviour Analysis — what it is, who it helps and what to expect.',
      ur: 'اپلائیڈ بیہیویئر اینالسس کی آسان وضاحت — یہ کیا ہے، کس کی مدد کرتی ہے اور کیا توقع رکھیں۔',
    },
    sections: [
      {
        p: {
          en: 'ABA stands for Applied Behaviour Analysis. It is a structured way of understanding why behaviours happen and of teaching helpful new skills — like communicating needs, playing with others, or following daily routines.',
          ur: 'ABA کا مطلب ہے اپلائیڈ بیہیویئر اینالسس۔ یہ سمجھنے کا ایک منظم طریقہ ہے کہ کوئی رویّہ کیوں ہوتا ہے، اور اس کے ذریعے نئی مفید مہارتیں سکھائی جاتی ہیں — جیسے اپنی ضرورت بتانا، دوسروں کے ساتھ کھیلنا یا روزمرہ معمولات پر عمل کرنا۔',
        },
      },
      {
        h: { en: 'How it works', ur: 'یہ کیسے کام کرتی ہے' },
        list: {
          en: [
            'Big goals are broken into small, achievable steps.',
            'Children are encouraged and rewarded for each step forward.',
            'Progress is measured, so the plan can change when needed.',
            'Parents learn the same strategies so skills carry over to home.',
          ],
          ur: [
            'بڑے اہداف کو چھوٹے، قابلِ حصول مراحل میں تقسیم کیا جاتا ہے۔',
            'ہر قدم آگے بڑھنے پر بچے کی حوصلہ افزائی کی جاتی ہے اور انعام دیا جاتا ہے۔',
            'پیش رفت کی پیمائش کی جاتی ہے تاکہ ضرورت پڑنے پر پلان بدلا جا سکے۔',
            'والدین بھی یہی طریقے سیکھتے ہیں تاکہ مہارتیں گھر پر بھی برقرار رہیں۔',
          ],
        },
      },
      {
        h: { en: 'Who can it help?', ur: 'یہ کن کی مدد کر سکتی ہے؟' },
        p: {
          en: 'ABA is most often used with children with autism (ASD), and can also support children with ADHD and other behavioural difficulties. Good ABA is kind, play-based and centred on your child’s wellbeing and interests.',
          ur: 'ABA زیادہ تر آٹزم (ASD) والے بچوں کے لیے استعمال ہوتی ہے، اور یہ اے ڈی ایچ ڈی اور رویّے کی دیگر مشکلات والے بچوں کی بھی مدد کر سکتی ہے۔ اچھی ABA مہربان، کھیل پر مبنی اور بچے کی بہتری اور دلچسپیوں پر مرکوز ہوتی ہے۔',
        },
      },
      {
        p: {
          en: 'At Second Home, ABA sits alongside positive behaviour support, CBT and family therapy, so we can choose the approach that suits your child and family.',
          ur: 'سیکنڈ ہوم میں ABA کے ساتھ مثبت رویّے کی معاونت، CBT اور فیملی تھراپی بھی دستیاب ہیں، تاکہ ہم آپ کے بچے اور خاندان کے لیے موزوں ترین طریقہ چن سکیں۔',
        },
      },
    ],
    service: 'aba-behaviour-therapy',
  },
  {
    slug: 'preparing-for-your-first-visit',
    icon: '🎒',
    color: 'yellow',
    readTime: 3,
    title: { en: 'How to Prepare for Your First Visit', ur: 'پہلی ملاقات کی تیاری کیسے کریں' },
    excerpt: {
      en: 'A few small things that help your child — and you — feel at ease on the first day.',
      ur: 'چند چھوٹی باتیں جو پہلے دن آپ کے بچے اور آپ کو پُرسکون رکھنے میں مدد دیتی ہیں۔',
    },
    sections: [
      {
        p: {
          en: 'A first appointment is mostly about getting to know each other. There is no test to pass and nothing your child needs to “get right”.',
          ur: 'پہلی ملاقات زیادہ تر ایک دوسرے کو جاننے کے لیے ہوتی ہے۔ نہ کوئی امتحان پاس کرنا ہے اور نہ ہی بچے کو کچھ "درست" کر کے دکھانا ہے۔',
        },
      },
      {
        h: { en: 'What to bring', ur: 'کیا ساتھ لائیں' },
        list: {
          en: [
            'Any previous reports, school notes or test results',
            'A short list of your main concerns and questions',
            'A favourite toy, snack and drink for your child',
            'Glasses or hearing aids, if your child uses them',
          ],
          ur: [
            'پچھلی رپورٹس، اسکول کے نوٹس یا ٹیسٹ کے نتائج',
            'اپنی اہم فکروں اور سوالات کی مختصر فہرست',
            'بچے کا پسندیدہ کھلونا، اسنیک اور مشروب',
            'اگر بچہ عینک یا سماعت کا آلہ استعمال کرتا ہو تو وہ بھی',
          ],
        },
      },
      {
        h: { en: 'Talking to your child about it', ur: 'بچے سے اس بارے میں بات کرنا' },
        p: {
          en: 'Keep it simple and positive: “We are going to meet someone who plays games and helps children talk and learn.” Avoid words like “doctor” or “test” if your child finds those worrying.',
          ur: 'بات آسان اور مثبت رکھیں: "ہم کسی ایسے سے ملنے جا رہے ہیں جو کھیل کھیلتے ہیں اور بچوں کو بولنے اور سیکھنے میں مدد دیتے ہیں۔" اگر بچہ "ڈاکٹر" یا "ٹیسٹ" جیسے الفاظ سے گھبراتا ہو تو ان سے پرہیز کریں۔',
        },
      },
      {
        h: { en: 'On the day', ur: 'ملاقات کے دن' },
        list: {
          en: [
            'Arrive a few minutes early so nobody feels rushed.',
            'Choose a time when your child is usually rested and fed.',
            'It is completely fine if your child is shy, upset or very active — we have seen it all!',
          ],
          ur: [
            'چند منٹ پہلے پہنچیں تاکہ کسی کو جلدی نہ ہو۔',
            'ایسا وقت چنیں جب بچہ عموماً آرام کر چکا ہو اور کھانا کھا چکا ہو۔',
            'اگر بچہ شرمیلا، پریشان یا بہت زیادہ متحرک ہو تو یہ بالکل ٹھیک ہے — ہم ان سب کے عادی ہیں!',
          ],
        },
      },
    ],
    service: 'developmental-psychological-assessment',
  },
];

export const faqs = [
  {
    q: { en: 'Do I need a referral to book?', ur: 'کیا بکنگ کے لیے ریفرل ضروری ہے؟' },
    a: {
      en: 'No. You can book directly online, by phone or on WhatsApp. If you already have reports from a doctor or school, please bring them along.',
      ur: 'نہیں۔ آپ براہِ راست آن لائن، فون یا واٹس ایپ کے ذریعے بک کر سکتے ہیں۔ اگر آپ کے پاس ڈاکٹر یا اسکول کی رپورٹس ہوں تو ساتھ لائیں۔',
    },
  },
  {
    q: { en: 'How will I know my appointment is confirmed?', ur: 'مجھے کیسے پتا چلے گا کہ اپائنٹمنٹ کنفرم ہو گئی ہے؟' },
    a: {
      en: 'After you book, we send a confirmation on WhatsApp or SMS — whichever you choose on the booking form.',
      ur: 'بکنگ کے بعد ہم واٹس ایپ یا ایس ایم ایس پر تصدیق بھیجتے ہیں — جو آپ بکنگ فارم میں منتخب کریں۔',
    },
  },
  {
    q: { en: 'Do online sessions really work for young children?', ur: 'کیا آن لائن سیشن چھوٹے بچوں کے لیے واقعی مؤثر ہیں؟' },
    a: {
      en: 'For many families, yes. Online sessions often involve parents more closely, which helps skills carry over into daily life. We will tell you honestly if we think an in-clinic visit would suit your child better.',
      ur: 'بہت سے خاندانوں کے لیے ہاں۔ آن لائن سیشنز میں والدین زیادہ شامل ہوتے ہیں جس سے مہارتیں روزمرہ زندگی میں منتقل ہوتی ہیں۔ اگر ہمیں لگے کہ کلینک آنا آپ کے بچے کے لیے بہتر ہے تو ہم ایمانداری سے بتائیں گے۔',
    },
  },
  {
    q: { en: 'What if we cannot afford the fees?', ur: 'اگر ہم فیس ادا نہ کر سکیں تو؟' },
    a: {
      en: 'Please do not let fees stop you from asking for help. You can fill in our confidential concession request form and we will let you know the decision by phone or WhatsApp.',
      ur: 'براہِ کرم فیس کی وجہ سے مدد لینے سے نہ رکیں۔ آپ ہمارا رازدارانہ رعایتی درخواست فارم پُر کر سکتے ہیں اور ہم فیصلہ فون یا واٹس ایپ پر بتا دیں گے۔',
    },
  },
  {
    q: { en: 'Is my family’s information kept private?', ur: 'کیا ہمارے خاندان کی معلومات راز میں رکھی جاتی ہیں؟' },
    a: {
      en: 'Yes. Everything you share is kept confidential and is only seen by the people directly involved in your child’s care or your request.',
      ur: 'جی ہاں۔ آپ کی فراہم کردہ تمام معلومات رازدارانہ رکھی جاتی ہیں اور صرف وہی افراد دیکھتے ہیں جو براہِ راست آپ کے بچے کی نگہداشت یا آپ کی درخواست سے متعلق ہوں۔',
    },
  },
  {
    q: { en: 'Which languages do you work in?', ur: 'آپ کن زبانوں میں کام کرتے ہیں؟' },
    a: {
      en: 'We work in English and Urdu, and can support bilingual children and families.',
      ur: 'ہم انگریزی اور اردو میں کام کرتے ہیں اور دو زبانیں بولنے والے بچوں اور خاندانوں کی مدد کر سکتے ہیں۔',
    },
  },
];

export const getArticle = (slug) => articles.find((a) => a.slug === slug);
