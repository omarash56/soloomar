import type {
  AttributeKey,
  AttributeProgress,
  DailyActivity,
  DifficultyKey,
  FocusSession,
  Language,
  PlayerProfile,
  Quest,
  RankKey,
  SystemState,
  TitleDefinition,
} from '../types/system';

import {
  createDefaultProtocolHabits,
  createInitialInventory,
  JOB_CHANGE_MIN_LEVEL,
  PENALTY_REDEMPTION_POOL,
} from './systemMechanics';

export const MAX_LEVEL = 100;
export const ABILITY_POINTS_PER_LEVEL = 5;

// Progressive XP curve:
// Lv 1 -> 100 XP, Lv 2 -> 200 XP, Lv 3 -> 400 XP, Lv 4 -> 500 XP, then steady escalation up to Lv 100
const EARLY_XP_TABLE: Record<number, number> = {
  1: 100,
  2: 200,
  3: 400,
  4: 500,
  5: 650,
  6: 800,
};

export function getXpRequiredForLevel(level: number): number {
  if (level <= 1) return EARLY_XP_TABLE[1];
  if (EARLY_XP_TABLE[level] !== undefined) {
    return EARLY_XP_TABLE[level];
  }
  return 800 + (level - 6) * 200;
}

export function getXpRequiredForAttributeLevel(attrLevel: number): number {
  return Math.max(1, attrLevel) * 100;
}

export const DIFFICULTY_XP: Record<DifficultyKey, number> = {
  easy: 30,
  medium: 60,
  hard: 100,
  boss: 160,
};

export const ATTRIBUTE_META: Record<
  AttributeKey,
  { color: string; bgTint: string; borderTint: string }
> = {
  academic: {
    color: '#38D4FF',
    bgTint: 'rgba(56, 212, 255, 0.12)',
    borderTint: 'rgba(56, 212, 255, 0.4)',
  },
  physical: {
    color: '#4ADE80',
    bgTint: 'rgba(74, 222, 128, 0.12)',
    borderTint: 'rgba(74, 222, 128, 0.4)',
  },
  skills: {
    color: '#60A5FA',
    bgTint: 'rgba(96, 165, 250, 0.12)',
    borderTint: 'rgba(96, 165, 250, 0.4)',
  },
  discipline: {
    color: '#FBBF24',
    bgTint: 'rgba(251, 191, 36, 0.12)',
    borderTint: 'rgba(251, 191, 36, 0.4)',
  },
  perception: {
    color: '#A78BFA',
    bgTint: 'rgba(167, 139, 250, 0.12)',
    borderTint: 'rgba(167, 139, 250, 0.4)',
  },
};

export interface RankTier {
  rank: RankKey;
  minLevel: number;
  maxLevel: number;
  color: string;
  glow: string;
  labelAr: string;
  labelEn: string;
}

// 10-Tier Rank Ladder: 10 levels per rank, Level 1 (E) all the way to Level 100 (SSS)
export const RANK_TIERS: RankTier[] = [
  {
    rank: 'E',
    minLevel: 1,
    maxLevel: 10,
    color: '#94A3B8',
    glow: 'rgba(148, 163, 184, 0.35)',
    labelAr: 'الرتبة E — المبتدئ',
    labelEn: 'E-Rank — Novice',
  },
  {
    rank: 'D',
    minLevel: 11,
    maxLevel: 20,
    color: '#38D4FF',
    glow: 'rgba(56, 212, 255, 0.45)',
    labelAr: 'الرتبة D — المتحدي',
    labelEn: 'D-Rank — Challenger',
  },
  {
    rank: 'C',
    minLevel: 21,
    maxLevel: 30,
    color: '#22D3EE',
    glow: 'rgba(34, 211, 238, 0.45)',
    labelAr: 'الرتبة C — الطليعي',
    labelEn: 'C-Rank — Vanguard',
  },
  {
    rank: 'B',
    minLevel: 31,
    maxLevel: 40,
    color: '#3B82F6',
    glow: 'rgba(59, 130, 246, 0.5)',
    labelAr: 'الرتبة B — القائد',
    labelEn: 'B-Rank — Commander',
  },
  {
    rank: 'A',
    minLevel: 41,
    maxLevel: 50,
    color: '#00A3FF',
    glow: 'rgba(0, 163, 255, 0.55)',
    labelAr: 'الرتبة A — النخبة',
    labelEn: 'A-Rank — Elite',
  },
  {
    rank: 'S',
    minLevel: 51,
    maxLevel: 60,
    color: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.55)',
    labelAr: 'الرتبة S — الأسطورة',
    labelEn: 'S-Rank — Sovereign',
  },
  {
    rank: 'S+',
    minLevel: 61,
    maxLevel: 70,
    color: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.6)',
    labelAr: 'الرتبة S+ — السيّد الأعلى',
    labelEn: 'S+-Rank — High Sovereign',
  },
  {
    rank: 'SS',
    minLevel: 71,
    maxLevel: 80,
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.65)',
    labelAr: 'الرتبة SS — القائد الوطني',
    labelEn: 'SS-Rank — National Level',
  },
  {
    rank: 'SS+',
    minLevel: 81,
    maxLevel: 90,
    color: '#818CF8',
    glow: 'rgba(129, 140, 248, 0.65)',
    labelAr: 'الرتبة SS+ — العاهل السامي',
    labelEn: 'SS+-Rank — Supreme Monarch',
  },
  {
    rank: 'SSS',
    minLevel: 91,
    maxLevel: 100,
    color: '#4ADE80',
    glow: 'rgba(74, 222, 128, 0.72)',
    labelAr: 'الرتبة SSS — عاهل الظلال المطلق',
    labelEn: 'SSS-Rank — Shadow Monarch',
  },
];

export function getRankForLevel(level: number): RankKey {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  let current: RankKey = 'E';
  for (const tier of RANK_TIERS) {
    if (clamped >= tier.minLevel) {
      current = tier.rank;
    }
  }
  return current;
}

export function getRankTier(rank: RankKey): RankTier {
  return RANK_TIERS.find((t) => t.rank === rank) ?? RANK_TIERS[0];
}

export function getNextRankTier(rank: RankKey): RankTier | null {
  const index = RANK_TIERS.findIndex((t) => t.rank === rank);
  if (index < 0 || index >= RANK_TIERS.length - 1) return null;
  return RANK_TIERS[index + 1];
}

export const TITLES: TitleDefinition[] = [
  {
    id: 'awakened',
    nameAr: 'المستيقظ',
    nameEn: 'The Awakened',
    descriptionAr: 'بداية التحول نحو نسخة أقوى وأكثر انضباطًا.',
    descriptionEn: 'The first step toward a stronger, disciplined future self.',
    requirementAr: 'قبول استدعاء النظام',
    requirementEn: 'Accept the System Awakening',
    accentColor: '#38D4FF',
  },
  {
    id: 'first_trial',
    nameAr: 'صاحب الإرادة الأولى',
    nameEn: 'First Trial Victor',
    descriptionAr: 'أثبتّ صدق إنجازك في أول اختبار تحقق.',
    descriptionEn: 'Proved genuine completion in your very first verification trial.',
    requirementAr: 'إنجاز مهمة واحدة بنجاح',
    requirementEn: 'Complete 1 verified mission',
    accentColor: '#4ADE80',
  },
  {
    id: 'iron_proof',
    nameAr: 'إرادة فولاذية',
    nameEn: 'Iron Will',
    descriptionAr: 'تقدم عملًا متقنًا لا يقبل أنصاف الحلول.',
    descriptionEn: 'Delivers thorough work with zero shortcuts.',
    requirementAr: 'الحصول على تقييم 90% فأعلى في اختبار تحقق',
    requirementEn: 'Score 90%+ in any verification trial',
    accentColor: '#00A3FF',
  },
  {
    id: 'wolf_slayer',
    nameAr: 'صياد الذئاب',
    nameEn: 'Wolf Slayer',
    descriptionAr: 'تغلبت على التردد وأثبتّ استمرارية حقيقية.',
    descriptionEn: 'Conquered hesitation through steady verified execution.',
    requirementAr: 'إنجاز 5 مهام أو الوصول لسلسلة 7 أيام',
    requirementEn: 'Complete 5 missions or reach a 7-day streak',
    accentColor: '#FBBF24',
  },
  {
    id: 'focus_sovereign',
    nameAr: 'سيد التركيز',
    nameEn: 'Focus Sovereign',
    descriptionAr: 'تحكم كامل بالانتباه في عالم مليء بالمشتتات.',
    descriptionEn: 'Commands deep, unbroken attention on demand.',
    requirementAr: 'إتمام 60 دقيقة إجمالية في مؤقت التركيز',
    requirementEn: 'Accumulate 60+ minutes in Focus Timer',
    accentColor: '#38D4FF',
  },
  {
    id: 'knowledge_seeker',
    nameAr: 'باحث المعرفة',
    nameEn: 'Seeker of Knowledge',
    descriptionAr: 'يطور عقله يوميًا بالتعلم والفهم العميق.',
    descriptionEn: 'Sharpens the mind daily through deliberate learning.',
    requirementAr: 'الوصول للمستوى 3 في الفئة العلمية',
    requirementEn: 'Reach Level 3 in Academic attribute',
    accentColor: '#38D4FF',
  },
  {
    id: 'body_forged',
    nameAr: 'بنية صلبة',
    nameEn: 'Iron Frame',
    descriptionAr: 'انضباط جسدي يحوّل الطاقة إلى قوة ثابتة.',
    descriptionEn: 'Physical discipline forged through consistent effort.',
    requirementAr: 'الوصول للمستوى 3 في الفئة الجسدية',
    requirementEn: 'Reach Level 3 in Physical attribute',
    accentColor: '#4ADE80',
  },
  {
    id: 'limit_breaker',
    nameAr: 'كاسر القيود',
    nameEn: 'Limit Breaker',
    descriptionAr: 'تجاوزت المراحل الأولى وارتقيت لرتبة المتحدي.',
    descriptionEn: 'Broke past early limits into higher-rank territory.',
    requirementAr: 'الوصول للمستوى العام 11 (الرتبة D)',
    requirementEn: 'Reach Player Level 11 (D-Rank)',
    accentColor: '#60A5FA',
  },
  {
    id: 'national_hunter',
    nameAr: 'صياد المستوى الوطني',
    nameEn: 'National Level Hunter',
    descriptionAr: 'قوة التزامك تخطت حدود العاديين إلى مصاف النخبة.',
    descriptionEn: 'Your discipline has surpassed ordinary limits into SS territory.',
    requirementAr: 'الوصول للمستوى العام 71 (الرتبة SS)',
    requirementEn: 'Reach Player Level 71 (SS-Rank)',
    accentColor: '#38BDF8',
  },
  {
    id: 'shadow_monarch',
    nameAr: 'عاهل الظلال',
    nameEn: 'Shadow Monarch',
    descriptionAr: 'أعلى تجليات السيطرة والإتقان والاستمرارية المطلقة.',
    descriptionEn: 'The absolute pinnacle of self-mastery and SSS-Rank dominance.',
    requirementAr: 'الوصول للمستوى العام 91 (الرتبة SSS)',
    requirementEn: 'Reach Player Level 91 (SSS-Rank)',
    accentColor: '#4ADE80',
  },
  {
    id: 'absolute_monarch',
    nameAr: 'العاهل المطلق — قمة المئة',
    nameEn: 'Absolute Sovereign — Lv. 100',
    descriptionAr: 'بلغت الذروة القصوى للنظام: المستوى 100 في الرتبة SSS.',
    descriptionEn: 'Reached the ultimate ceiling of the System: Level 100 in SSS-Rank.',
    requirementAr: 'الوصول للمستوى الأقصى 100 (قمة الرتبة SSS)',
    requirementEn: 'Reach Max Level 100 (SSS-Rank Pinnacle)',
    accentColor: '#FBBF24',
  },
];

export function getAllTitles(customTitles: TitleDefinition[] = []): TitleDefinition[] {
  return [...TITLES, ...customTitles];
}

export function getTitleById(id: string, customTitles: TitleDefinition[] = []): TitleDefinition {
  const fromCustom = customTitles.find((t) => t.id === id);
  if (fromCustom) return fromCustom;
  return TITLES.find((t) => t.id === id) ?? TITLES[0];
}

/**
 * Generates a fallback Solo Leveling mastery title for any completed quest
 * when the backend evaluation didn't return one or for instant challenges.
 */
export function buildFallbackQuestTitle(
  questTitle: string,
  category: AttributeKey,
  score: number
): { nameAr: string; nameEn: string } {
  const isMastered = score >= 90;
  const pools: Record<AttributeKey, Array<{ ar: string; en: string }>> = {
    academic: isMastered
      ? [
          { ar: 'حكيم الإتقان', en: 'Sage of Mastery' },
          { ar: 'قاهر المعرفة', en: 'Knowledge Conqueror' },
          { ar: 'بصير الحقيقة', en: 'Truth Seeker' },
        ]
      : [
          { ar: 'متقن الدرس', en: 'Lesson Master' },
          { ar: 'حامل الشعلة العلمية', en: 'Scholar Spark' },
          { ar: 'منجز التحصيل', en: 'Study Victor' },
        ],
    physical: isMastered
      ? [
          { ar: 'جسد الفولاذ', en: 'Steel Physique' },
          { ar: 'كاسر حدود الجسد', en: 'Physical Limit Breaker' },
          { ar: 'فارس القوة', en: 'Knight of Strength' },
        ]
      : [
          { ar: 'مروّض الجسد', en: 'Body Tamer' },
          { ar: 'متحدي الجهد', en: 'Endurance Finisher' },
          { ar: 'شعلة النشاط', en: 'Vitality Forger' },
        ],
    skills: isMastered
      ? [
          { ar: 'أستاذ الحِرفة', en: 'Grand Artisan' },
          { ar: 'صانع الإتقان', en: 'Mastery Architect' },
          { ar: 'حدّ السيف المهاري', en: 'Blade of Skill' },
        ]
      : [
          { ar: 'صاقل المهارة', en: 'Skill Refiner' },
          { ar: 'منفّذ التحدي', en: 'Craft Executor' },
          { ar: 'متمرس الأداء', en: 'Sharp Practitioner' },
        ],
    discipline: isMastered
      ? [
          { ar: 'إرادة لا تُكسر', en: 'Unbreakable Will' },
          { ar: 'حارس العهد', en: 'Oath Keeper' },
          { ar: 'سيد الانضباط', en: 'Discipline Lord' },
        ]
      : [
          { ar: 'ملتزم المسار', en: 'Path Walker' },
          { ar: 'ثابت الخطى', en: 'Steady Stride' },
          { ar: 'قاهر التسويف', en: 'Inertia Slayer' },
        ],
    perception: isMastered
      ? [
          { ar: 'عين العاهل', en: 'Monarch’s Eye' },
          { ar: 'ثاقب البصيرة', en: 'Keen Strategist' },
          { ar: 'كاشف الخفايا', en: 'Shadow Seer' },
        ]
      : [
          { ar: 'راصد الفرص', en: 'Sharp Observer' },
          { ar: 'مخطط المسار', en: 'Tactical Mind' },
          { ar: 'حارس الوعي', en: 'Clarity Keeper' },
        ],
  };

  const hash = Array.from(questTitle).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const list = pools[category] ?? pools.discipline;
  const pick = list[hash % list.length];
  return { nameAr: pick.ar, nameEn: pick.en };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

export function applyXpToPlayer(
  player: PlayerProfile,
  xpGain: number,
  category: AttributeKey,
  incrementQuestCount: boolean
): {
  updatedPlayer: PlayerProfile;
  leveledUp: boolean;
  rankedUp: boolean;
  previousLevel: number;
  previousRank: RankKey;
} {
  const previousLevel = player.level;
  const previousRank = player.rank;

  let level = Math.min(MAX_LEVEL, Math.max(1, player.level));
  let currentXp = player.currentXp + xpGain;
  const totalXp = player.totalXp + xpGain;

  while (level < MAX_LEVEL && currentXp >= getXpRequiredForLevel(level)) {
    currentXp -= getXpRequiredForLevel(level);
    level += 1;
  }

  if (level >= MAX_LEVEL) {
    level = MAX_LEVEL;
    currentXp = getXpRequiredForLevel(MAX_LEVEL);
  }

  const newRank = getRankForLevel(level);

  const levelsGained = Math.max(0, level - previousLevel);
  const abilityPointsGained = levelsGained * ABILITY_POINTS_PER_LEVEL;

  const prevAttr: AttributeProgress = player.attributes[category] ?? {
    level: 1,
    xp: 0,
    totalXp: 0,
    completedCount: 0,
    allocatedPoints: 0,
  };
  let attrLevel = prevAttr.level;
  let attrXp = prevAttr.xp + xpGain;
  const attrTotalXp = prevAttr.totalXp + xpGain;

  while (attrXp >= getXpRequiredForAttributeLevel(attrLevel)) {
    attrXp -= getXpRequiredForAttributeLevel(attrLevel);
    attrLevel += 1;
  }

  const updatedPlayer: PlayerProfile = {
    ...player,
    level,
    currentXp,
    totalXp,
    rank: newRank,
    abilityPoints: (player.abilityPoints ?? 0) + abilityPointsGained,
    attributes: {
      ...player.attributes,
      [category]: {
        level: attrLevel,
        xp: attrXp,
        totalXp: attrTotalXp,
        completedCount: prevAttr.completedCount + (incrementQuestCount ? 1 : 0),
        allocatedPoints: prevAttr.allocatedPoints ?? 0,
      },
    },
  };

  return {
    updatedPlayer,
    leveledUp: level > previousLevel,
    rankedUp: newRank !== previousRank,
    previousLevel,
    previousRank,
  };
}

export function computeStreaks(activityByDate: Record<string, DailyActivity>): {
  currentStreak: number;
  bestStreak: number;
  activeDaysCount: number;
} {
  const activeDates = Object.values(activityByDate)
    .filter((a) => a.xpEarned > 0 || a.questsCompleted > 0 || a.focusMinutes > 0)
    .map((a) => a.dateKey)
    .sort();

  const activeSet = new Set(activeDates);
  const today = getLocalDateKey();
  const yesterday = addDaysToDateKey(today, -1);

  let currentStreak = 0;
  let cursor = activeSet.has(today) ? today : activeSet.has(yesterday) ? yesterday : '';
  while (cursor && activeSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  let bestStreak = 0;
  let running = 0;
  let prev = '';
  for (const dateKey of activeDates) {
    if (!prev) {
      running = 1;
    } else if (addDaysToDateKey(prev, 1) === dateKey) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prev = dateKey;
  }

  return {
    currentStreak,
    bestStreak,
    activeDaysCount: activeDates.length,
  };
}

export function evaluateUnlockedTitles(
  player: PlayerProfile,
  quests: Quest[],
  focusSessions: FocusSession[],
  activityByDate: Record<string, DailyActivity>
): string[] {
  const unlocked = new Set(player.unlockedTitleIds);
  unlocked.add('awakened');

  const completedQuests = quests.filter((q) => q.status === 'completed');
  const totalFocusMinutes = focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const { currentStreak, bestStreak } = computeStreaks(activityByDate);

  if (completedQuests.length >= 1) unlocked.add('first_trial');
  if (completedQuests.some((q) => (q.trialRecord?.score ?? 0) >= 90)) {
    unlocked.add('iron_proof');
  }
  if (completedQuests.length >= 5 || Math.max(currentStreak, bestStreak) >= 7) {
    unlocked.add('wolf_slayer');
  }
  if (totalFocusMinutes >= 60) unlocked.add('focus_sovereign');
  if (player.attributes.academic.level >= 3) unlocked.add('knowledge_seeker');
  if (player.attributes.physical.level >= 3) unlocked.add('body_forged');
  if (player.level >= 11) unlocked.add('limit_breaker');
  if (player.level >= 71) unlocked.add('national_hunter');
  if (player.level >= 91) unlocked.add('shadow_monarch');
  if (player.level >= MAX_LEVEL) unlocked.add('absolute_monarch');

  return Array.from(unlocked);
}

export function createStarterQuests(lang: Language): Quest[] {
  const today = getLocalDateKey();
  const now = new Date().toISOString();

  if (lang === 'en') {
    return [
      {
        id: 'starter-1',
        title: 'Read 15 pages of a non-fiction book',
        description: 'Focus on extracting at least one actionable principle I can apply today.',
        category: 'academic',
        difficulty: 'medium',
        xpReward: DIFFICULTY_XP.medium,
        priority: 'high',
        scheduledDate: today,
        scheduledTime: '09:00',
        durationMinutes: 30,
        status: 'pending',
        createdAt: now,
      },
      {
        id: 'starter-2',
        title: 'Complete a 25-minute bodyweight workout',
        description: 'Push-ups, squats, planks, and stretching with full effort.',
        category: 'physical',
        difficulty: 'medium',
        xpReward: DIFFICULTY_XP.medium,
        priority: 'medium',
        scheduledDate: today,
        scheduledTime: '17:30',
        durationMinutes: 25,
        status: 'pending',
        createdAt: now,
      },
      {
        id: 'starter-3',
        title: '45 minutes of distraction-free skill practice',
        description: 'Phone on silent; practice coding, language, or core career skill.',
        category: 'skills',
        difficulty: 'hard',
        xpReward: DIFFICULTY_XP.hard,
        priority: 'high',
        scheduledDate: today,
        scheduledTime: '20:00',
        durationMinutes: 45,
        status: 'pending',
        createdAt: now,
      },
    ];
  }

  return [
    {
      id: 'starter-1',
      title: 'قراءة 15 صفحة من كتاب تطوير أو تخصص',
      description: 'التركيز على استخلاص فكرة عملية واحدة على الأقل يمكنني تطبيقها اليوم.',
      category: 'academic',
      difficulty: 'medium',
      xpReward: DIFFICULTY_XP.medium,
      priority: 'high',
      scheduledDate: today,
      scheduledTime: '09:00',
      durationMinutes: 30,
      status: 'pending',
      createdAt: now,
    },
    {
      id: 'starter-2',
      title: 'تمرين رياضي منزلي لمدة 25 دقيقة',
      description: 'تمارين ضغط وسكوات وبلانك وإطالة بدون انقطاع.',
      category: 'physical',
      difficulty: 'medium',
      xpReward: DIFFICULTY_XP.medium,
      priority: 'medium',
      scheduledDate: today,
      scheduledTime: '17:30',
      durationMinutes: 25,
      status: 'pending',
      createdAt: now,
    },
    {
      id: 'starter-3',
      title: 'جلسة تعلم مهارة أساسية لمدة 45 دقيقة بلا مشتتات',
      description: 'وضع الهاتف بعيدًا والتركيز الكامل على تطبيق عملي لمهارتي المستهدفة.',
      category: 'skills',
      difficulty: 'hard',
      xpReward: DIFFICULTY_XP.hard,
      priority: 'high',
      scheduledDate: today,
      scheduledTime: '20:00',
      durationMinutes: 45,
      status: 'pending',
      createdAt: now,
    },
  ];
}

export function xpToGold(xp: number): number {
  return Math.max(5, Math.round(xp * 0.5));
}

export function createDefaultRewards(lang: Language) {
  const now = new Date().toISOString();
  if (lang === 'en') {
    return [
      {
        id: 'rew-1',
        title: '1 Hour of Guilt-Free Gaming or Series',
        description: 'Pure leisure time earned completely through verified effort.',
        costGold: 120,
        category: 'leisure' as const,
        createdAt: now,
      },
      {
        id: 'rew-2',
        title: 'Specialty Coffee or Favorite Snack',
        description: 'Treat yourself to your favorite drink or dessert.',
        costGold: 180,
        category: 'treat' as const,
        createdAt: now,
      },
      {
        id: 'rew-3',
        title: 'Movie Night / Relaxing Outing',
        description: 'Unwind completely after a productive week.',
        costGold: 320,
        category: 'rest' as const,
        createdAt: now,
      },
      {
        id: 'rew-4',
        title: 'Buy Something From My Wishlist',
        description: 'A real-world personal upgrade or gift for yourself.',
        costGold: 600,
        category: 'purchase' as const,
        createdAt: now,
      },
    ];
  }

  return [
    {
      id: 'rew-1',
      title: 'ساعة ترفيه أو ألعاب بلا تأنيب ضمير',
      description: 'وقت استمتاع خالص مستحق بعد إنجاز مهامك.',
      costGold: 120,
      category: 'leisure' as const,
      createdAt: now,
    },
    {
      id: 'rew-2',
      title: 'قهوة مميزة أو وجبة خفيفة مفضلة',
      description: 'كافئ نفسك بمشروبك أو حلواك المفضلة اليوم.',
      costGold: 180,
      category: 'treat' as const,
      createdAt: now,
    },
    {
      id: 'rew-3',
      title: 'سهرة فيلم أو نزهة مسائية هادئة',
      description: 'استراحة كاملة ومستحقة بعد أسبوع من الالتزام.',
      costGold: 320,
      category: 'rest' as const,
      createdAt: now,
    },
    {
      id: 'rew-4',
      title: 'شراء شيء أتمناه لنفسي',
      description: 'مكافأة واقعية كبيرة مقابل انضباطك واستمراريتك.',
      costGold: 600,
      category: 'purchase' as const,
      createdAt: now,
    },
  ];
}

export function createInitialSystemState(): SystemState {
  const defaultAttr = (): AttributeProgress => ({
    level: 1,
    xp: 0,
    totalXp: 0,
    completedCount: 0,
    allocatedPoints: 0,
  });

  return {
    player: {
      awakened: false,
      name: '',
      level: 1,
      currentXp: 0,
      totalXp: 0,
      gold: 120,
      rank: 'E',
      jobClass: 'none',
      abilityPoints: 5,
      equippedTitleId: 'awakened',
      unlockedTitleIds: ['awakened'],
      customTitles: [],
      dailyQuota: 3,
      dailyWorkHours: 8,
      soundEnabled: true,
      systemChallengesEnabled: true,
      notificationsEnabled: false,
      reminderLeadMinutes: 15,
      language: 'ar',
      realm: 'abyssal',
      attributes: {
        academic: defaultAttr(),
        physical: defaultAttr(),
        skills: defaultAttr(),
        discipline: defaultAttr(),
        perception: defaultAttr(),
      },
      joinedAt: new Date().toISOString(),
    },
    quests: [],
    focusSessions: [],
    activityByDate: {},
    systemChallengesByDate: {},
    roadmaps: [],
    inboxItems: [],
    dailyRitualsByDate: {},
    rewards: createDefaultRewards('ar'),
    rewardHistory: [],
    knowledgeNotes: [],
    protocolHabits: createDefaultProtocolHabits(),
    protocolLogsByDate: {},
    penaltyZone: {
      active: false,
      redemptionTaskAr: PENALTY_REDEMPTION_POOL[0].ar,
      redemptionTaskEn: PENALTY_REDEMPTION_POOL[0].en,
      survivedCount: 0,
    },
    inventory: createInitialInventory(),
    activeBuffs: {},
    jobChange: {
      unlocked: JOB_CHANGE_MIN_LEVEL <= 1,
      trialActive: false,
      chosenClass: 'none',
      questsDuringTrial: 0,
      focusDuringTrial: 0,
    },
    unlockedHiddenQuestIds: [],
    emergencyQuest: null,
    emergencyHistoryCount: 0,
    shadows: [],
    skills: {
      unlockedActiveSkills: [],
      skillBonusLevels: {},
      cooldownUntil: {},
    },
    lastCheckedDateKey: getLocalDateKey(),
  };
}
