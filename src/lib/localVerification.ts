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
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasExcessiveCharRepeat(text: string): boolean {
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
  return uniqueChars.size < 6;
}

export function buildLocalVerificationPrompt(quest: Quest, lang: Language): LocalPromptPayload {
  const categoryPrompts: Record<AttributeKey, { ar: LocalPromptPayload; en: LocalPromptPayload }> = {
    physical: {
      ar: {
        question: `صف بإيجاز التمارين أو النشاط البدني الذي أديته في مهمة «${quest.title}»، وكم استغرق منك فعليًا، وما أصعب جزء تجاوزته؟`,
        hint: 'اذكر تفاصيل فعلية (التمارين، المجموعات/التكرارات، أو أصعب لحظة تجاوزتها) لتوثيق الإنجاز وكسب بونص إضافي.',
        evaluationFocus: 'تفاصيل التمرين الفعلية والالتزام الجسدي',
      },
      en: {
        question: `Briefly describe the exercises or physical effort you completed for "${quest.title}", how long it took, and the toughest part you pushed through.`,
        hint: 'Include concrete specifics (exercises, sets/reps, or effort) to pass verification and unlock bonus XP.',
        evaluationFocus: 'Concrete physical execution details',
      },
    },
    academic: {
      ar: {
        question: `ما أهم فكرة أو معلومة محددة تعلمتها أو راجعتها أثناء إنجاز «${quest.title}»؟ اكتبها بأسلوبك الخاص.`,
        hint: 'اكتب مفهومًا محددًا أو خلاصة عملية مما درسته — الإجابات التفصيلية الصادقة تمنحك نقاط بونص إضافية.',
        evaluationFocus: 'ملخص فكرة محددة تم تعلمها',
      },
      en: {
        question: `What is one specific concept, insight, or takeaway you learned or reviewed while completing "${quest.title}"? Write it in your own words.`,
        hint: 'Summarize at least one concrete idea from your session — detailed reflections earn bonus XP.',
        evaluationFocus: 'Concrete concept or takeaway learned',
      },
    },
    skills: {
      ar: {
        question: `ما الخطوة العملية الملموسة التي أنجزتها أو طبّقتها في مهمة «${quest.title}»، وما النتيجة التي وصلت إليها؟`,
        hint: 'صف الجزء الذي نفّذته فعليًا أو المشكلة التي حللتها بوضوح لتوثيق إنجازك.',
        evaluationFocus: 'خطوة تطبيقية ملموسة ونتيجتها',
      },
      en: {
        question: `What concrete step did you build, practice, or solve for "${quest.title}", and what outcome did you reach?`,
        hint: 'Describe the exact step executed or problem solved to pass verification and earn mastery bonus.',
        evaluationFocus: 'Concrete practical output or step solved',
      },
    },
    discipline: {
      ar: {
        question: `كيف التزمت بمهمة «${quest.title}» اليوم، وما العائق أو التشتت الذي تغلبت عليه لإتمامها؟`,
        hint: 'اكتب وصفًا صادقًا لكيفية التنفيذ والعائق الذي تجاوزته لإثبات الانضباط.',
        evaluationFocus: 'دليل واضح على الالتزام وتجاوز العوائق',
      },
      en: {
        question: `How did you follow through on "${quest.title}" today, and what friction or distraction did you overcome?`,
        hint: 'Share an honest, specific note on how you followed through to log your completion.',
        evaluationFocus: 'Clear evidence of follow-through and discipline',
      },
    },
    perception: {
      ar: {
        question: `ما القرار الاستراتيجي أو الملاحظة الدقيقة التي خرجت بها من مهمة «${quest.title}»، وكيف ستُحسّن خطتك القادمة؟`,
        hint: 'اذكر ملاحظة محددة أو قرار تخطيطي عملي توصلت إليه لرفع الإدراك والبصيرة.',
        evaluationFocus: 'بصيرة تحليلية أو قرار تخطيطي واضح',
      },
      en: {
        question: `What key strategic insight or observation came out of "${quest.title}", and how will it sharpen your next move?`,
        hint: 'Share one concrete planning decision or pattern you noticed to verify your perception gain.',
        evaluationFocus: 'Clear strategic insight or planning refinement',
      },
    },
  };

  return (categoryPrompts[quest.category] ?? categoryPrompts.discipline)[lang];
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
      verdictTitle: lang === 'ar' ? 'رفض التحقق المحلي' : 'Verification Rejected',
      feedback:
        lang === 'ar'
          ? 'الإجابة قصيرة جدًا أو عشوائية أو خالية من التفاصيل الفعلية. اكتب جملة واضحة من 4 كلمات حقيقية على الأقل تصف فيها ما أنجزته بالضبط.'
          : 'Your answer is too short, repetitive, or lacks concrete details. Write at least 4 distinct real words explaining what you actually did.',
    };
  }

  // Dynamic local reflection scoring so static/offline mode feels deeply rewarding
  const hasSpecificNumbers = /\d/.test(trimmed);
  let score = 74;
  if (uniqueWords >= 8) score += 6;
  if (uniqueWords >= 14) score += 6;
  if (trimmed.length >= 90) score += 5;
  if (hasSpecificNumbers) score += 5;
  score = Math.min(96, score);

  const bonusPercent = score >= 96 ? 25 : score >= 90 ? 20 : score >= 80 ? 10 : 0;

  return {
    passed: true,
    score,
    bonusPercent,
    verdictTitle:
      score >= 90
        ? lang === 'ar'
          ? 'توثيق متقن — تم الاعتماد'
          : 'Exemplary Log — Verified'
        : lang === 'ar'
          ? 'تم التحقق واعتماد الإنجاز'
          : 'Completion Verified',
    feedback:
      lang === 'ar'
        ? `تم توثيق إنجازك محليًا (${actualMinutes} دقيقة) بتفاصيل واضحة، واعتماد نقاط الخبرة والذهب على جهازك مباشرةً.`
        : `Your completion log (${actualMinutes} min) passed verification locally and awarded your XP and Gold directly on-device.`,
  };
}
