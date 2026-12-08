export type Language = 'ar' | 'en';

export type AttributeKey = 'academic' | 'physical' | 'skills' | 'discipline' | 'perception';

export type DifficultyKey = 'easy' | 'medium' | 'hard' | 'boss';

export type PriorityKey = 'low' | 'medium' | 'high';

export type RankKey = 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'S+' | 'SS' | 'SS+' | 'SSS';

export type NavSection =
  | 'status'
  | 'missions'
  | 'roadmap'
  | 'planner'
  | 'focus'
  | 'shadows'
  | 'skills'
  | 'shop'
  | 'vault'
  | 'review'
  | 'titles'
  | 'settings';

export type JobClassKey =
  | 'none'
  | 'shadow_monarch'
  | 'arcane_scholar'
  | 'iron_vanguard'
  | 'master_architect';

export type ShadowGrade = 'normal' | 'knight' | 'elite_knight' | 'general' | 'marshal';

export type InventoryItemId =
  | 'random_box'
  | 'blessed_box'
  | 'xp_potion'
  | 'gold_elixir'
  | 'status_recovery'
  | 'rune_stone';

export type SkillId =
  | 'sprint'
  | 'calm_mind'
  | 'hunter_sense'
  | 'perseverance'
  | 'shadow_exchange'
  | 'monarchs_domain'
  | 'rulers_authority'
  | 'stealth';

export type AmbientTrackId = 'off' | 'rain' | 'brown' | 'dungeon' | 'alpha';

export interface AttributeProgress {
  level: number;
  xp: number;
  totalXp: number;
  completedCount: number;
  allocatedPoints?: number;
}

export interface TrialRecord {
  question: string;
  answer: string;
  score: number;
  bonusPercent: number;
  verdictTitle: string;
  feedback: string;
  awardedXp: number;
  completedAt: string;
  earnedTitleId?: string;
  earnedTitleAr?: string;
  earnedTitleEn?: string;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  category: AttributeKey;
  difficulty: DifficultyKey;
  xpReward: number;
  priority: PriorityKey;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime?: string; // HH:MM
  durationMinutes: number;
  status: 'pending' | 'completed';
  createdAt: string;
  completedAt?: string;
  trialRecord?: TrialRecord;
  roadmapId?: string;
  shadowExtracted?: boolean;
}

export interface FocusSession {
  id: string;
  questId?: string;
  questTitle?: string;
  category: AttributeKey;
  durationMinutes: number;
  xpEarned: number;
  completedAt: string;
  dateKey: string; // YYYY-MM-DD
}

export interface DailyActivity {
  dateKey: string; // YYYY-MM-DD
  questsCompleted: number;
  focusMinutes: number;
  xpEarned: number;
}

export interface TitleBuff {
  xpBonusPercent?: number;
  goldBonusPercent?: number;
  category?: AttributeKey;
  focusXpBonusPercent?: number;
  labelAr: string;
  labelEn: string;
}

export interface TitleDefinition {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  requirementAr: string;
  requirementEn: string;
  accentColor: string;
  buff?: TitleBuff;
  isEarnedFromQuest?: boolean;
  sourceQuestTitle?: string;
  sourceCategory?: AttributeKey;
  unlockedAt?: string;
}

export type SystemChallengeStatus = 'pending_response' | 'accepted' | 'declined' | 'completed';

export interface SystemChallenge {
  id: string;
  templateId: string;
  dateKey: string; // YYYY-MM-DD
  slotIndex: number; // 1..4
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  category: AttributeKey;
  xpReward: number;
  rewardTitleAr: string;
  rewardTitleEn: string;
  status: SystemChallengeStatus;
  issuedAt: string;
  completedAt?: string;
}

export interface DailySystemChallengeLog {
  dateKey: string;
  issuedTemplateIds: string[];
  challenges: SystemChallenge[];
  lastIssuedAt?: string;
}

// Feature #1: Daily Repeating Protocol + Penalty Zone + Safe Rest Day
export interface DailyProtocolHabit {
  id: string;
  titleAr: string;
  titleEn: string;
  baseTarget: number;
  unitAr: string;
  unitEn: string;
  category: AttributeKey;
  autoScale: boolean;
}

export interface DailyProtocolLog {
  dateKey: string;
  completedHabitIds: string[];
  rewardClaimed: boolean;
  isSafeRestDay?: boolean;
}

export interface PenaltyZoneState {
  active: boolean;
  triggeredDateKey?: string;
  missedDateKey?: string;
  redemptionTaskAr: string;
  redemptionTaskEn: string;
  survivedCount: number;
}

// Feature #4: Inventory & Active Buffs
export type InventoryCounts = Record<InventoryItemId, number>;

export interface ActiveBuffsState {
  xpBoostUntil?: string; // ISO timestamp (+50% XP)
  goldBoostUntil?: string; // ISO timestamp (+50% Gold)
  monarchsDomainUntil?: string; // ISO timestamp (2x Shadow Army buffs)
  stealthShieldUntil?: string; // ISO timestamp (Penalty immunity)
}

export interface RandomBoxOutcome {
  boxType: 'random_box' | 'blessed_box';
  goldAwarded: number;
  xpAwarded: number;
  itemAwarded?: InventoryItemId;
  summaryAr: string;
  summaryEn: string;
}

// Feature #5: Job Change Quest
export interface JobChangeState {
  unlocked: boolean;
  trialActive: boolean;
  trialStartedAt?: string;
  completedAt?: string;
  chosenClass: JobClassKey;
  questsDuringTrial: number;
  focusDuringTrial: number;
}

// Feature #6: Hidden Quests & Emergency Quests
export interface EmergencyQuest {
  id: string;
  title: string;
  description: string;
  category: AttributeKey;
  durationMinutes: number;
  startedAt: string;
  expiresAt: string;
  xpReward: number;
  goldReward: number;
  status: 'active' | 'completed' | 'failed';
  completedAt?: string;
}

// Feature #7: Shadow Army ("ARISE")
export interface ShadowSoldier {
  id: string;
  name: string;
  originTitle: string;
  category: AttributeKey;
  grade: ShadowGrade;
  extractedAt: string;
}

// Feature #10: Active & Passive Skills
export interface SkillStateMap {
  unlockedActiveSkills: SkillId[];
  skillBonusLevels: Partial<Record<SkillId, number>>;
  cooldownUntil: Partial<Record<SkillId, string>>;
}

// Feature #2: AI Roadmap Architect
export interface RoadmapQuestDraft {
  id: string;
  title: string;
  description: string;
  category: AttributeKey;
  difficulty: DifficultyKey;
  priority: PriorityKey;
  durationMinutes: number;
  dayOffset: number;
  deployedQuestId?: string;
}

export interface RoadmapPhase {
  phaseLabel: string;
  phaseTitle: string;
  objective: string;
  quests: RoadmapQuestDraft[];
}

export interface SavedRoadmap {
  id: string;
  goal: string;
  roadmapTitle: string;
  summary: string;
  category: AttributeKey;
  timeframeWeeks: number;
  dailyMinutes: number;
  phases: RoadmapPhase[];
  createdAt: string;
}

// Feature #4 (existing): Quick Capture Inbox
export interface QuickInboxItem {
  id: string;
  text: string;
  detectedDate?: string;
  detectedTime?: string;
  createdAt: string;
}

// Feature #6 (existing): Morning Briefing & Evening Shutdown
export interface DailyRitualRecord {
  dateKey: string;
  top3QuestIds: string[];
  morningCompletedAt?: string;
  eveningCompletedAt?: string;
  lessonLearned?: string;
  proudWin?: string;
  rolledOverCount?: number;
}

// Feature #8: Real-World Reward Economy
export interface RealWorldReward {
  id: string;
  title: string;
  description: string;
  costGold: number;
  category: 'leisure' | 'treat' | 'rest' | 'purchase';
  createdAt: string;
}

export interface RewardRedemption {
  id: string;
  rewardId: string;
  rewardTitle: string;
  costGold: number;
  redeemedAt: string;
}

// Feature #9: Knowledge Vault (Second Brain)
export interface KnowledgeNote {
  id: string;
  title: string;
  content: string;
  category: AttributeKey;
  tags: string[];
  resourceUrl?: string;
  pinned: boolean;
  sourceType: 'manual' | 'trial' | 'inbox';
  sourceQuestTitle?: string;
  createdAt: string;
  updatedAt: string;
}

export type RealmTheme = 'abyssal' | 'ember' | 'void';

export interface PlayerProfile {
  awakened: boolean;
  name: string;
  level: number;
  currentXp: number;
  totalXp: number;
  gold: number;
  rank: RankKey;
  jobClass: JobClassKey;
  abilityPoints: number;
  equippedTitleId: string;
  unlockedTitleIds: string[];
  customTitles: TitleDefinition[];
  dailyQuota: number;
  dailyWorkHours: number;
  soundEnabled: boolean;
  systemChallengesEnabled: boolean;
  notificationsEnabled: boolean;
  reminderLeadMinutes: number;
  language: Language;
  realm: RealmTheme;
  attributes: Record<AttributeKey, AttributeProgress>;
  joinedAt: string;
}

export interface CelebrationEvent {
  id: string;
  type:
    | 'level_up'
    | 'rank_up'
    | 'title_unlock'
    | 'challenge_arrival'
    | 'hidden_quest'
    | 'job_change'
    | 'shadow_ready';
  previousLevel?: number;
  newLevel?: number;
  levelsGained?: number;
  abilityPointsGained?: number;
  previousRank?: RankKey;
  newRank?: RankKey;
  titleId?: string;
  customTitle?: TitleDefinition;
  xpAwarded?: number;
  goldAwarded?: number;
  sourceQuestTitle?: string;
  sourceQuestId?: string;
  sourceCategory?: AttributeKey;
  challengeId?: string;
  hiddenQuestId?: string;
  hiddenQuestNameAr?: string;
  hiddenQuestNameEn?: string;
  hiddenQuestDescAr?: string;
  hiddenQuestDescEn?: string;
  jobClass?: JobClassKey;
}

export interface SystemState {
  player: PlayerProfile;
  quests: Quest[];
  focusSessions: FocusSession[];
  activityByDate: Record<string, DailyActivity>;
  systemChallengesByDate: Record<string, DailySystemChallengeLog>;
  roadmaps: SavedRoadmap[];
  inboxItems: QuickInboxItem[];
  dailyRitualsByDate: Record<string, DailyRitualRecord>;
  rewards: RealWorldReward[];
  rewardHistory: RewardRedemption[];
  knowledgeNotes: KnowledgeNote[];
  // New Solo Leveling Season 1 & 2 Systems
  protocolHabits: DailyProtocolHabit[];
  protocolLogsByDate: Record<string, DailyProtocolLog>;
  penaltyZone: PenaltyZoneState;
  inventory: InventoryCounts;
  activeBuffs: ActiveBuffsState;
  jobChange: JobChangeState;
  unlockedHiddenQuestIds: string[];
  emergencyQuest: EmergencyQuest | null;
  emergencyHistoryCount: number;
  shadows: ShadowSoldier[];
  skills: SkillStateMap;
  lastCheckedDateKey?: string;
}
