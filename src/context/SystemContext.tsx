import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AttributeKey,
  CelebrationEvent,
  DailyRitualRecord,
  DailySystemChallengeLog,
  DifficultyKey,
  FocusSession,
  KnowledgeNote,
  Language,
  PriorityKey,
  Quest,
  QuickInboxItem,
  RealmTheme,
  RealWorldReward,
  RewardRedemption,
  SavedRoadmap,
  SystemChallenge,
  SystemState,
  TitleDefinition,
  TrialRecord,
} from '../types/system';
import {
  addDaysToDateKey,
  applyXpToPlayer,
  ATTRIBUTE_META,
  buildFallbackQuestTitle,
  createDefaultRewards,
  createInitialSystemState,
  createStarterQuests,
  DIFFICULTY_XP,
  evaluateUnlockedTitles,
  getLocalDateKey,
  getRankForLevel,
  getXpRequiredForLevel,
  MAX_LEVEL,
  xpToGold,
} from '../lib/progression';
import {
  DAILY_SYSTEM_CHALLENGE_LIMIT,
  pickNonRepeatingChallengeTemplate,
} from '../lib/systemChallenges';
import { playSystemSound } from '../lib/sound';

const STORAGE_KEY = 'the_system_player_state_v1';
const AUTO_FIRST_CHALLENGE_DWELL_MS = 18_000;
const AUTO_SUBSEQUENT_INTERVAL_MS = 2.5 * 60 * 60 * 1000; // 2.5 hours between automatic daily alerts (4/day)

interface QuestInput {
  title: string;
  description: string;
  category: AttributeKey;
  difficulty: DifficultyKey;
  xpReward: number;
  priority: PriorityKey;
  scheduledDate: string;
  scheduledTime?: string;
  durationMinutes: number;
  roadmapId?: string;
}

interface RewardInput {
  title: string;
  description: string;
  costGold: number;
  category: RealWorldReward['category'];
}

interface KnowledgeNoteInput {
  title: string;
  content: string;
  category: AttributeKey;
  tags: string[];
  resourceUrl?: string;
  pinned?: boolean;
  sourceType?: KnowledgeNote['sourceType'];
  sourceQuestTitle?: string;
}

interface SystemContextValue {
  state: SystemState;
  celebrationQueue: CelebrationEvent[];
  dismissCelebration: () => void;
  awakenPlayer: (name: string, includeStarters: boolean) => void;
  setLanguage: (lang: Language) => void;
  setRealm: (realm: RealmTheme) => void;
  toggleSound: () => void;
  toggleSystemChallenges: () => void;
  updatePlayerSettings: (updates: {
    name?: string;
    dailyQuota?: number;
    dailyWorkHours?: number;
    notificationsEnabled?: boolean;
    reminderLeadMinutes?: number;
  }) => void;
  addQuest: (input: QuestInput) => Quest;
  updateQuest: (id: string, updates: Partial<QuestInput>) => void;
  deleteQuest: (id: string) => void;
  completeQuestWithTrial: (questId: string, trial: TrialRecord, saveToVault?: boolean) => void;
  autoScheduleToday: () => number;
  completeFocusSession: (params: {
    durationMinutes: number;
    category: AttributeKey;
    questId?: string;
    questTitle?: string;
  }) => number;
  equipTitle: (titleId: string) => void;
  todayChallengeLog: DailySystemChallengeLog;
  triggerSystemChallenge: () => SystemChallenge | null;
  respondToSystemChallenge: (challengeId: string, accept: boolean) => void;
  completeSystemChallenge: (challengeId: string) => void;
  // Feature #2: AI Roadmap Architect
  saveRoadmap: (roadmap: SavedRoadmap) => void;
  deleteRoadmap: (roadmapId: string) => void;
  deployRoadmapQuests: (roadmapId: string, draftIds: string[]) => number;
  // Feature #4: Quick Capture Inbox
  addInboxItem: (text: string, detectedDate?: string, detectedTime?: string) => QuickInboxItem;
  deleteInboxItem: (id: string) => void;
  convertInboxToQuest: (
    id: string,
    overrides?: { category?: AttributeKey; difficulty?: DifficultyKey; scheduledDate?: string; scheduledTime?: string }
  ) => Quest | null;
  convertInboxToNote: (id: string, category?: AttributeKey) => KnowledgeNote | null;
  // Feature #6: Daily Rituals
  todayRitual: DailyRitualRecord;
  completeMorningBriefing: (top3QuestIds: string[]) => number;
  completeEveningShutdown: (params: {
    lessonLearned: string;
    proudWin: string;
    rolloverUnfinished: boolean;
  }) => { rolledOver: number; goldEarned: number };
  // Feature #8: Real-World Reward Economy
  addReward: (input: RewardInput) => RealWorldReward;
  updateReward: (id: string, updates: Partial<RewardInput>) => void;
  deleteReward: (id: string) => void;
  redeemReward: (rewardId: string) => boolean;
  // Feature #9: Knowledge Vault
  addKnowledgeNote: (input: KnowledgeNoteInput) => KnowledgeNote;
  updateKnowledgeNote: (id: string, updates: Partial<KnowledgeNoteInput>) => void;
  deleteKnowledgeNote: (id: string) => void;
  togglePinKnowledgeNote: (id: string) => void;
  exportStateJson: () => string;
  importStateJson: (raw: string) => boolean;
  resetAllData: () => void;
}

const SystemContext = createContext<SystemContextValue | null>(null);

function hydrateState(parsed: Partial<SystemState>): SystemState {
  const fallback = createInitialSystemState();
  if (!parsed || !parsed.player) return fallback;

  const rawLevel = typeof parsed.player.level === 'number' ? Math.floor(parsed.player.level) : 1;
  const mergedLevel = Math.max(1, Math.min(MAX_LEVEL, rawLevel));
  const mergedLang: Language = parsed.player.language === 'en' ? 'en' : 'ar';

  return {
    player: {
      ...fallback.player,
      ...parsed.player,
      level: mergedLevel,
      currentXp:
        mergedLevel >= MAX_LEVEL
          ? getXpRequiredForLevel(MAX_LEVEL)
          : Math.max(0, typeof parsed.player.currentXp === 'number' ? parsed.player.currentXp : 0),
      rank: getRankForLevel(mergedLevel),
      gold:
        typeof parsed.player.gold === 'number'
          ? Math.max(0, Math.round(parsed.player.gold))
          : Math.max(50, xpToGold(parsed.player.totalXp ?? 0)),
      dailyWorkHours:
        typeof parsed.player.dailyWorkHours === 'number'
          ? Math.max(1, Math.min(18, parsed.player.dailyWorkHours))
          : 8,
      notificationsEnabled: Boolean(parsed.player.notificationsEnabled),
      reminderLeadMinutes:
        typeof parsed.player.reminderLeadMinutes === 'number'
          ? parsed.player.reminderLeadMinutes
          : 15,
      customTitles: Array.isArray(parsed.player.customTitles) ? parsed.player.customTitles : [],
      systemChallengesEnabled:
        typeof parsed.player.systemChallengesEnabled === 'boolean'
          ? parsed.player.systemChallengesEnabled
          : true,
      realm:
        parsed.player.realm === 'abyssal' ||
        parsed.player.realm === 'ember' ||
        parsed.player.realm === 'void'
          ? parsed.player.realm
          : 'abyssal',
      attributes: {
        ...fallback.player.attributes,
        ...(parsed.player.attributes ?? {}),
      },
    },
    quests: Array.isArray(parsed.quests) ? parsed.quests : [],
    focusSessions: Array.isArray(parsed.focusSessions) ? parsed.focusSessions : [],
    activityByDate:
      parsed.activityByDate && typeof parsed.activityByDate === 'object'
        ? parsed.activityByDate
        : {},
    systemChallengesByDate:
      parsed.systemChallengesByDate && typeof parsed.systemChallengesByDate === 'object'
        ? parsed.systemChallengesByDate
        : {},
    roadmaps: Array.isArray(parsed.roadmaps) ? parsed.roadmaps : [],
    inboxItems: Array.isArray(parsed.inboxItems) ? parsed.inboxItems : [],
    dailyRitualsByDate:
      parsed.dailyRitualsByDate && typeof parsed.dailyRitualsByDate === 'object'
        ? parsed.dailyRitualsByDate
        : {},
    rewards: Array.isArray(parsed.rewards) ? parsed.rewards : createDefaultRewards(mergedLang),
    rewardHistory: Array.isArray(parsed.rewardHistory) ? parsed.rewardHistory : [],
    knowledgeNotes: Array.isArray(parsed.knowledgeNotes) ? parsed.knowledgeNotes : [],
  };
}

function loadInitialState(): SystemState {
  if (typeof window === 'undefined') return createInitialSystemState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSystemState();
    const parsed = JSON.parse(raw) as Partial<SystemState>;
    return hydrateState(parsed);
  } catch {
    return createInitialSystemState();
  }
}

export function SystemProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SystemState>(loadInitialState);
  const [celebrationQueue, setCelebrationQueue] = useState<CelebrationEvent[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  // Sync HTML lang, dir & realm atmospheric attributes
  useEffect(() => {
    const lang = state.player.language;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [state.player.language]);

  useEffect(() => {
    document.documentElement.dataset.realm = state.player.realm;
  }, [state.player.realm]);

  const dismissCelebration = useCallback(() => {
    setCelebrationQueue((prev) => prev.slice(1));
  }, []);

  const triggerSystemChallenge = useCallback((): SystemChallenge | null => {
    const todayKey = getLocalDateKey();
    const snapshot = stateRef.current;
    const currentLog: DailySystemChallengeLog = snapshot.systemChallengesByDate[todayKey] ?? {
      dateKey: todayKey,
      issuedTemplateIds: [],
      challenges: [],
    };

    if (currentLog.issuedTemplateIds.length >= DAILY_SYSTEM_CHALLENGE_LIMIT) {
      return null;
    }

    const template = pickNonRepeatingChallengeTemplate(currentLog.issuedTemplateIds);
    if (!template) return null;

    const nowIso = new Date().toISOString();
    const newChallenge: SystemChallenge = {
      id: `sys-ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      templateId: template.id,
      dateKey: todayKey,
      slotIndex: currentLog.issuedTemplateIds.length + 1,
      titleAr: template.titleAr,
      titleEn: template.titleEn,
      descriptionAr: template.descriptionAr,
      descriptionEn: template.descriptionEn,
      category: template.category,
      xpReward: template.xpReward,
      rewardTitleAr: template.rewardTitleAr,
      rewardTitleEn: template.rewardTitleEn,
      status: 'pending_response',
      issuedAt: nowIso,
    };

    setState((prev) => {
      const log: DailySystemChallengeLog = prev.systemChallengesByDate[todayKey] ?? {
        dateKey: todayKey,
        issuedTemplateIds: [],
        challenges: [],
      };
      // Guard against concurrent duplicate issue
      if (
        log.issuedTemplateIds.length >= DAILY_SYSTEM_CHALLENGE_LIMIT ||
        log.issuedTemplateIds.includes(template.id)
      ) {
        return prev;
      }

      return {
        ...prev,
        systemChallengesByDate: {
          ...prev.systemChallengesByDate,
          [todayKey]: {
            dateKey: todayKey,
            issuedTemplateIds: [...log.issuedTemplateIds, template.id],
            challenges: [newChallenge, ...log.challenges],
            lastIssuedAt: nowIso,
          },
        },
      };
    });

    playSystemSound('notify', snapshot.player.soundEnabled);
    setCelebrationQueue((prev) => [
      ...prev,
      {
        id: `evt-ch-${newChallenge.id}`,
        type: 'challenge_arrival',
        challengeId: newChallenge.id,
      },
    ]);

    return newChallenge;
  }, []);

  // Periodic automatic random daily challenge dispatcher (up to 4 unique challenges/day)
  useEffect(() => {
    if (!state.player.awakened || !state.player.systemChallengesEnabled) return;

    const checkAndDispatch = () => {
      const todayKey = getLocalDateKey();
      const log = stateRef.current.systemChallengesByDate[todayKey];
      const issuedCount = log?.issuedTemplateIds.length ?? 0;

      if (issuedCount >= DAILY_SYSTEM_CHALLENGE_LIMIT) return;

      // Don't stack multiple unresponded challenge popups
      const hasUnanswered = log?.challenges.some((c) => c.status === 'pending_response');
      if (hasUnanswered) return;

      if (issuedCount === 0) {
        triggerSystemChallenge();
        return;
      }

      if (log?.lastIssuedAt) {
        const elapsed = Date.now() - new Date(log.lastIssuedAt).getTime();
        if (elapsed >= AUTO_SUBSEQUENT_INTERVAL_MS) {
          triggerSystemChallenge();
        }
      }
    };

    // Wait natural dwell time before first automatic challenge popup
    const initialTimer = window.setTimeout(checkAndDispatch, AUTO_FIRST_CHALLENGE_DWELL_MS);
    const interval = window.setInterval(checkAndDispatch, 60_000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [state.player.awakened, state.player.systemChallengesEnabled, triggerSystemChallenge]);

  const respondToSystemChallenge = useCallback((challengeId: string, accept: boolean) => {
    const todayKey = getLocalDateKey();
    setState((prev) => {
      const log = prev.systemChallengesByDate[todayKey];
      if (!log) return prev;
      return {
        ...prev,
        systemChallengesByDate: {
          ...prev.systemChallengesByDate,
          [todayKey]: {
            ...log,
            challenges: log.challenges.map((c) =>
              c.id === challengeId ? { ...c, status: accept ? 'accepted' : 'declined' } : c
            ),
          },
        },
      };
    });
    if (accept) {
      playSystemSound('awaken', stateRef.current.player.soundEnabled);
    }
    setCelebrationQueue((prev) =>
      prev.filter((evt) => !(evt.type === 'challenge_arrival' && evt.challengeId === challengeId))
    );
  }, []);

  const completeSystemChallenge = useCallback((challengeId: string) => {
    const todayKey = getLocalDateKey();
    const newEvents: CelebrationEvent[] = [];

    setState((prev) => {
      const log = prev.systemChallengesByDate[todayKey];
      if (!log) return prev;
      const target = log.challenges.find((c) => c.id === challengeId);
      if (!target || target.status === 'completed') return prev;

      const completedAt = new Date().toISOString();
      const updatedLog: DailySystemChallengeLog = {
        ...log,
        challenges: log.challenges.map((c) =>
          c.id === challengeId ? { ...c, status: 'completed', completedAt } : c
        ),
      };

      const { updatedPlayer, leveledUp, rankedUp, previousLevel, previousRank } = applyXpToPlayer(
        prev.player,
        target.xpReward,
        target.category,
        true
      );

      const prevDay = prev.activityByDate[todayKey] ?? {
        dateKey: todayKey,
        questsCompleted: 0,
        focusMinutes: 0,
        xpEarned: 0,
      };

      const updatedActivityByDate = {
        ...prev.activityByDate,
        [todayKey]: {
          ...prevDay,
          questsCompleted: prevDay.questsCompleted + 1,
          xpEarned: prevDay.xpEarned + target.xpReward,
        },
      };

      // Forge the reward mastery title for completing this System challenge
      const customTitleId = `earned-ch-${target.templateId}-${Date.now()}`;
      const existingMatching = updatedPlayer.customTitles.find(
        (t) => t.nameAr === target.rewardTitleAr && t.nameEn === target.rewardTitleEn
      );
      const earnedTitle: TitleDefinition = existingMatching ?? {
        id: customTitleId,
        nameAr: target.rewardTitleAr,
        nameEn: target.rewardTitleEn,
        descriptionAr: `تم اكتساب هذا اللقب بعد إتقان تحدي النظام: «${target.titleAr}».`,
        descriptionEn: `Earned by mastering the System challenge: "${target.titleEn}".`,
        requirementAr: `إتقان تحدي النظام (${target.titleAr})`,
        requirementEn: `Mastered System Challenge (${target.titleEn})`,
        accentColor: ATTRIBUTE_META[target.category].color,
        isEarnedFromQuest: true,
        sourceQuestTitle: prev.player.language === 'ar' ? target.titleAr : target.titleEn,
        unlockedAt: completedAt,
      };

      const nextCustomTitles = existingMatching
        ? updatedPlayer.customTitles
        : [earnedTitle, ...updatedPlayer.customTitles];

      const prevTitles = new Set(updatedPlayer.unlockedTitleIds);
      const milestoneTitles = evaluateUnlockedTitles(
        updatedPlayer,
        prev.quests,
        prev.focusSessions,
        updatedActivityByDate
      );
      const allUnlockedSet = new Set([...milestoneTitles, earnedTitle.id]);
      const newlyUnlockedMilestones = milestoneTitles.filter((t) => !prevTitles.has(t));

      if (leveledUp) {
        newEvents.push({
          id: `evt-chlv-${Date.now()}`,
          type: 'level_up',
          previousLevel,
          newLevel: updatedPlayer.level,
          levelsGained: updatedPlayer.level - previousLevel,
          xpAwarded: target.xpReward,
        });
      }
      if (rankedUp) {
        newEvents.push({
          id: `evt-chrk-${Date.now() + 1}`,
          type: 'rank_up',
          previousRank,
          newRank: updatedPlayer.rank,
        });
      }

      newEvents.push({
        id: `evt-chtt-${earnedTitle.id}-${Date.now() + 2}`,
        type: 'title_unlock',
        titleId: earnedTitle.id,
        customTitle: earnedTitle,
        sourceQuestTitle: prev.player.language === 'ar' ? target.titleAr : target.titleEn,
      });

      for (const titleId of newlyUnlockedMilestones) {
        newEvents.push({
          id: `evt-chms-${titleId}-${Date.now() + 3}`,
          type: 'title_unlock',
          titleId,
        });
      }

      if (leveledUp || rankedUp) {
        playSystemSound('level_up', prev.player.soundEnabled);
      } else {
        playSystemSound('pass', prev.player.soundEnabled);
      }

      const goldEarned = xpToGold(target.xpReward);

      return {
        ...prev,
        player: {
          ...updatedPlayer,
          gold: updatedPlayer.gold + goldEarned,
          customTitles: nextCustomTitles,
          unlockedTitleIds: Array.from(allUnlockedSet),
        },
        activityByDate: updatedActivityByDate,
        systemChallengesByDate: {
          ...prev.systemChallengesByDate,
          [todayKey]: updatedLog,
        },
      };
    });

    if (newEvents.length > 0) {
      setCelebrationQueue((q) => [...q, ...newEvents]);
    }
  }, []);

  const awakenPlayer = (name: string, includeStarters: boolean) => {
    const trimmed = name.trim();
    setState((prev) => {
      const lang = prev.player.language;
      const finalName = trimmed || (lang === 'ar' ? 'اللاعب' : 'Player');
      const starters =
        includeStarters && prev.quests.length === 0 ? createStarterQuests(lang) : prev.quests;
      playSystemSound('awaken', prev.player.soundEnabled);
      return {
        ...prev,
        player: {
          ...prev.player,
          awakened: true,
          name: finalName,
          joinedAt: new Date().toISOString(),
        },
        quests: starters,
      };
    });
  };

  const setLanguage = (lang: Language) => {
    setState((prev) => ({
      ...prev,
      player: { ...prev.player, language: lang },
    }));
  };

  const setRealm = (realm: RealmTheme) => {
    setState((prev) => {
      playSystemSound('select', prev.player.soundEnabled);
      return {
        ...prev,
        player: { ...prev.player, realm },
      };
    });
  };

  const toggleSound = () => {
    setState((prev) => ({
      ...prev,
      player: { ...prev.player, soundEnabled: !prev.player.soundEnabled },
    }));
  };

  const toggleSystemChallenges = () => {
    setState((prev) => ({
      ...prev,
      player: {
        ...prev.player,
        systemChallengesEnabled: !prev.player.systemChallengesEnabled,
      },
    }));
  };

  const updatePlayerSettings = (updates: {
    name?: string;
    dailyQuota?: number;
    dailyWorkHours?: number;
    notificationsEnabled?: boolean;
    reminderLeadMinutes?: number;
  }) => {
    setState((prev) => ({
      ...prev,
      player: {
        ...prev.player,
        ...(updates.name !== undefined && updates.name.trim() ? { name: updates.name.trim() } : {}),
        ...(updates.dailyQuota !== undefined
          ? { dailyQuota: Math.max(1, Math.min(20, Math.round(updates.dailyQuota))) }
          : {}),
        ...(updates.dailyWorkHours !== undefined
          ? { dailyWorkHours: Math.max(1, Math.min(18, Math.round(updates.dailyWorkHours))) }
          : {}),
        ...(updates.notificationsEnabled !== undefined
          ? { notificationsEnabled: updates.notificationsEnabled }
          : {}),
        ...(updates.reminderLeadMinutes !== undefined
          ? { reminderLeadMinutes: Math.max(0, Math.min(120, Math.round(updates.reminderLeadMinutes))) }
          : {}),
      },
    }));
  };

  const addQuest = (input: QuestInput): Quest => {
    const newQuest: Quest = {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      difficulty: input.difficulty,
      xpReward: Math.max(10, Math.min(1000, Math.round(input.xpReward))),
      priority: input.priority,
      scheduledDate: input.scheduledDate || getLocalDateKey(),
      scheduledTime: input.scheduledTime || undefined,
      durationMinutes: Math.max(5, Math.min(300, Math.round(input.durationMinutes || 30))),
      status: 'pending',
      createdAt: new Date().toISOString(),
      roadmapId: input.roadmapId,
    };
    setState((prev) => ({
      ...prev,
      quests: [newQuest, ...prev.quests],
    }));
    return newQuest;
  };

  const updateQuest = (id: string, updates: Partial<QuestInput>) => {
    setState((prev) => ({
      ...prev,
      quests: prev.quests.map((q) =>
        q.id === id
          ? {
              ...q,
              ...updates,
              title: updates.title !== undefined ? updates.title.trim() : q.title,
              description:
                updates.description !== undefined ? updates.description.trim() : q.description,
            }
          : q
      ),
    }));
  };

  const deleteQuest = (id: string) => {
    setState((prev) => ({
      ...prev,
      quests: prev.quests.filter((q) => q.id !== id),
    }));
  };

  const completeQuestWithTrial = (questId: string, trial: TrialRecord, saveToVault = false) => {
    const newEvents: CelebrationEvent[] = [];

    setState((prev) => {
      const target = prev.quests.find((q) => q.id === questId);
      if (!target || target.status === 'completed') return prev;

      const todayKey = getLocalDateKey();
      const completedAt = new Date().toISOString();

      // Always forge a bespoke title earned upon completing & mastering this quest
      const fallbackTitle = buildFallbackQuestTitle(target.title, target.category, trial.score);
      const earnedTitleAr = trial.earnedTitleAr?.trim() || fallbackTitle.nameAr;
      const earnedTitleEn = trial.earnedTitleEn?.trim() || fallbackTitle.nameEn;
      const earnedTitleId = `earned-q-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

      const existingTitle = prev.player.customTitles.find(
        (t) => t.nameAr === earnedTitleAr && t.nameEn === earnedTitleEn
      );

      const questTitleDef: TitleDefinition = existingTitle ?? {
        id: earnedTitleId,
        nameAr: earnedTitleAr,
        nameEn: earnedTitleEn,
        descriptionAr: `لقب مُكتسب بعد إنجاز وإتقان مهمة «${target.title}» بدرجة تحقق ${trial.score}/100.`,
        descriptionEn: `Earned upon mastering "${target.title}" with a verification score of ${trial.score}/100.`,
        requirementAr: `إتقان المهمة: ${target.title}`,
        requirementEn: `Mastered Quest: ${target.title}`,
        accentColor: trial.score >= 90 ? '#4ADE80' : ATTRIBUTE_META[target.category].color,
        isEarnedFromQuest: true,
        sourceQuestTitle: target.title,
        unlockedAt: completedAt,
      };

      const enrichedTrial: TrialRecord = {
        ...trial,
        earnedTitleId: questTitleDef.id,
        earnedTitleAr: questTitleDef.nameAr,
        earnedTitleEn: questTitleDef.nameEn,
      };

      const updatedQuests: Quest[] = prev.quests.map((q) =>
        q.id === questId
          ? {
              ...q,
              status: 'completed',
              completedAt,
              trialRecord: enrichedTrial,
            }
          : q
      );

      const { updatedPlayer, leveledUp, rankedUp, previousLevel, previousRank } = applyXpToPlayer(
        prev.player,
        trial.awardedXp,
        target.category,
        true
      );

      const prevDay = prev.activityByDate[todayKey] ?? {
        dateKey: todayKey,
        questsCompleted: 0,
        focusMinutes: 0,
        xpEarned: 0,
      };

      const updatedActivityByDate = {
        ...prev.activityByDate,
        [todayKey]: {
          ...prevDay,
          questsCompleted: prevDay.questsCompleted + 1,
          xpEarned: prevDay.xpEarned + trial.awardedXp,
        },
      };

      const nextCustomTitles = existingTitle
        ? updatedPlayer.customTitles
        : [questTitleDef, ...updatedPlayer.customTitles];

      const prevTitles = new Set(updatedPlayer.unlockedTitleIds);
      const nextMilestoneTitles = evaluateUnlockedTitles(
        updatedPlayer,
        updatedQuests,
        prev.focusSessions,
        updatedActivityByDate
      );
      const newlyUnlockedMilestones = nextMilestoneTitles.filter((t) => !prevTitles.has(t));
      const allUnlockedIds = Array.from(new Set([...nextMilestoneTitles, questTitleDef.id]));

      if (leveledUp) {
        newEvents.push({
          id: `evt-lv-${Date.now()}`,
          type: 'level_up',
          previousLevel,
          newLevel: updatedPlayer.level,
          levelsGained: updatedPlayer.level - previousLevel,
          xpAwarded: trial.awardedXp,
        });
      }
      if (rankedUp) {
        newEvents.push({
          id: `evt-rk-${Date.now() + 1}`,
          type: 'rank_up',
          previousRank,
          newRank: updatedPlayer.rank,
        });
      }

      newEvents.push({
        id: `evt-qt-${questTitleDef.id}-${Date.now() + 2}`,
        type: 'title_unlock',
        titleId: questTitleDef.id,
        customTitle: questTitleDef,
        sourceQuestTitle: target.title,
      });

      for (const titleId of newlyUnlockedMilestones) {
        newEvents.push({
          id: `evt-tt-${titleId}-${Date.now() + 3}`,
          type: 'title_unlock',
          titleId,
        });
      }

      if (leveledUp || rankedUp) {
        playSystemSound('level_up', prev.player.soundEnabled);
      } else {
        playSystemSound('pass', prev.player.soundEnabled);
      }

      const goldEarned = xpToGold(trial.awardedXp);

      const nextNotes = saveToVault
        ? [
            {
              id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              title: target.title,
              content: `${trial.question}\n\n${trial.answer}`,
              category: target.category,
              tags: [target.category, 'trial'],
              pinned: false,
              sourceType: 'trial' as const,
              sourceQuestTitle: target.title,
              createdAt: completedAt,
              updatedAt: completedAt,
            },
            ...prev.knowledgeNotes,
          ]
        : prev.knowledgeNotes;

      return {
        ...prev,
        player: {
          ...updatedPlayer,
          gold: updatedPlayer.gold + goldEarned,
          customTitles: nextCustomTitles,
          unlockedTitleIds: allUnlockedIds,
        },
        quests: updatedQuests,
        activityByDate: updatedActivityByDate,
        knowledgeNotes: nextNotes,
      };
    });

    if (newEvents.length > 0) {
      setCelebrationQueue((q) => [...q, ...newEvents]);
    }
  };

  const autoScheduleToday = (): number => {
    const todayKey = getLocalDateKey();
    const candidateSlots = [
      '08:00',
      '09:30',
      '11:00',
      '13:30',
      '15:00',
      '16:30',
      '18:00',
      '19:30',
      '21:00',
    ];
    let scheduledCount = 0;

    setState((prev) => {
      const taken = new Set(
        prev.quests
          .filter((q) => q.scheduledDate === todayKey && q.scheduledTime)
          .map((q) => q.scheduledTime as string)
      );
      const available = candidateSlots.filter((s) => !taken.has(s));

      const updated = prev.quests.map((q) => {
        if (
          q.status === 'pending' &&
          q.scheduledDate === todayKey &&
          !q.scheduledTime &&
          available.length > 0
        ) {
          scheduledCount += 1;
          const slot = available.shift();
          return { ...q, scheduledTime: slot };
        }
        return q;
      });

      return { ...prev, quests: updated };
    });

    return scheduledCount;
  };

  const completeFocusSession = (params: {
    durationMinutes: number;
    category: AttributeKey;
    questId?: string;
    questTitle?: string;
  }): number => {
    const mins = Math.max(1, Math.round(params.durationMinutes));
    const xpEarned = mins * 2;
    const newEvents: CelebrationEvent[] = [];

    setState((prev) => {
      const todayKey = getLocalDateKey();
      const session: FocusSession = {
        id: `fs-${Date.now()}`,
        questId: params.questId,
        questTitle: params.questTitle,
        category: params.category,
        durationMinutes: mins,
        xpEarned,
        completedAt: new Date().toISOString(),
        dateKey: todayKey,
      };

      const updatedSessions = [session, ...prev.focusSessions];
      const { updatedPlayer, leveledUp, rankedUp, previousLevel, previousRank } = applyXpToPlayer(
        prev.player,
        xpEarned,
        params.category,
        false
      );

      const prevDay = prev.activityByDate[todayKey] ?? {
        dateKey: todayKey,
        questsCompleted: 0,
        focusMinutes: 0,
        xpEarned: 0,
      };

      const updatedActivityByDate = {
        ...prev.activityByDate,
        [todayKey]: {
          ...prevDay,
          focusMinutes: prevDay.focusMinutes + mins,
          xpEarned: prevDay.xpEarned + xpEarned,
        },
      };

      const prevTitles = new Set(updatedPlayer.unlockedTitleIds);
      const nextTitles = evaluateUnlockedTitles(
        updatedPlayer,
        prev.quests,
        updatedSessions,
        updatedActivityByDate
      );
      const newlyUnlocked = nextTitles.filter((t) => !prevTitles.has(t));

      if (leveledUp) {
        newEvents.push({
          id: `evt-flv-${Date.now()}`,
          type: 'level_up',
          previousLevel,
          newLevel: updatedPlayer.level,
          levelsGained: updatedPlayer.level - previousLevel,
          xpAwarded: xpEarned,
        });
      }
      if (rankedUp) {
        newEvents.push({
          id: `evt-frk-${Date.now() + 1}`,
          type: 'rank_up',
          previousRank,
          newRank: updatedPlayer.rank,
        });
      }
      for (const titleId of newlyUnlocked) {
        newEvents.push({
          id: `evt-ftt-${titleId}-${Date.now() + 2}`,
          type: 'title_unlock',
          titleId,
        });
      }

      if (leveledUp || rankedUp) {
        playSystemSound('level_up', prev.player.soundEnabled);
      } else {
        playSystemSound('focus_done', prev.player.soundEnabled);
      }

      const goldEarned = xpToGold(xpEarned);

      return {
        ...prev,
        player: {
          ...updatedPlayer,
          gold: updatedPlayer.gold + goldEarned,
          unlockedTitleIds: nextTitles,
        },
        focusSessions: updatedSessions,
        activityByDate: updatedActivityByDate,
      };
    });

    if (newEvents.length > 0) {
      setCelebrationQueue((q) => [...q, ...newEvents]);
    }

    return xpEarned;
  };

  const equipTitle = (titleId: string) => {
    setState((prev) => {
      if (!prev.player.unlockedTitleIds.includes(titleId)) return prev;
      return {
        ...prev,
        player: { ...prev.player, equippedTitleId: titleId },
      };
    });
  };

  // Feature #2: AI Roadmap Architect
  const saveRoadmap = (roadmap: SavedRoadmap) => {
    setState((prev) => ({
      ...prev,
      roadmaps: [roadmap, ...prev.roadmaps],
    }));
  };

  const deleteRoadmap = (roadmapId: string) => {
    setState((prev) => ({
      ...prev,
      roadmaps: prev.roadmaps.filter((r) => r.id !== roadmapId),
    }));
  };

  const deployRoadmapQuests = (roadmapId: string, draftIds: string[]): number => {
    const idSet = new Set(draftIds);
    const today = getLocalDateKey();
    const nowIso = new Date().toISOString();
    let count = 0;

    setState((prev) => {
      const target = prev.roadmaps.find((r) => r.id === roadmapId);
      if (!target) return prev;

      const createdQuests: Quest[] = [];
      const updatedPhases = target.phases.map((phase) => ({
        ...phase,
        quests: phase.quests.map((draft) => {
          if (!idSet.has(draft.id) || draft.deployedQuestId) return draft;
          const questId = `q-rm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${count}`;
          count += 1;
          createdQuests.push({
            id: questId,
            title: draft.title,
            description: draft.description,
            category: draft.category,
            difficulty: draft.difficulty,
            xpReward: DIFFICULTY_XP[draft.difficulty] ?? 60,
            priority: draft.priority,
            scheduledDate: addDaysToDateKey(today, Math.max(0, draft.dayOffset)),
            durationMinutes: draft.durationMinutes,
            status: 'pending',
            createdAt: nowIso,
            roadmapId,
          });
          return { ...draft, deployedQuestId: questId };
        }),
      }));

      if (createdQuests.length === 0) return prev;
      playSystemSound('pass', prev.player.soundEnabled);

      return {
        ...prev,
        quests: [...createdQuests, ...prev.quests],
        roadmaps: prev.roadmaps.map((r) =>
          r.id === roadmapId ? { ...r, phases: updatedPhases } : r
        ),
      };
    });

    return count;
  };

  // Feature #4: Quick Capture Inbox
  const addInboxItem = (
    text: string,
    detectedDate?: string,
    detectedTime?: string
  ): QuickInboxItem => {
    const item: QuickInboxItem = {
      id: `inb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: text.trim(),
      detectedDate,
      detectedTime,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      inboxItems: [item, ...prev.inboxItems],
    }));
    playSystemSound('select', stateRef.current.player.soundEnabled);
    return item;
  };

  const deleteInboxItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      inboxItems: prev.inboxItems.filter((item) => item.id !== id),
    }));
  };

  const convertInboxToQuest = (
    id: string,
    overrides?: {
      category?: AttributeKey;
      difficulty?: DifficultyKey;
      scheduledDate?: string;
      scheduledTime?: string;
    }
  ): Quest | null => {
    const target = stateRef.current.inboxItems.find((item) => item.id === id);
    if (!target) return null;

    const difficulty: DifficultyKey = overrides?.difficulty ?? 'medium';
    const newQuest: Quest = {
      id: `q-inb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: target.text.slice(0, 140),
      description: '',
      category: overrides?.category ?? 'discipline',
      difficulty,
      xpReward: DIFFICULTY_XP[difficulty],
      priority: 'medium',
      scheduledDate: overrides?.scheduledDate || target.detectedDate || getLocalDateKey(),
      scheduledTime: overrides?.scheduledTime || target.detectedTime,
      durationMinutes: 30,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      quests: [newQuest, ...prev.quests],
      inboxItems: prev.inboxItems.filter((item) => item.id !== id),
    }));
    playSystemSound('pass', stateRef.current.player.soundEnabled);
    return newQuest;
  };

  const convertInboxToNote = (id: string, category: AttributeKey = 'academic'): KnowledgeNote | null => {
    const target = stateRef.current.inboxItems.find((item) => item.id === id);
    if (!target) return null;
    const nowIso = new Date().toISOString();
    const note: KnowledgeNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: target.text.slice(0, 80),
      content: target.text,
      category,
      tags: ['inbox'],
      pinned: false,
      sourceType: 'inbox',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      knowledgeNotes: [note, ...prev.knowledgeNotes],
      inboxItems: prev.inboxItems.filter((item) => item.id !== id),
    }));
    playSystemSound('select', stateRef.current.player.soundEnabled);
    return note;
  };

  // Feature #6: Morning Briefing & Evening Shutdown
  const completeMorningBriefing = (top3QuestIds: string[]): number => {
    const today = getLocalDateKey();
    const existing = stateRef.current.dailyRitualsByDate[today];
    const goldEarned = existing?.morningCompletedAt ? 0 : 20;

    setState((prev) => {
      const prevRec = prev.dailyRitualsByDate[today] ?? {
        dateKey: today,
        top3QuestIds: [],
      };
      return {
        ...prev,
        player: {
          ...prev.player,
          gold: prev.player.gold + goldEarned,
        },
        dailyRitualsByDate: {
          ...prev.dailyRitualsByDate,
          [today]: {
            ...prevRec,
            top3QuestIds: top3QuestIds.slice(0, 3),
            morningCompletedAt: prevRec.morningCompletedAt ?? new Date().toISOString(),
          },
        },
      };
    });
    playSystemSound('pass', stateRef.current.player.soundEnabled);
    return goldEarned;
  };

  const completeEveningShutdown = (params: {
    lessonLearned: string;
    proudWin: string;
    rolloverUnfinished: boolean;
  }): { rolledOver: number; goldEarned: number } => {
    const today = getLocalDateKey();
    const tomorrow = addDaysToDateKey(today, 1);
    const existing = stateRef.current.dailyRitualsByDate[today];
    const goldEarned = existing?.eveningCompletedAt ? 0 : 25;
    let rolledOver = 0;

    setState((prev) => {
      const updatedQuests = params.rolloverUnfinished
        ? prev.quests.map((q) => {
            if (q.status === 'pending' && q.scheduledDate <= today) {
              rolledOver += 1;
              return { ...q, scheduledDate: tomorrow };
            }
            return q;
          })
        : prev.quests;

      const prevRec = prev.dailyRitualsByDate[today] ?? {
        dateKey: today,
        top3QuestIds: [],
      };

      return {
        ...prev,
        player: {
          ...prev.player,
          gold: prev.player.gold + goldEarned,
        },
        quests: updatedQuests,
        dailyRitualsByDate: {
          ...prev.dailyRitualsByDate,
          [today]: {
            ...prevRec,
            eveningCompletedAt: new Date().toISOString(),
            lessonLearned: params.lessonLearned.trim(),
            proudWin: params.proudWin.trim(),
            rolledOverCount: (prevRec.rolledOverCount ?? 0) + rolledOver,
          },
        },
      };
    });

    playSystemSound('focus_done', stateRef.current.player.soundEnabled);
    return { rolledOver, goldEarned };
  };

  // Feature #8: Real-World Reward Economy
  const addReward = (input: RewardInput): RealWorldReward => {
    const reward: RealWorldReward = {
      id: `rew-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: input.title.trim(),
      description: input.description.trim(),
      costGold: Math.max(10, Math.min(100000, Math.round(input.costGold))),
      category: input.category,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      rewards: [reward, ...prev.rewards],
    }));
    return reward;
  };

  const updateReward = (id: string, updates: Partial<RewardInput>) => {
    setState((prev) => ({
      ...prev,
      rewards: prev.rewards.map((r) =>
        r.id === id
          ? {
              ...r,
              ...updates,
              title: updates.title !== undefined ? updates.title.trim() : r.title,
              description:
                updates.description !== undefined ? updates.description.trim() : r.description,
              costGold:
                updates.costGold !== undefined
                  ? Math.max(10, Math.min(100000, Math.round(updates.costGold)))
                  : r.costGold,
            }
          : r
      ),
    }));
  };

  const deleteReward = (id: string) => {
    setState((prev) => ({
      ...prev,
      rewards: prev.rewards.filter((r) => r.id !== id),
    }));
  };

  const redeemReward = (rewardId: string): boolean => {
    const target = stateRef.current.rewards.find((r) => r.id === rewardId);
    if (!target || stateRef.current.player.gold < target.costGold) {
      return false;
    }

    const entry: RewardRedemption = {
      id: `red-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      rewardId: target.id,
      rewardTitle: target.title,
      costGold: target.costGold,
      redeemedAt: new Date().toISOString(),
    };

    setState((prev) => {
      if (prev.player.gold < target.costGold) return prev;
      return {
        ...prev,
        player: {
          ...prev.player,
          gold: prev.player.gold - target.costGold,
        },
        rewardHistory: [entry, ...prev.rewardHistory],
      };
    });

    playSystemSound('level_up', stateRef.current.player.soundEnabled);
    return true;
  };

  // Feature #9: Knowledge Vault
  const addKnowledgeNote = (input: KnowledgeNoteInput): KnowledgeNote => {
    const nowIso = new Date().toISOString();
    const note: KnowledgeNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: input.title.trim(),
      content: input.content.trim(),
      category: input.category,
      tags: input.tags.map((t) => t.trim()).filter(Boolean),
      resourceUrl: input.resourceUrl?.trim() || undefined,
      pinned: Boolean(input.pinned),
      sourceType: input.sourceType ?? 'manual',
      sourceQuestTitle: input.sourceQuestTitle,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setState((prev) => ({
      ...prev,
      knowledgeNotes: [note, ...prev.knowledgeNotes],
    }));
    playSystemSound('select', stateRef.current.player.soundEnabled);
    return note;
  };

  const updateKnowledgeNote = (id: string, updates: Partial<KnowledgeNoteInput>) => {
    setState((prev) => ({
      ...prev,
      knowledgeNotes: prev.knowledgeNotes.map((n) =>
        n.id === id
          ? {
              ...n,
              ...(updates.title !== undefined ? { title: updates.title.trim() } : {}),
              ...(updates.content !== undefined ? { content: updates.content.trim() } : {}),
              ...(updates.category !== undefined ? { category: updates.category } : {}),
              ...(updates.tags !== undefined
                ? { tags: updates.tags.map((t) => t.trim()).filter(Boolean) }
                : {}),
              ...(updates.resourceUrl !== undefined
                ? { resourceUrl: updates.resourceUrl.trim() || undefined }
                : {}),
              ...(updates.pinned !== undefined ? { pinned: updates.pinned } : {}),
              updatedAt: new Date().toISOString(),
            }
          : n
      ),
    }));
  };

  const deleteKnowledgeNote = (id: string) => {
    setState((prev) => ({
      ...prev,
      knowledgeNotes: prev.knowledgeNotes.filter((n) => n.id !== id),
    }));
  };

  const togglePinKnowledgeNote = (id: string) => {
    setState((prev) => ({
      ...prev,
      knowledgeNotes: prev.knowledgeNotes.map((n) =>
        n.id === id ? { ...n, pinned: !n.pinned } : n
      ),
    }));
  };

  const exportStateJson = () => JSON.stringify(state, null, 2);

  const importStateJson = (raw: string): boolean => {
    try {
      const parsed = JSON.parse(raw) as Partial<SystemState>;
      if (
        !parsed ||
        !parsed.player ||
        typeof parsed.player.level !== 'number' ||
        !Array.isArray(parsed.quests)
      ) {
        return false;
      }
      const hydrated = hydrateState(parsed);
      setState({
        ...hydrated,
        player: {
          ...hydrated.player,
          awakened: true,
        },
      });
      return true;
    } catch {
      return false;
    }
  };

  const resetAllData = () => {
    const fresh = createInitialSystemState();
    setState(fresh);
    setCelebrationQueue([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const todayKey = getLocalDateKey();
  const todayChallengeLog: DailySystemChallengeLog = state.systemChallengesByDate[todayKey] ?? {
    dateKey: todayKey,
    issuedTemplateIds: [],
    challenges: [],
  };

  const todayRitual: DailyRitualRecord = state.dailyRitualsByDate[todayKey] ?? {
    dateKey: todayKey,
    top3QuestIds: [],
  };

  const value = useMemo<SystemContextValue>(
    () => ({
      state,
      celebrationQueue,
      dismissCelebration,
      awakenPlayer,
      setLanguage,
      setRealm,
      toggleSound,
      toggleSystemChallenges,
      updatePlayerSettings,
      addQuest,
      updateQuest,
      deleteQuest,
      completeQuestWithTrial,
      autoScheduleToday,
      completeFocusSession,
      equipTitle,
      todayChallengeLog,
      triggerSystemChallenge,
      respondToSystemChallenge,
      completeSystemChallenge,
      saveRoadmap,
      deleteRoadmap,
      deployRoadmapQuests,
      addInboxItem,
      deleteInboxItem,
      convertInboxToQuest,
      convertInboxToNote,
      todayRitual,
      completeMorningBriefing,
      completeEveningShutdown,
      addReward,
      updateReward,
      deleteReward,
      redeemReward,
      addKnowledgeNote,
      updateKnowledgeNote,
      deleteKnowledgeNote,
      togglePinKnowledgeNote,
      exportStateJson,
      importStateJson,
      resetAllData,
    }),
    [
      state,
      celebrationQueue,
      dismissCelebration,
      todayChallengeLog,
      todayRitual,
      triggerSystemChallenge,
      respondToSystemChallenge,
      completeSystemChallenge,
    ]
  );

  return <SystemContext.Provider value={value}>{children}</SystemContext.Provider>;
}

export function useSystem() {
  const ctx = useContext(SystemContext);
  if (!ctx) {
    throw new Error('useSystem must be used inside SystemProvider');
  }
  return ctx;
}
