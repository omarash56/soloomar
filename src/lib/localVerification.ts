import type { AttributeKey, Language, Quest } from '../types/system';

export interface LocalPromptPayload {
  question: string;
  hint: string;
  evaluationFocus: string;
}

export interface LocalVerificationResult {
  passed: boolean;
  score: number;
  bonusPercent: number;
  verdictTitle: string;
  feedback: string;
}

const GENERIC_FILLER_PHRASES = new Set([
  'تم',
  'خلصت',
  'خلصتها',
  'انجزت',
  'انجزتها',
  'أنجزت',
  'أنجزتها',
  'عملت',
  'عملتها',
  'سويت',
  'سويتها',
  'نعم',
  'ايوه',
  'أيوه',
  'ايه',
  'اوك',
  'اوكي',
  'تمام',
  'جيد',
  'ممتاز',
  'خلاص',
  'تم الانجاز',
  'تم الإنجاز',
  'تمت المهمة',
  'تمت المهمه',
  'خلصت المهمة',
  'خلصت المهمه',
  'انجزت المهمة',
  'أنجزت المهمة',
  'عملت المهمة',
  'عملت التمرين',
  'done',
  'finished',
  'completed',
  'ok',
  'okay',
  'yes',
  'did it',
  'i did it',
  'i finished it',
  'task done',
  'mission done',
  'completed it',
]);

const KEYBOARD_MASH_PATTERNS = [
  'qwerty',
  'asdfg',
  'zxcvb',
  'qazwsx',
  '12345',
  'ضصثقف',
  'شسيبل',
  'ئءؤرلا',
  'ثقفغع',
  'سيبلا',
];

function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic diacritics
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasExcessiveCharRepeat(text: string): boolean {
  // Reject 4+ identical consecutive characters like "ههههه" or "aaaaa" or "1111"
  return /(.)\1{3,}/u.test(text);
}

function hasKeyboardMash(normalized: string): boolean {
  const compact = normalized.replace(/\s+/g, '');
  return KEYBOARD_MASH_PATTERNS.some((pattern) => compact.includes(pattern));
}

function countMeaningfulWords(normalized: string): { totalWords: number; uniqueWords: number } {
  const words = normalized
    .split(' ')
    .filter((w) => w.length >= 2 && /[\p{L}]/u.test(w));
  const unique = new Set(words);
  return { totalWords: words.length, uniqueWords: unique.size };
}

function isLowDiversityText(normalized: string): boolean {
  const lettersOnly = normalized.replace(/[^\p{L}]/gu, '');
  if (lettersOnly.length < 12) return true;
  const uniqueChars = new Set(Array.from(lettersOnly));
  // Real Arabic/English sentences have diverse characters; random mash like "اباباباباباب" does not
  return uniqueChars.size < 6;
}

export function buildLocalVerificationPrompt(quest: Quest, lang: Language): LocalPromptPayload {
  const categoryPrompts: Record<AttributeKey, { ar: LocalPromptPayload; en: LocalPromptPayload }> = {
    physical: {
      ar: {
        question: `صف بإيجاز التمارين أو النشاط البدني الذي أديته في مهمة «${quest.title}»، وكم استغرق منك فعليًا، وما أصعب جزء تجاوزته؟`,
        hint: 'التحقق المحلي يتطلب تفاصيل فعلية (مثل أسماء التمارين أو عدد المجموعات أو الشعور الجسدي)، ويرفض العبارات القصيرة أو العشوائية.',
        evaluationFocus: 'تفاصيل التمرين الفعلية والالتزام الجسدي',
      },
      en: {
        question: `Briefly describe the exercises or physical effort you completed for "${quest.title}", how long it took, and the toughest part you pushed through.`,
        hint: 'Local verification requires concrete execution details (exercises, sets/reps, or effort) and rejects vague or random text.',
        evaluationFocus: 'Concrete physical execution details',
      },
    },
    academic: {
      ar: {
        question: `ما أهم فكرة أو معلومة محددة تعلمتها أو راجعتها أثناء إنجاز «${quest.title}»؟ اكتبها بأسلوبك الخاص.`,
        hint: 'اذكر مفهومًا واحدًا على الأقل أو خلاصة عملية مما درسته، وليس مجرد كلمة «تم» أو «درست».',
        evaluationFocus: 'ملخص فكرة محددة تم تعلمها',
      },
      en: {
        question: `What is one specific concept, insight, or takeaway you learned or reviewed while completing "${quest.title}"? Write it in your own words.`,
        hint: 'State at least one concrete idea or summary from your study session—vague or random entries will be rejected.',
        evaluationFocus: 'Concrete concept or takeaway learned',
      },
    },
    skills: {
      ar: {
        question: `ما الخطوة العملية الملموسة التي أنجزتها أو طبّقتها في مهمة «${quest.title}»، وما النتيجة التي وصلت إليها؟`,
        hint: 'صف الجزء الذي نفّذته فعليًا أو المشكلة التي حللتها بجملة واضحة ومحددة.',
        evaluationFocus: 'خطوة تطبيقية ملموسة ونتيجتها',
      },
      en: {
        question: `What concrete step did you build, practice, or solve for "${quest.title}", and what outcome did you reach?`,
        hint: 'Describe the specific part you executed or problem you solved—short filler or random characters will not pass.',
        evaluationFocus: 'Concrete practical output or step solved',
      },
    },
    discipline: {
      ar: {
        question: `كيف التزمت بمهمة «${quest.title}» اليوم، وما العائق أو التشتت الذي تغلبت عليه لإتمامها؟`,
        hint: 'اكتب وصفًا صادقًا لكيفية التنفيذ والظرف الذي التزمت فيه لإثبات الإنجاز.',
        evaluationFocus: 'دليل واضح على الالتزام وتجاوز العوائق',
      },
      en: {
        question: `How did you follow through on "${quest.title}" today, and what friction or distraction did you overcome?`,
        hint: 'Write an honest, concrete note on how you completed it—generic or random text will be rejected.',
        evaluationFocus: 'Clear evidence of follow-through and discipline',
      },
    },
  };

  return categoryPrompts[quest.category][lang];
}

export function evaluateLocalVerificationAnswer(params: {
  answer: string;
  confirmedExecution: boolean;
  actualMinutes: number;
  lang: Language;
}): LocalVerificationResult {
  const { answer, confirmedExecution, actualMinutes, lang } = params;
  const trimmed = answer.trim();
  const normalized = normalizeArabic(trimmed);
  const { totalWords, uniqueWords } = countMeaningfulWords(normalized);

  if (!confirmedExecution) {
    return {
      passed: false,
      score: 20,
      bonusPercent: 0,
      verdictTitle: lang === 'ar' ? 'تأكيد الإنجاز مطلوب' : 'Completion Confirmation Required',
      feedback:
        lang === 'ar'
          ? 'يرجى تأكيد أنك أتممت المهمة فعليًا قبل اعتماد النقاط. النظام لا يمنح XP دون إقرار صريح وتفاصيل حقيقية.'
          : 'Please confirm that you genuinely completed the mission before claiming XP.',
    };
  }

  if (!Number.isFinite(actualMinutes) || actualMinutes < 1) {
    return {
      passed: false,
      score: 25,
      bonusPercent: 0,
      verdictTitle: lang === 'ar' ? 'المدة الفعلية غير صالحة' : 'Invalid Duration',
      feedback:
        lang === 'ar'
          ? 'أدخل المدة التقريبية الفعلية التي استغرقتها في التنفيذ (دقيقة واحدة على الأقل).'
          : 'Enter the approximate actual minutes spent completing this mission (at least 1 minute).',
    };
  }

  if (
    trimmed.length < 20 ||
    GENERIC_FILLER_PHRASES.has(normalized) ||
    hasExcessiveCharRepeat(trimmed) ||
    hasKeyboardMash(normalized) ||
    isLowDiversityText(normalized) ||
    totalWords < 4 ||
    uniqueWords < 4
  ) {
    return {
      passed: false,
      score: 30,
      bonusPercent: 0,
      verdictTitle: lang === 'ar' ? 'رفض التحقق المحلي' : 'Local Verification Rejected',
      feedback:
        lang === 'ar'
          ? 'الإجابة قصيرة جدًا أو عشوائية أو خالية من التفاصيل الفعلية. اكتب جملة واضحة من 4 كلمات حقيقية على الأقل تصف فيها ما أنجزته بالضبط.'
          : 'Your answer is too short, repetitive, or lacks concrete details. Write at least 4 distinct real words explaining what you actually did.',
    };
  }

  return {
    passed: true,
    score: 75,
    bonusPercent: 0,
    verdictTitle: lang === 'ar' ? 'تم التوثيق المحلي بنجاح' : 'Local Verification Passed',
    feedback:
      lang === 'ar'
        ? `تم قبول توثيق إنجازك محليًا (${actualMinutes} دقيقة) ومنحك نقاط XP الأساسية للمهمة. عند توفر مفتاح Gemini API يعود التقييم الذكي مع البونص الإضافي تلقائيًا.`
        : `Your completion log (${actualMinutes} min) passed local verification and awarded the base mission XP. AI grading and bonus XP will resume automatically once a valid Gemini API key is configured.`,
  };
}
