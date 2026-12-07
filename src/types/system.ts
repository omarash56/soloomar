export type Language = 'ar' | 'en';

export type AttributeKey = 'academic' | 'physical' | 'skills' | 'discipline';

export type DifficultyKey = 'easy' | 'medium' | 'hard' | 'boss';

export type PriorityKey = 'low' | 'medium' | 'high';

export type RankKey = 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'S+' | 'SS' | 'SS+' | 'SSS';

export type NavSection =
  | 'status'
  | 'missions'
  | 'roadmap'
  | 'planner'
  | 'focus'
  | 'shop'
  | 'vault'
  | 'review'
  | 'titles'
  | 'settings';

export interface AttributeProgress {
  level: number;
  xp: number;
  totalXp: number;
  completedCount: number;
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

export interface TitleDefinition {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  requirementAr: string;
  requirementEn: string;
  accentColor: string;
  isEarnedFromQuest?: boolean;
  sourceQuestTitle?: string;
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

// Feature #4: Quick Capture Inbox
export interface QuickInboxItem {
  id: string;
  text: string;
  detectedDate?: string;
  detectedTime?: string;
  createdAt: string;
}

// Feature #6: Morning Briefing & Evening Shutdown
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
  type: 'level_up' | 'rank_up' | 'title_unlock' | 'challenge_arrival';
  previousLevel?: number;
  newLevel?: number;
  levelsGained?: number;
  previousRank?: RankKey;
  newRank?: RankKey;
  titleId?: string;
  customTitle?: TitleDefinition;
  xpAwarded?: number;
  sourceQuestTitle?: string;
  challengeId?: string;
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
}
