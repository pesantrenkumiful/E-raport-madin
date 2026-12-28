const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

const ID_UNITS = [
  '',
  'satu',
  'dua',
  'tiga',
  'empat',
  'lima',
  'enam',
  'tujuh',
  'delapan',
  'sembilan',
  'sepuluh',
  'sebelas',
];

function terbilangIdRaw(n: number): string {
  if (n < 12) return ID_UNITS[n];
  if (n < 20) return `${ID_UNITS[n - 10]} belas`;
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const rem = n % 10;
    return `${ID_UNITS[tens]} puluh${rem ? ` ${ID_UNITS[rem]}` : ''}`;
  }
  if (n < 200) {
    const rem = n - 100;
    return `seratus${rem ? ` ${terbilangIdRaw(rem)}` : ''}`;
  }
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rem = n % 100;
    return `${ID_UNITS[hundreds]} ratus${rem ? ` ${terbilangIdRaw(rem)}` : ''}`;
  }
  if (n < 2000) {
    const rem = n - 1000;
    return `seribu${rem ? ` ${terbilangIdRaw(rem)}` : ''}`;
  }
  if (n < 1000000) {
    const thousands = Math.floor(n / 1000);
    const rem = n % 1000;
    return `${terbilangIdRaw(thousands)} ribu${rem ? ` ${terbilangIdRaw(rem)}` : ''}`;
  }
  return String(n);
}

export function terbilangId(value: number): string {
  const n = Math.max(0, Math.round(value));
  if (n === 0) return 'Nol';
  const raw = terbilangIdRaw(n).replace(/\s+/g, ' ').trim();
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

const AR_ONES = [
  'صفر',
  'واحد',
  'اثنان',
  'ثلاثة',
  'أربعة',
  'خمسة',
  'ستة',
  'سبعة',
  'ثمانية',
  'تسعة',
  'عشرة',
  'أحد عشر',
  'اثنا عشر',
  'ثلاثة عشر',
  'أربعة عشر',
  'خمسة عشر',
  'ستة عشر',
  'سبعة عشر',
  'ثمانية عشر',
  'تسعة عشر',
];

const AR_TENS = [
  '',
  '',
  'عشرون',
  'ثلاثون',
  'أربعون',
  'خمسون',
  'ستون',
  'سبعون',
  'ثمانون',
  'تسعون',
];

export function terbilangAr(value: number): string {
  const n = Math.max(0, Math.round(value));
  if (n < 20) return AR_ONES[n];
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const rem = n % 10;
    return rem === 0 ? AR_TENS[tens] : `${AR_ONES[rem]} و${AR_TENS[tens]}`;
  }
  if (n === 100) return 'مائة';
  return toArabicDigits(n);
}

const AR_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export function formatArabicDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = AR_MONTHS[date.getMonth()] || '';
  const year = date.getFullYear();
  return `${toArabicDigits(day)} ${month} ${toArabicDigits(year)}`;
}

export function formatFormalDateId(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleDateString('id-ID', { month: 'long' });
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export interface ArabicSubjectMeta {
  arabicName: string;
  kitab: string;
}

const SUBJECT_ARABIC_RULES: { match: (s: string) => boolean; meta: ArabicSubjectMeta }[] = [
  {
    match: (s) => s.includes('mawarit') || s.includes('faraid') || s.includes('faroid'),
    meta: { arabicName: 'فقه المواريث', kitab: 'متن الغاية والتقريب' },
  },
  {
    match: (s) => s.includes('ushul fiq') || s.includes('usul fiq'),
    meta: { arabicName: 'أصول الفقه', kitab: 'الورقات' },
  },
  {
    match: (s) => s.includes('munadhoroh') || s.includes('munazhoroh'),
    meta: { arabicName: 'مناظرة الفقه', kitab: 'فتح القريب' },
  },
  {
    match: (s) => s.includes('fiqh praktek') || s.includes('fiqih praktek'),
    meta: { arabicName: 'الفقه العملي', kitab: 'سفينة النجاة' },
  },
  {
    match: (s) => s.includes('fiqh') || s.includes('fiqih') || s.includes('fikih'),
    meta: { arabicName: 'الفقه', kitab: 'فتح المعين' },
  },
  {
    match: (s) => s.includes('tarikh') || s.includes('sejarah'),
    meta: { arabicName: 'التاريخ الإسلامي', kitab: 'تاريخ التشريع الإسلامي' },
  },
  {
    match: (s) => s.includes('tafsir'),
    meta: { arabicName: 'تفسير القرآن', kitab: 'تفسير الجلالين' },
  },
  {
    match: (s) => s.includes('hadist') || s.includes('hadits') || s.includes('hadis'),
    meta: { arabicName: 'الحديث', kitab: 'بلوغ المرام' },
  },
  {
    match: (s) => s.includes('nahwu'),
    meta: { arabicName: 'النحو', kitab: 'ألفية ابن عقيل' },
  },
  {
    match: (s) => s.includes('shorrof') || s.includes('shorof') || s.includes('sarf'),
    meta: { arabicName: 'الصرف', kitab: 'التصريف العزي' },
  },
  {
    match: (s) => s.includes('tajwid'),
    meta: { arabicName: 'التجويد', kitab: 'تحفة الأطفال' },
  },
  {
    match: (s) => s.includes('bta'),
    meta: { arabicName: 'قراءة وكتابة القرآن', kitab: 'يسرنا القرآن' },
  },
  {
    match: (s) => s.includes('qur') || s.includes("al-qur'an"),
    meta: { arabicName: 'القرآن الكريم', kitab: 'المصحف الشريف' },
  },
  {
    match: (s) => s.includes('tauhid') || s.includes('aqidah') || s.includes('akhlak'),
    meta: { arabicName: 'التوحيد والأخلاق', kitab: 'عقيدة العوام' },
  },
  {
    match: (s) => s.includes('balagh'),
    meta: { arabicName: 'البلاغة', kitab: 'جوهر المكنون' },
  },
];

export function getArabicSubjectMeta(subjectName: string): ArabicSubjectMeta {
  const lower = (subjectName || '').trim().toLowerCase();
  const found = SUBJECT_ARABIC_RULES.find((r) => r.match(lower));
  return found ? found.meta : { arabicName: '-', kitab: '-' };
}

export function avgAkhlakGrade(grades: string[]): { letter: 'A' | 'B' | 'C'; label: string } {
  const scoreMap: Record<string, number> = { A: 3, B: 2, C: 1 };
  const valid = grades.map((g) => scoreMap[g] ?? 2);
  const avg = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : 2;
  if (avg >= 2.5) return { letter: 'A', label: 'Sangat Baik' };
  if (avg >= 1.5) return { letter: 'B', label: 'Baik' };
  return { letter: 'C', label: 'Cukup' };
}
