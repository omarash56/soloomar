import type {
  AttributeKey,
  DailyProtocolHabit,
  InventoryCounts,
  InventoryItemId,
  JobClassKey,
  Language,
  RandomBoxOutcome,
  ShadowGrade,
  SkillId,
  SystemState,
  TitleBuff,
  TitleDefinition,
} from '../types/system';

// ============================================================================
// #1 DAILY PROTOCOL HABITS + PENALTY ZONE
// ============================================================================
export function createDefaultProtocolHabits(): DailyProtocolHabit[] {
  return [
    {
      id: 'proto-pushups',
      titleAr: 'تمرين الضغط (بروتوكول القوة)',
      titleEn: 'Push-ups (Strength Protocol)',
      baseTarget: 20,
      unitAr: 'عدة',
      unitEn: 'reps',
      category: 'physical',
      autoScale: true,
    },
    {
      id: 'proto-reading',
      titleAr: 'قراءة أو تعلم مركّز يومي',
      titleEn: 'Focused Daily Reading / Study',
      baseTarget: 15,
      unitAr: 'صفحة / دقيقة',
      unitEn: 'pages / min',
      category: 'academic',
      autoScale: true,
    },
    {
      id: 'proto-skill',
      titleAr: 'تطبيق عملي لمهارة أساسية',
      titleEn: 'Core Skill Deliberate Drill',
      baseTarget: 20,
      unitAr: 'دقيقة',
      unitEn: 'min',
      category: 'skills',
      autoScale: true,
    },
    {
      id: 'proto-plan',
      titleAr: 'مراجعة الخطة والترطيب والالتزام',
      titleEn: 'Daily Plan Audit & Hydration',
      baseTarget: 1,
      unitAr: 'مراجعة كاملة',
      unitEn: 'full audit',
      category: 'perception',
      autoScale: false,
    },
  ];
}

export function getScaledProtocolTarget(habit: DailyProtocolHabit, playerLevel: number): number {
  if (!habit.autoScale) return habit.baseTarget;
  // Smooth progressive overload: +10% every 5 levels, capped at 3x baseTarget
  const steps = Math.floor(Math.max(0, playerLevel - 1) / 5);
  const multiplier = Math.min(3, 1 + steps * 0.15);
  return Math.max(1, Math.round(habit.baseTarget * multiplier));
}

export const PENALTY_REDEMPTION_POOL: Array<{ ar: string; en: string }> = [
  {
    ar: 'النجاة من منطقة العقاب: أدِّ 25 عدة ضغط أو سكوات الآن أو أتمّ 15 دقيقة تركيز بلا انقطاع.',
    en: 'Survive the Penalty Zone: Complete 25 push-ups/squats right now OR finish 15 min unbroken focus.',
  },
  {
    ar: 'كفّارة الانضباط: أنجز مهمة واحدة مؤجلة فورًا أو اكتب خطة الغد كاملة ورتّب مكتبك.',
    en: 'Discipline Redemption: Finish 1 overdue task immediately or audit tomorrow’s plan & clear your desk.',
  },
  {
    ar: 'تحدي البقاء (4 ساعات صحراوية): ابتعد عن المشتتات لـ 20 دقيقة متواصلة وأنهِ خطوة عملية واحدة.',
    en: 'Desert Survival Trial: Stay completely distraction-free for 20 minutes and ship one concrete step.',
  },
];

// ============================================================================
// #4 INVENTORY ITEMS, SYSTEM SHOP CATALOG & RANDOM BOX LOOT TABLE
// ============================================================================
export interface SystemShopItemDef {
  id: InventoryItemId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  costGold: number;
  accentColor: string;
  usable: boolean;
}

export const SYSTEM_SHOP_ITEMS: SystemShopItemDef[] = [
  {
    id: 'random_box',
    nameAr: 'صندوق حظ عشوائي',
    nameEn: 'Random Box',
    descAr: 'يحتوي على مكافأة عشوائية: ذهب، نقاط XP، جرعة طاقة، أو حجر رون نادر.',
    descEn: 'Contains mystery System loot: Gold, XP burst, boost potion, or a rare Rune Stone.',
    costGold: 90,
    accentColor: '#38D4FF',
    usable: true,
  },
  {
    id: 'blessed_box',
    nameAr: 'صندوق مبارك نادر',
    nameEn: 'Blessed Random Box',
    descAr: 'صندوق نخبة بمكافآت مضاعفة وفرصة عالية للحصول على حجر رون أو درع استعادة الحالة.',
    descEn: 'High-tier blessed box with amplified loot and a strong chance for Rune Stones or Recovery Shields.',
    costGold: 220,
    accentColor: '#FBBF24',
    usable: true,
  },
  {
    id: 'xp_potion',
    nameAr: 'جرعة تضاعف الخبرة (×1.5)',
    nameEn: 'XP Surge Potion (1.5x)',
    descAr: 'تمنحك +50% نقاط XP إضافية من جميع المهام وجلسات التركيز لمدة ساعتين.',
    descEn: 'Grants +50% bonus XP from all quests and focus sessions for 2 hours.',
    costGold: 110,
    accentColor: '#4ADE80',
    usable: true,
  },
  {
    id: 'gold_elixir',
    nameAr: 'إكسير الذهب (×1.5)',
    nameEn: 'Golden Elixir (1.5x)',
    descAr: 'يرفع عائد الذهب بنسبة +50% من جميع إنجازاتك لمدة ساعتين.',
    descEn: 'Boosts all Gold earned from verified work and focus sessions by +50% for 2 hours.',
    costGold: 100,
    accentColor: '#F59E0B',
    usable: true,
  },
  {
    id: 'status_recovery',
    nameAr: 'بطاقة استعادة الحالة (يوم راحة آمن)',
    nameEn: 'Status Recovery Pass',
    descAr: 'تحمي سلسلتك اليوم كـ «يوم راحة آمن» عند المرض أو السفر، أو تفك منطقة العقاب فورًا.',
    descEn: 'Marks today as a protected Safe Rest Day (for illness/travel) or lifts an active Penalty Zone.',
    costGold: 140,
    accentColor: '#A78BFA',
    usable: true,
  },
  {
    id: 'rune_stone',
    nameAr: 'حجر رون مهارات',
    nameEn: 'Skill Rune Stone',
    descAr: 'حطّمه في قسم المهارات لفتح مهارة نشطة جديدة أو ترقية مستوى مهارة قائمة.',
    descEn: 'Shatter inside the Skills chamber to unlock a new Active Skill or level up an existing one.',
    costGold: 260,
    accentColor: '#60A5FA',
    usable: true,
  },
];

export function createInitialInventory(): InventoryCounts {
  return {
    random_box: 1, // Welcome starter box so user can immediately experience opening one
    blessed_box: 0,
    xp_potion: 1,
    gold_elixir: 0,
    status_recovery: 1,
    rune_stone: 1, // Starter Rune Stone so user can try shattering right away
  };
}

export function rollRandomBox(boxType: 'random_box' | 'blessed_box'): RandomBoxOutcome {
  const r = Math.random();
  if (boxType === 'blessed_box') {
    if (r < 0.35) {
      return {
        boxType,
        goldAwarded: 120,
        xpAwarded: 80,
        itemAwarded: 'rune_stone',
        summaryAr: 'حصلت على حجر رون مهارات + 120 ذهب + 80 XP!',
        summaryEn: 'Obtained 1 Skill Rune Stone + 120 Gold + 80 XP!',
      };
    }
    if (r < 0.65) {
      return {
        boxType,
        goldAwarded: 180,
        xpAwarded: 120,
        itemAwarded: 'xp_potion',
        summaryAr: 'حصلت على جرعة خبرة (×1.5) + 180 ذهب + 120 XP!',
        summaryEn: 'Obtained 1 XP Surge Potion (1.5x) + 180 Gold + 120 XP!',
      };
    }
    return {
      boxType,
      goldAwarded: 150,
      xpAwarded: 100,
      itemAwarded: 'status_recovery',
      summaryAr: 'حصلت على بطاقة استعادة الحالة + 150 ذهب + 100 XP!',
      summaryEn: 'Obtained 1 Status Recovery Pass + 150 Gold + 100 XP!',
    };
  }

  // Standard Random Box
  if (r < 0.25) {
    return {
      boxType,
      goldAwarded: 45,
      xpAwarded: 40,
      itemAwarded: 'xp_potion',
      summaryAr: 'حصلت على جرعة خبرة (×1.5) + 45 ذهب + 40 XP!',
      summaryEn: 'Obtained 1 XP Surge Potion + 45 Gold + 40 XP!',
    };
  }
  if (r < 0.5) {
    return {
      boxType,
      goldAwarded: 65,
      xpAwarded: 35,
      itemAwarded: 'gold_elixir',
      summaryAr: 'حصلت على إكسير ذهب (×1.5) + 65 ذهب + 35 XP!',
      summaryEn: 'Obtained 1 Golden Elixir + 65 Gold + 35 XP!',
    };
  }
  if (r < 0.72) {
    return {
      boxType,
      goldAwarded: 50,
      xpAwarded: 45,
      itemAwarded: 'status_recovery',
      summaryAr: 'حصلت على بطاقة استعادة الحالة + 50 ذهب + 45 XP!',
      summaryEn: 'Obtained 1 Status Recovery Pass + 50 Gold + 45 XP!',
    };
  }
  if (r < 0.88) {
    return {
      boxType,
      goldAwarded: 110,
      xpAwarded: 70,
      summaryAr: 'كنز ذهبي مفاجئ: +110 ذهب و +70 XP!',
      summaryEn: 'Treasure Jackpot: +110 Gold and +70 XP!',
    };
  }
  return {
    boxType,
    goldAwarded: 60,
    xpAwarded: 55,
    itemAwarded: 'rune_stone',
    summaryAr: 'سقوط نادر! حصلت على حجر رون مهارات + 60 ذهب + 55 XP!',
    summaryEn: 'Rare Drop! Obtained 1 Skill Rune Stone + 60 Gold + 55 XP!',
  };
}

// ============================================================================
// #5 JOB CLASSES (JOB CHANGE QUEST)
// ============================================================================
export interface JobClassDef {
  id: JobClassKey;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  subtitleEn: string;
  buffSummaryAr: string;
  buffSummaryEn: string;
  accentColor: string;
  allXpBonusPercent: number;
  categoryBonus?: { category: AttributeKey; xpPercent: number };
  secondaryCategoryBonus?: { category: AttributeKey; xpPercent: number };
  focusGoldBonusPercent?: number;
}

export const JOB_CLASSES: Record<JobClassKey, JobClassDef> = {
  none: {
    id: 'none',
    nameAr: 'بلا تخصص',
    nameEn: 'None',
    subtitleAr: 'افتح مهمة تغيير الوظيفة عند المستوى 5 (أو خُض الاختبار مباشرةً).',
    subtitleEn: 'Unlock the Job Change Quest at Level 5 (or enter the trial directly).',
    buffSummaryAr: 'لا يوجد تأثير تخصص بعد',
    buffSummaryEn: 'No class bonus active yet',
    accentColor: '#94A3B8',
    allXpBonusPercent: 0,
  },
  shadow_monarch: {
    id: 'shadow_monarch',
    nameAr: 'عاهل الظلال',
    nameEn: 'Shadow Monarch',
    subtitleAr: 'المسار المخفي المتوازن — قيادة شاملة وقوة استخراج الظلال.',
    subtitleEn: 'Hidden sovereign path — balanced mastery and amplified Shadow Army power.',
    buffSummaryAr: '+12% XP في جميع الفئات · تعزيز قوة جيش الظلال',
    buffSummaryEn: '+12% All XP · Amplified Shadow Army power',
    accentColor: '#A78BFA',
    allXpBonusPercent: 12,
  },
  arcane_scholar: {
    id: 'arcane_scholar',
    nameAr: 'حكيم المعرفة',
    nameEn: 'Arcane Scholar',
    subtitleAr: 'تخصص التعلم العميق، الدراسة، وبناء العقل التحليلي.',
    subtitleEn: 'Deep study, research, and high-focus intellectual dominance.',
    buffSummaryAr: '+20% XP علمي · +15% ذهب من جلسات التركيز',
    buffSummaryEn: '+20% Academic XP · +15% Focus Gold',
    accentColor: '#38D4FF',
    allXpBonusPercent: 4,
    categoryBonus: { category: 'academic', xpPercent: 20 },
    focusGoldBonusPercent: 15,
  },
  iron_vanguard: {
    id: 'iron_vanguard',
    nameAr: 'فارس الحديد',
    nameEn: 'Iron Vanguard',
    subtitleAr: 'تخصص البنية الجسدية، الصلابة، والانضباط اليومي غير القابل للكسر.',
    subtitleEn: 'Physical resilience, endurance, and unbreakable daily consistency.',
    buffSummaryAr: '+20% XP جسدي · +12% XP انضباط',
    buffSummaryEn: '+20% Physical XP · +12% Discipline XP',
    accentColor: '#4ADE80',
    allXpBonusPercent: 4,
    categoryBonus: { category: 'physical', xpPercent: 20 },
    secondaryCategoryBonus: { category: 'discipline', xpPercent: 12 },
  },
  master_architect: {
    id: 'master_architect',
    nameAr: 'مهندس المهارات',
    nameEn: 'Master Architect',
    subtitleAr: 'تخصص الإتقان المهني، البصيرة الاستراتيجية، وبناء المشاريع.',
    subtitleEn: 'Craft execution, strategic perception, and high-leverage skill growth.',
    buffSummaryAr: '+20% XP مهارات · +15% XP إدراك وتخطيط',
    buffSummaryEn: '+20% Skills XP · +15% Perception XP',
    accentColor: '#FBBF24',
    allXpBonusPercent: 4,
    categoryBonus: { category: 'skills', xpPercent: 20 },
    secondaryCategoryBonus: { category: 'perception', xpPercent: 15 },
  },
};

export const JOB_CHANGE_MIN_LEVEL = 5;

// ============================================================================
// #6 HIDDEN QUESTS (SECRET MILESTONES)
// ============================================================================
export interface HiddenQuestDef {
  id: string;
  nameAr: string;
  nameEn: string;
  hintAr: string;
  hintEn: string;
  descAr: string;
  descEn: string;
  xpReward: number;
  goldReward: number;
  grantsBlessedBox?: boolean;
  check: (state: SystemState) => boolean;
}

export const HIDDEN_QUESTS: HiddenQuestDef[] = [
  {
    id: 'hq-courage-weak',
    nameAr: 'شجاعة الضعيف',
    nameEn: 'Courage of the Weak',
    hintAr: 'تجسّدت في الزنزانة المزدوجة: واجه تحديًا يفوق مستواك.',
    hintEn: 'Echo of the Double Dungeon: conquer a daunting mission.',
    descAr: 'أنهيت مهمة صعبة أو تحدي زعيم (Hard / Boss) بنجاح وبجدارة.',
    descEn: 'Successfully conquered a Hard or Boss mission.',
    xpReward: 90,
    goldReward: 80,
    grantsBlessedBox: true,
    check: (s) =>
      s.quests.some(
        (q) => q.status === 'completed' && (q.difficulty === 'hard' || q.difficulty === 'boss')
      ),
  },
  {
    id: 'hq-iron-protocol',
    nameAr: 'بروتوكول سونغ جين-وو',
    nameEn: 'The Daily Training Protocol',
    hintAr: 'أكمل جميع بنود الروتين اليومي في يوم واحد.',
    hintEn: 'Complete every single habit in your Daily Protocol in one day.',
    descAr: 'أتممت 100% من بروتوكول التدريب اليومي بلا تهاون.',
    descEn: 'Completed 100% of your Daily Protocol without skipping.',
    xpReward: 80,
    goldReward: 70,
    check: (s) => Object.values(s.protocolLogsByDate).some((l) => l.rewardClaimed),
  },
  {
    id: 'hq-silence-sovereign',
    nameAr: 'سيد الصمت العميق',
    nameEn: 'Sovereign of Deep Silence',
    hintAr: 'أثبت تركيزك العميق عبر جلسات متعددة.',
    hintEn: 'Prove sustained silence across multiple focus sessions.',
    descAr: 'أكملت 3 جلسات تركيز عميق على الأقل.',
    descEn: 'Completed at least 3 verified Focus Timer sessions.',
    xpReward: 75,
    goldReward: 60,
    check: (s) => s.focusSessions.length >= 3,
  },
  {
    id: 'hq-shadow-commander',
    nameAr: 'قائد جيش الظلال',
    nameEn: 'Commander of Shadows',
    hintAr: 'انطق كلمة «انهض» ووسّع صفوف جيشك.',
    hintEn: 'Speak "ARISE" and expand your Shadow Army.',
    descAr: 'استخرجت 3 جنود ظل على الأقل إلى مخزن الظلال.',
    descEn: 'Extracted at least 3 Shadow Soldiers into Shadow Storage.',
    xpReward: 120,
    goldReward: 100,
    grantsBlessedBox: true,
    check: (s) => s.shadows.length >= 3,
  },
  {
    id: 'hq-penalty-survivor',
    nameAr: 'الناجي من صحراء العقاب',
    nameEn: 'Penalty Zone Survivor',
    hintAr: 'تجاوز منطقة العقاب دون استسلام.',
    hintEn: 'Survive and clear the Penalty Zone.',
    descAr: 'نجوت من منطقة العقاب وأتممت مهمة الكفّارة بنجاح.',
    descEn: 'Survived the Penalty Zone and completed your redemption trial.',
    xpReward: 85,
    goldReward: 65,
    check: (s) => s.penaltyZone.survivedCount >= 1,
  },
  {
    id: 'hq-emergency-breaker',
    nameAr: 'كاسر الطوارئ',
    nameEn: 'Emergency Breaker',
    hintAr: 'اقضِ على التسويف قبل انتهاء العدّ التنازلي.',
    hintEn: 'Eliminate procrastination before an Emergency countdown expires.',
    descAr: 'أتممت مهمة طوارئ موقوتة بنجاح قبل انتهاء الوقت.',
    descEn: 'Cleared a timed Emergency Quest before the clock ran out.',
    xpReward: 100,
    goldReward: 90,
    grantsBlessedBox: true,
    check: (s) => s.emergencyHistoryCount >= 1,
  },
];

// ============================================================================
// #7 SHADOW ARMY ("ARISE")
// ============================================================================
export interface ShadowGradeDef {
  grade: ShadowGrade;
  labelAr: string;
  labelEn: string;
  xpBonusPercent: number;
  upgradeCostGold: number | null;
  nextGrade: ShadowGrade | null;
  color: string;
}

export const SHADOW_GRADES: Record<ShadowGrade, ShadowGradeDef> = {
  normal: {
    grade: 'normal',
    labelAr: 'جندي ظل',
    labelEn: 'Normal Grade',
    xpBonusPercent: 2,
    upgradeCostGold: 90,
    nextGrade: 'knight',
    color: '#94A3B8',
  },
  knight: {
    grade: 'knight',
    labelAr: 'فارس ظل',
    labelEn: 'Knight Grade',
    xpBonusPercent: 4,
    upgradeCostGold: 180,
    nextGrade: 'elite_knight',
    color: '#38D4FF',
  },
  elite_knight: {
    grade: 'elite_knight',
    labelAr: 'فارس نخبة',
    labelEn: 'Elite Knight',
    xpBonusPercent: 6,
    upgradeCostGold: 320,
    nextGrade: 'general',
    color: '#A78BFA',
  },
  general: {
    grade: 'general',
    labelAr: 'قائد ظل',
    labelEn: 'General Grade',
    xpBonusPercent: 8,
    upgradeCostGold: 550,
    nextGrade: 'marshal',
    color: '#FBBF24',
  },
  marshal: {
    grade: 'marshal',
    labelAr: 'مارشال الظلال',
    labelEn: 'Marshal Grade',
    xpBonusPercent: 10,
    upgradeCostGold: null,
    nextGrade: null,
    color: '#4ADE80',
  },
};

export const ICONIC_SHADOW_NAMES = [
  { ar: 'إيغريس', en: 'Igris' },
  { ar: 'آيرون', en: 'Iron' },
  { ar: 'تانك', en: 'Tank' },
  { ar: 'تاسك', en: 'Tusk' },
  { ar: 'بيرو', en: 'Beru' },
  { ar: 'كايسل', en: 'Kaisel' },
  { ar: 'بيليون', en: 'Bellion' },
  { ar: 'غريد', en: 'Greed' },
];

// ============================================================================
// #10 ACTIVE & PASSIVE SKILLS + RUNE STONES
// ============================================================================
export interface SkillDef {
  id: SkillId;
  kind: 'passive' | 'active';
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  effectPerLevelAr: string;
  effectPerLevelEn: string;
  cooldownHours?: number;
  accentColor: string;
}

export const SKILL_DEFS: SkillDef[] = [
  // Passive skills (auto-level from real behavior + Rune Stone upgrades)
  {
    id: 'sprint',
    kind: 'passive',
    nameAr: 'الاندفاع (Sprint)',
    nameEn: 'Sprint',
    descAr: 'يرتفع مستواها تلقائيًا كلما أنجزت مهامك الموثّقة.',
    descEn: 'Levels up automatically as you complete verified missions.',
    effectPerLevelAr: '+2% XP إضافي للمهام لكل مستوى',
    effectPerLevelEn: '+2% Quest XP per skill level',
    accentColor: '#38D4FF',
  },
  {
    id: 'calm_mind',
    kind: 'passive',
    nameAr: 'العقل الهادئ (Tenacity)',
    nameEn: 'Calm Mind',
    descAr: 'يرتفع مستواها كلما تراكمت دقائقك في مؤقت التركيز العميق.',
    descEn: 'Levels up as your Focus Timer minutes accumulate.',
    effectPerLevelAr: '+3% XP لجلسات التركيز لكل مستوى',
    effectPerLevelEn: '+3% Focus XP per skill level',
    accentColor: '#60A5FA',
  },
  {
    id: 'hunter_sense',
    kind: 'passive',
    nameAr: 'حاسة الصياد (Bloodlust)',
    nameEn: 'Hunter’s Sense',
    descAr: 'يرتفع مستواها كلما حققت تقييمًا عاليًا (85%+) في اختبارات التحقق.',
    descEn: 'Levels up when you score 85%+ in verification trials.',
    effectPerLevelAr: '+2% مكافأة جودة لكل مستوى',
    effectPerLevelEn: '+2% Verification XP bonus per level',
    accentColor: '#A78BFA',
  },
  {
    id: 'perseverance',
    kind: 'passive',
    nameAr: 'إتقان الروتين (Perseverance)',
    nameEn: 'Perseverance',
    descAr: 'يرتفع مستواها مع كل يوم تُتم فيه بروتوكول التدريب اليومي.',
    descEn: 'Levels up each time you complete your full Daily Protocol.',
    effectPerLevelAr: '+3% ذهب إضافي من جميع المصادر لكل مستوى',
    effectPerLevelEn: '+3% Bonus Gold across all rewards per level',
    accentColor: '#FBBF24',
  },
  // Active skills (unlocked via Rune Stones, with real cooldowns & effects)
  {
    id: 'shadow_exchange',
    kind: 'active',
    nameAr: 'تبادل الظلال (Shadow Exchange)',
    nameEn: 'Shadow Exchange',
    descAr: 'ترحّل فورًا جميع مهامك المؤجلة إلى الغد بأمان دون تفعيل منطقة العقاب أو كسر السلسلة.',
    descEn: 'Instantly shifts all overdue pending quests to tomorrow safely without Penalty Zone.',
    effectPerLevelAr: 'وقت الانتظار: 7 أيام',
    effectPerLevelEn: 'Cooldown: 7 days',
    cooldownHours: 168,
    accentColor: '#A78BFA',
  },
  {
    id: 'monarchs_domain',
    kind: 'active',
    nameAr: 'نطاق العاهل (Monarch’s Domain)',
    nameEn: 'Monarch’s Domain',
    descAr: 'يضاعف قوة وبافات جيش الظلال بالكامل (×2) لمدة 60 دقيقة قتالية.',
    descEn: 'Doubles all passive bonuses from your Shadow Army (2x) for 60 minutes.',
    effectPerLevelAr: 'وقت الانتظار: 24 ساعة',
    effectPerLevelEn: 'Cooldown: 24 hours',
    cooldownHours: 24,
    accentColor: '#C084FC',
  },
  {
    id: 'rulers_authority',
    kind: 'active',
    nameAr: 'سلطة الحاكم (Ruler’s Authority)',
    nameEn: 'Ruler’s Authority',
    descAr: 'دُفعة إرادة فورية: تمنحك +50 XP و +30 ذهب فوري لتكسير خمول البداية.',
    descEn: 'Instant willpower surge: grants +50 XP and +30 Gold to break resistance immediately.',
    effectPerLevelAr: 'وقت الانتظار: 72 ساعة',
    effectPerLevelEn: 'Cooldown: 72 hours',
    cooldownHours: 72,
    accentColor: '#38D4FF',
  },
  {
    id: 'stealth',
    kind: 'active',
    nameAr: 'التسلل (Stealth)',
    nameEn: 'Stealth',
    descAr: 'يُفعّل درع حماية 24 ساعة ضد منطقة العقاب ويرفع أي عقوبة نشطة.',
    descEn: 'Activates a 24-hour shield against the Penalty Zone and clears any active penalty.',
    effectPerLevelAr: 'وقت الانتظار: 72 ساعة',
    effectPerLevelEn: 'Cooldown: 72 hours',
    cooldownHours: 72,
    accentColor: '#4ADE80',
  },
];

export function computePassiveSkillLevel(skillId: SkillId, state: SystemState): number {
  const bonus = state.skills.skillBonusLevels[skillId] ?? 0;
  let base = 1;
  if (skillId === 'sprint') {
    const completed = state.quests.filter((q) => q.status === 'completed').length;
    base = 1 + Math.floor(completed / 3);
  } else if (skillId === 'calm_mind') {
    const totalMins = state.focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    base = 1 + Math.floor(totalMins / 45);
  } else if (skillId === 'hunter_sense') {
    const highScores = state.quests.filter(
      (q) => q.status === 'completed' && (q.trialRecord?.score ?? 0) >= 85
    ).length;
    base = 1 + Math.floor(highScores / 2);
  } else if (skillId === 'perseverance') {
    const protoDays = Object.values(state.protocolLogsByDate).filter((l) => l.rewardClaimed).length;
    base = 1 + protoDays;
  }
  return Math.min(10, base + bonus);
}

// ============================================================================
// #4 TITLE PASSIVE BUFFS
// ============================================================================
export const CORE_TITLE_BUFFS: Record<string, TitleBuff> = {
  awakened: {
    xpBonusPercent: 3,
    labelAr: '+3% XP عام',
    labelEn: '+3% All XP',
  },
  first_trial: {
    xpBonusPercent: 5,
    labelAr: '+5% XP عام',
    labelEn: '+5% All XP',
  },
  iron_proof: {
    xpBonusPercent: 8,
    goldBonusPercent: 5,
    labelAr: '+8% XP · +5% ذهب',
    labelEn: '+8% XP · +5% Gold',
  },
  wolf_slayer: {
    xpBonusPercent: 10,
    category: 'discipline',
    labelAr: '+10% XP في الانضباط',
    labelEn: '+10% Discipline XP',
  },
  focus_sovereign: {
    focusXpBonusPercent: 15,
    goldBonusPercent: 10,
    labelAr: '+15% XP تركيز · +10% ذهب',
    labelEn: '+15% Focus XP · +10% Gold',
  },
  knowledge_seeker: {
    xpBonusPercent: 15,
    category: 'academic',
    labelAr: '+15% XP علمي',
    labelEn: '+15% Academic XP',
  },
  body_forged: {
    xpBonusPercent: 15,
    category: 'physical',
    labelAr: '+15% XP جسدي',
    labelEn: '+15% Physical XP',
  },
  limit_breaker: {
    xpBonusPercent: 10,
    goldBonusPercent: 10,
    labelAr: '+10% XP · +10% ذهب',
    labelEn: '+10% XP · +10% Gold',
  },
  national_hunter: {
    xpBonusPercent: 18,
    goldBonusPercent: 15,
    labelAr: '+18% XP · +15% ذهب',
    labelEn: '+18% XP · +15% Gold',
  },
  shadow_monarch: {
    xpBonusPercent: 25,
    goldBonusPercent: 20,
    labelAr: '+25% XP عام · +20% ذهب',
    labelEn: '+25% All XP · +20% Gold',
  },
  absolute_monarch: {
    xpBonusPercent: 30,
    goldBonusPercent: 30,
    labelAr: '+30% XP عام · +30% ذهب',
    labelEn: '+30% All XP · +30% Gold',
  },
};

export function getTitleBuff(title: TitleDefinition): TitleBuff {
  if (title.buff) return title.buff;
  if (CORE_TITLE_BUFFS[title.id]) return CORE_TITLE_BUFFS[title.id];
  if (title.sourceCategory) {
    return {
      xpBonusPercent: 6,
      category: title.sourceCategory,
      labelAr: '+6% XP في فئة المهمة',
      labelEn: '+6% XP in quest category',
    };
  }
  return {
    xpBonusPercent: 5,
    labelAr: '+5% XP عام',
    labelEn: '+5% All XP',
  };
}

// ============================================================================
// UNIFIED MULTIPLIER ENGINE (Ties #1, #3, #4, #5, #7, #10 into REAL XP/Gold)
// ============================================================================
export interface EffectiveMultipliers {
  xpMultiplier: number;
  goldMultiplier: number;
  xpBonusPercent: number;
  goldBonusPercent: number;
  shadowXpBonusPercent: number;
  monarchsDomainActive: boolean;
  xpPotionActive: boolean;
  goldElixirActive: boolean;
  penaltyDebuffActive: boolean;
}

export function isIsoActive(iso?: string): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() > Date.now();
}

export function computeEffectiveMultipliers(
  state: SystemState,
  category: AttributeKey,
  source: 'quest' | 'focus' | 'challenge' | 'protocol',
  equippedTitle: TitleDefinition
): EffectiveMultipliers {
  let xpPct = 0;
  let goldPct = 0;

  // 1. Equipped Title Buff (#4)
  const titleBuff = getTitleBuff(equippedTitle);
  if (titleBuff.xpBonusPercent) {
    if (!titleBuff.category || titleBuff.category === category) {
      xpPct += titleBuff.xpBonusPercent;
    }
  }
  if (source === 'focus' && titleBuff.focusXpBonusPercent) {
    xpPct += titleBuff.focusXpBonusPercent;
  }
  if (titleBuff.goldBonusPercent) {
    goldPct += titleBuff.goldBonusPercent;
  }

  // 2. Allocated Ability Points (#3): +1% XP per point allocated to this attribute (cap +50%)
  const allocated = state.player.attributes[category]?.allocatedPoints ?? 0;
  xpPct += Math.min(50, allocated);

  // 3. Job Class Buff (#5)
  const jobDef = JOB_CLASSES[state.player.jobClass] ?? JOB_CLASSES.none;
  xpPct += jobDef.allXpBonusPercent;
  if (jobDef.categoryBonus && jobDef.categoryBonus.category === category) {
    xpPct += jobDef.categoryBonus.xpPercent;
  }
  if (jobDef.secondaryCategoryBonus && jobDef.secondaryCategoryBonus.category === category) {
    xpPct += jobDef.secondaryCategoryBonus.xpPercent;
  }
  if (source === 'focus' && jobDef.focusGoldBonusPercent) {
    goldPct += jobDef.focusGoldBonusPercent;
  }

  // 4. Shadow Army Passive Buff (#7) + Monarch's Domain x2 (#10)
  const monarchsDomainActive = isIsoActive(state.activeBuffs.monarchsDomainUntil);
  let rawShadowPct = state.shadows.reduce((acc, s) => {
    const base = SHADOW_GRADES[s.grade]?.xpBonusPercent ?? 2;
    const catBoost = s.category === category ? 1 : 0;
    return acc + base + catBoost;
  }, 0);
  rawShadowPct = Math.min(35, rawShadowPct);
  const shadowXpBonusPercent = monarchsDomainActive ? rawShadowPct * 2 : rawShadowPct;
  xpPct += shadowXpBonusPercent;

  // 5. Passive Skills (#10)
  if (source === 'quest' || source === 'challenge') {
    xpPct += computePassiveSkillLevel('sprint', state) * 2;
    xpPct += computePassiveSkillLevel('hunter_sense', state) * 2;
  }
  if (source === 'focus') {
    xpPct += computePassiveSkillLevel('calm_mind', state) * 3;
  }
  goldPct += computePassiveSkillLevel('perseverance', state) * 3;

  // 6. Active Consumable Potions (#4)
  const xpPotionActive = isIsoActive(state.activeBuffs.xpBoostUntil);
  const goldElixirActive = isIsoActive(state.activeBuffs.goldBoostUntil);
  if (xpPotionActive) xpPct += 50;
  if (goldElixirActive) goldPct += 50;

  // 7. Penalty Zone Debuff (#1): -15% XP until redeemed
  const penaltyDebuffActive = Boolean(state.penaltyZone.active);
  if (penaltyDebuffActive) {
    xpPct -= 15;
  }

  const finalXpPct = Math.max(-25, xpPct);
  const finalGoldPct = Math.max(0, goldPct);

  return {
    xpMultiplier: 1 + finalXpPct / 100,
    goldMultiplier: 1 + finalGoldPct / 100,
    xpBonusPercent: finalXpPct,
    goldBonusPercent: finalGoldPct,
    shadowXpBonusPercent,
    monarchsDomainActive,
    xpPotionActive,
    goldElixirActive,
    penaltyDebuffActive,
  };
}

export function formatRemainingTime(iso: string | undefined, lang: Language): string {
  if (!iso) return '';
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return '';
  const totalMins = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remH = hours % 24;
    return lang === 'ar' ? `${days}ي ${remH}س` : `${days}d ${remH}h`;
  }
  if (hours > 0) {
    return lang === 'ar' ? `${hours}س ${mins}د` : `${hours}h ${mins}m`;
  }
  return lang === 'ar' ? `${mins} د` : `${mins}m`;
}
