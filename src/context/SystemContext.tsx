import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AttributeKey,
  CelebrationEvent,
  DailyProtocolHabit,
  DailyProtocolLog,
  DailyRitualRecord,
  DailySystemChallengeLog,
  DifficultyKey,
  EmergencyQuest,
  FocusSession,
  InventoryItemId,
  JobClassKey,
  KnowledgeNote,
  Language,
  PriorityKey,
  Quest,
  QuickInboxItem,
  RandomBoxOutcome,
  RealmTheme,
  RealWorldReward,
  RewardRedemption,
  SavedRoadmap,
  ShadowSoldier,
  SkillId,
  SystemChallenge,
  SystemState,
  TitleDefinition,
  TrialRecord,
} from '../types/system';
import {
  ABILITY_POINTS_PER_LEVEL,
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
  getTitleById,
  getXpRequiredForLevel,
  MAX_LEVEL,
  xpToGold,
} from '../lib/progression';
import {
  computeEffectiveMultipliers,
  createDefaultProtocolHabits,
  createInitialInventory,
  HIDDEN_QUESTS,
  isIsoActive,
  JOB_CHANGE_MIN_LEVEL,
  PENALTY_REDEMPTION_POOL,
  rollRandomBox,
  SHADOW_GRADES,
  SKILL_DEFS,
  SYSTEM_SHOP_ITEMS,
} from '../lib/systemMechanics';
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
  // #1 Daily Protocol & Penalty Zone
  todayProtocolLog: DailyProtocolLog;
  toggleProtocolHabit: (habitId: string) => void;
  addProtocolHabit: (input: Omit<DailyProtocolHabit, 'id'>) => void;
  deleteProtocolHabit: (habitId: string) => void;
  activateSafeRestDay: () => boolean;
  clearPenaltyZone: (method: 'redemption' | 'gold' | 'pass') => boolean;
  triggerPenaltyZonePreview: () => void;
  // #3 Ability Points
  allocateAbilityPoint: (attr: AttributeKey, count?: number) => boolean;
  // #4 System Shop, Inventory & Random Boxes
  buySystemItem: (itemId: InventoryItemId) => boolean;
  useInventoryItem: (
    itemId: InventoryItemId
  ) => { ok: boolean; outcome?: RandomBoxOutcome; messageAr: string; messageEn: string };
  // #5 Job Change Quest
  startJobChangeTrial: () => void;
  completeJobChange: (chosenClass: JobClassKey) => void;
  // #6 Emergency Quests
  startEmergencyQuest: (params: {
    title: string;
    description?: string;
    category: AttributeKey;
    durationMinutes: number;
  }) => EmergencyQuest;
  completeEmergencyQuest: () => void;
  abandonEmergencyQuest: () => void;
  // #7 Shadow Army ("ARISE")
  extractShadow: (params: {
    name: string;
    originTitle: string;
    category: AttributeKey;
    questId?: string;
  }) => ShadowSoldier;
  upgradeShadow: (shadowId: string) => boolean;
  renameShadow: (shadowId: string, newName: string) => void;
  dismissShadow: (shadowId: string) => void;
  // #10 Skills & Rune Stones
  shatterRuneStone: (
    targetSkillId?: SkillId
  ) => { ok: boolean; skillId?: SkillId; unlockedNew?: boolean; messageAr: string; messageEn: string };
  activateSkill: (skillId: SkillId) => { ok: boolean; messageAr: string; messageEn: string };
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
      jobClass: parsed.player.jobClass ?? 'none',
      abilityPoints:
        typeof parsed.player.abilityPoints === 'number'
          ? Math.max(0, Math.floor(parsed.player.abilityPoints))
          : Math.max(5, (mergedLevel - 1) * ABILITY_POINTS_PER_LEVEL + 5),
      attributes: {
        ...fallback.player.attributes,
        ...(parsed.player.attributes ?? {}),
        perception: parsed.player.attributes?.perception ?? fallback.player.attributes.perception,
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
    protocolHabits:
      Array.isArray(parsed.protocolHabits) && parsed.protocolHabits.length > 0
        ? parsed.protocolHabits
        : createDefaultProtocolHabits(),
    protocolLogsByDate:
      parsed.protocolLogsByDate && typeof parsed.protocolLogsByDate === 'object'
        ? parsed.protocolLogsByDate
        : {},
    penaltyZone: parsed.penaltyZone
      ? { ...fallback.penaltyZone, ...parsed.penaltyZone }
      : fallback.penaltyZone,
    inventory: parsed.inventory
      ? { ...createInitialInventory(), ...parsed.inventory }
      : createInitialInventory(),
    activeBuffs:
      parsed.activeBuffs && typeof parsed.activeBuffs === 'object' ? parsed.activeBuffs : {},
    jobChange: parsed.jobChange
      ? {
          ...fallback.jobChange,
          ...parsed.jobChange,
          unlocked: parsed.jobChange.unlocked || mergedLevel >= JOB_CHANGE_MIN_LEVEL,
        }
      : {
          ...fallback.jobChange,
          unlocked: mergedLevel >= JOB_CHANGE_MIN_LEVEL,
          chosenClass: parsed.player.jobClass ?? 'none',
        },
    unlockedHiddenQuestIds: Array.isArray(parsed.unlockedHiddenQuestIds)
      ? parsed.unlockedHiddenQuestIds
      : [],
    emergencyQuest: parsed.emergencyQuest ?? null,
    emergencyHistoryCount:
      typeof parsed.emergencyHistoryCount === 'number' ? parsed.emergencyHistoryCount : 0,
    shadows: Array.isArray(parsed.shadows) ? parsed.shadows : [],
    skills: parsed.skills
      ? {
          unlockedActiveSkills: Array.isArray(parsed.skills.unlockedActiveSkills)
            ? parsed.skills.unlockedActiveSkills
            : [],
          skillBonusLevels: parsed.skills.skillBonusLevels ?? {},
          cooldownUntil: parsed.skills.cooldownUntil ?? {},
        }
      : fallback.skills,
    lastCheckedDateKey: parsed.lastCheckedDateKey ?? getLocalDateKey(),
  };
}

function evaluateHiddenQuestsOnState(
  nextState: SystemState,
  eventsOut: CelebrationEvent[]
): SystemState {
  const already = new Set(nextState.unlockedHiddenQuestIds);
  let stateCursor = nextState;
  const newlyAdded: string[] = [];

  for (const hq of HIDDEN_QUESTS) {
    if (already.has(hq.id)) continue;
    if (hq.check(stateCursor)) {
      already.add(hq.id);
      newlyAdded.push(hq.id);
      const { updatedPlayer } = applyXpToPlayer(stateCursor.player, hq.xpReward, 'perception', false);
      stateCursor = {
        ...stateCursor,
        player: {
          ...updatedPlayer,
          gold: updatedPlayer.gold + hq.goldReward,
        },
        inventory: hq.grantsBlessedBox
          ? {
              ...stateCursor.inventory,
              blessed_box: (stateCursor.inventory.blessed_box ?? 0) + 1,
            }
          : stateCursor.inventory,
        unlockedHiddenQuestIds: Array.from(already),
      };
      eventsOut.push({
        id: `evt-hq-${hq.id}-${Date.now()}`,
        type: 'hidden_quest',
        hiddenQuestId: hq.id,
        hiddenQuestNameAr: hq.nameAr,
        hiddenQuestNameEn: hq.nameEn,
        hiddenQuestDescAr: hq.descAr,
        hiddenQuestDescEn: hq.descEn,
        xpAwarded: hq.xpReward,
        goldAwarded: hq.goldReward,
      });
    }
  }

  return newlyAdded.length > 0 ? stateCursor : nextState;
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

  // #1 Automatic day rollover check for Penalty Zone (when yesterday's quota & protocol were missed)
  useEffect(() => {
    if (!state.player.awakened) return;
    const todayKey = getLocalDateKey();
    const lastChecked = state.lastCheckedDateKey;
    if (lastChecked && lastChecked < todayKey) {
      const yesterdayKey = addDaysToDateKey(todayKey, -1);
      const yActivity = state.activityByDate[yesterdayKey];
      const yProto = state.protocolLogsByDate[yesterdayKey];
      const hadProtectedRest = Boolean(yProto?.isSafeRestDay) || isIsoActive(state.activeBuffs.stealthShieldUntil);
      const metQuota = (yActivity?.questsCompleted ?? 0) >= state.player.dailyQuota;
      const metProtocol = Boolean(yProto?.rewardClaimed);

      setState((prev) => {
        if (prev.lastCheckedDateKey === todayKey) return prev;
        const shouldTriggerPenalty = !hadProtectedRest && !metQuota && !metProtocol && !prev.penaltyZone.active;
        const pick = PENALTY_REDEMPTION_POOL[Math.floor(Math.random() * PENALTY_REDEMPTION_POOL.length)];
        return {
          ...prev,
          lastCheckedDateKey: todayKey,
          penaltyZone: shouldTriggerPenalty
            ? {
                ...prev.penaltyZone,
                active: true,
                triggeredDateKey: todayKey,
                missedDateKey: yesterdayKey,
                redemptionTaskAr: pick.ar,
                redemptionTaskEn: pick.en,
              }
            : prev.penaltyZone,
        };
      });
    }
  }, [state.player.awakened, state.lastCheckedDateKey, state.activityByDate, state.protocolLogsByDate, state.activeBuffs.stealthShieldUntil, state.player.dailyQuota]);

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

      const equippedTitle = getTitleById(prev.player.equippedTitleId, prev.player.customTitles);
      const mult = computeEffectiveMultipliers(prev, target.category, 'challenge', equippedTitle);
      const effectiveXp = Math.max(10, Math.round(target.xpReward * mult.xpMultiplier));

      const { updatedPlayer, leveledUp, rankedUp, previousLevel, previousRank } = applyXpToPlayer(
        prev.player,
        effectiveXp,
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
          xpEarned: prevDay.xpEarned + effectiveXp,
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
        sourceCategory: target.category,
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
        const gainedLevels = updatedPlayer.level - previousLevel;
        newEvents.push({
          id: `evt-chlv-${Date.now()}`,
          type: 'level_up',
          previousLevel,
          newLevel: updatedPlayer.level,
          levelsGained: gainedLevels,
          abilityPointsGained: gainedLevels * ABILITY_POINTS_PER_LEVEL,
          xpAwarded: effectiveXp,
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

      const goldEarned = Math.round(xpToGold(effectiveXp) * mult.goldMultiplier);

      const candidate: SystemState = {
        ...prev,
        player: {
          ...updatedPlayer,
          gold: updatedPlayer.gold + goldEarned,
          customTitles: nextCustomTitles,
          unlockedTitleIds: Array.from(allUnlockedSet),
        },
        jobChange: {
          ...prev.jobChange,
          unlocked: prev.jobChange.unlocked || updatedPlayer.level >= JOB_CHANGE_MIN_LEVEL,
          questsDuringTrial: prev.jobChange.trialActive
            ? prev.jobChange.questsDuringTrial + 1
            : prev.jobChange.questsDuringTrial,
        },
        activityByDate: updatedActivityByDate,
        systemChallengesByDate: {
          ...prev.systemChallengesByDate,
          [todayKey]: updatedLog,
        },
      };

      return evaluateHiddenQuestsOnState(candidate, newEvents);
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
        sourceCategory: target.category,
        unlockedAt: completedAt,
      };

      const equippedTitle = getTitleById(prev.player.equippedTitleId, prev.player.customTitles);
      const mult = computeEffectiveMultipliers(prev, target.category, 'quest', equippedTitle);
      const finalAwardedXp = Math.max(10, Math.round(trial.awardedXp * mult.xpMultiplier));

      const enrichedTrial: TrialRecord = {
        ...trial,
        awardedXp: finalAwardedXp,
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
        finalAwardedXp,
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
          xpEarned: prevDay.xpEarned + finalAwardedXp,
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
        const gainedLevels = updatedPlayer.level - previousLevel;
        newEvents.push({
          id: `evt-lv-${Date.now()}`,
          type: 'level_up',
          previousLevel,
          newLevel: updatedPlayer.level,
          levelsGained: gainedLevels,
          abilityPointsGained: gainedLevels * ABILITY_POINTS_PER_LEVEL,
          xpAwarded: finalAwardedXp,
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

      // #7 & #10 Boss / Hard quest drops: Shadow Extraction prompt + Rune Stone / Blessed Box drop on Boss
      const isBoss = target.difficulty === 'boss';
      const isHard = target.difficulty === 'hard';
      if (isBoss || isHard) {
        newEvents.push({
          id: `evt-sh-${questId}-${Date.now() + 4}`,
          type: 'shadow_ready',
          sourceQuestId: target.id,
          sourceQuestTitle: target.title,
          sourceCategory: target.category,
        });
      }

      if (leveledUp || rankedUp) {
        playSystemSound('level_up', prev.player.soundEnabled);
      } else {
        playSystemSound('pass', prev.player.soundEnabled);
      }

      const goldEarned = Math.round(xpToGold(finalAwardedXp) * mult.goldMultiplier);

      // Boss quests drop 1 Rune Stone + 1 Blessed Box; hitting daily quota drops 1 Random Box
      const crossedQuotaToday =
        prevDay.questsCompleted < prev.player.dailyQuota &&
        prevDay.questsCompleted + 1 >= prev.player.dailyQuota;

      const nextInventory = {
        ...prev.inventory,
        ...(isBoss
          ? {
              rune_stone: (prev.inventory.rune_stone ?? 0) + 1,
              blessed_box: (prev.inventory.blessed_box ?? 0) + 1,
            }
          : {}),
        ...(crossedQuotaToday
          ? {
              random_box: (prev.inventory.random_box ?? 0) + 1,
            }
          : {}),
      };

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

      const candidate: SystemState = {
        ...prev,
        player: {
          ...updatedPlayer,
          gold: updatedPlayer.gold + goldEarned,
          customTitles: nextCustomTitles,
          unlockedTitleIds: allUnlockedIds,
        },
        inventory: nextInventory,
        jobChange: {
          ...prev.jobChange,
          unlocked: prev.jobChange.unlocked || updatedPlayer.level >= JOB_CHANGE_MIN_LEVEL,
          questsDuringTrial: prev.jobChange.trialActive
            ? prev.jobChange.questsDuringTrial + 1
            : prev.jobChange.questsDuringTrial,
        },
        quests: updatedQuests,
        activityByDate: updatedActivityByDate,
        knowledgeNotes: nextNotes,
      };

      return evaluateHiddenQuestsOnState(candidate, newEvents);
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
    const baseXp = mins * 2;
    const snap = stateRef.current;
    const snapTitle = getTitleById(snap.player.equippedTitleId, snap.player.customTitles);
    const snapMult = computeEffectiveMultipliers(snap, params.category, 'focus', snapTitle);
    const xpEarned = Math.max(2, Math.round(baseXp * snapMult.xpMultiplier));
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
        const gainedLevels = updatedPlayer.level - previousLevel;
        newEvents.push({
          id: `evt-flv-${Date.now()}`,
          type: 'level_up',
          previousLevel,
          newLevel: updatedPlayer.level,
          levelsGained: gainedLevels,
          abilityPointsGained: gainedLevels * ABILITY_POINTS_PER_LEVEL,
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

      const goldEarned = Math.round(xpToGold(xpEarned) * snapMult.goldMultiplier);

      const candidate: SystemState = {
        ...prev,
        player: {
          ...updatedPlayer,
          gold: updatedPlayer.gold + goldEarned,
          unlockedTitleIds: nextTitles,
        },
        jobChange: {
          ...prev.jobChange,
          unlocked: prev.jobChange.unlocked || updatedPlayer.level >= JOB_CHANGE_MIN_LEVEL,
          focusDuringTrial: prev.jobChange.trialActive
            ? prev.jobChange.focusDuringTrial + 1
            : prev.jobChange.focusDuringTrial,
        },
        focusSessions: updatedSessions,
        activityByDate: updatedActivityByDate,
      };

      return evaluateHiddenQuestsOnState(candidate, newEvents);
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

  // ==========================================================================
  // #1 DAILY PROTOCOL HABITS & PENALTY ZONE
  // ==========================================================================
  const toggleProtocolHabit = (habitId: string) => {
    const today = getLocalDateKey();
    const newEvents: CelebrationEvent[] = [];

    setState((prev) => {
      const log: DailyProtocolLog = prev.protocolLogsByDate[today] ?? {
        dateKey: today,
        completedHabitIds: [],
        rewardClaimed: false,
      };
      const exists = log.completedHabitIds.includes(habitId);
      const nextIds = exists
        ? log.completedHabitIds.filter((id) => id !== habitId)
        : [...log.completedHabitIds, habitId];

      const allDone =
        prev.protocolHabits.length > 0 &&
        prev.protocolHabits.every((h) => nextIds.includes(h.id));
      const shouldClaimNow = allDone && !log.rewardClaimed;

      let nextPlayer = prev.player;
      let nextInventory = prev.inventory;
      let nextActivity = prev.activityByDate;

      if (shouldClaimNow) {
        const equippedTitle = getTitleById(prev.player.equippedTitleId, prev.player.customTitles);
        const mult = computeEffectiveMultipliers(prev, 'discipline', 'protocol', equippedTitle);
        const bonusXp = Math.round(80 * mult.xpMultiplier);
        const bonusGold = Math.round(50 * mult.goldMultiplier);

        const { updatedPlayer, leveledUp, rankedUp, previousLevel, previousRank } = applyXpToPlayer(
          prev.player,
          bonusXp,
          'discipline',
          false
        );
        nextPlayer = { ...updatedPlayer, gold: updatedPlayer.gold + bonusGold };
        nextInventory = {
          ...prev.inventory,
          random_box: (prev.inventory.random_box ?? 0) + 1,
        };
        const prevDay = prev.activityByDate[today] ?? {
          dateKey: today,
          questsCompleted: 0,
          focusMinutes: 0,
          xpEarned: 0,
        };
        nextActivity = {
          ...prev.activityByDate,
          [today]: { ...prevDay, xpEarned: prevDay.xpEarned + bonusXp },
        };

        if (leveledUp) {
          const gained = updatedPlayer.level - previousLevel;
          newEvents.push({
            id: `evt-plv-${Date.now()}`,
            type: 'level_up',
            previousLevel,
            newLevel: updatedPlayer.level,
            levelsGained: gained,
            abilityPointsGained: gained * ABILITY_POINTS_PER_LEVEL,
            xpAwarded: bonusXp,
          });
        }
        if (rankedUp) {
          newEvents.push({
            id: `evt-prk-${Date.now() + 1}`,
            type: 'rank_up',
            previousRank,
            newRank: updatedPlayer.rank,
          });
        }
        playSystemSound('level_up', prev.player.soundEnabled);
      } else {
        playSystemSound('select', prev.player.soundEnabled);
      }

      const candidate: SystemState = {
        ...prev,
        player: nextPlayer,
        inventory: nextInventory,
        activityByDate: nextActivity,
        protocolLogsByDate: {
          ...prev.protocolLogsByDate,
          [today]: {
            ...log,
            completedHabitIds: nextIds,
            rewardClaimed: log.rewardClaimed || shouldClaimNow,
          },
        },
      };

      return evaluateHiddenQuestsOnState(candidate, newEvents);
    });

    if (newEvents.length > 0) {
      setCelebrationQueue((q) => [...q, ...newEvents]);
    }
  };

  const addProtocolHabit = (input: Omit<DailyProtocolHabit, 'id'>) => {
    const habit: DailyProtocolHabit = {
      ...input,
      id: `proto-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setState((prev) => ({
      ...prev,
      protocolHabits: [...prev.protocolHabits, habit],
    }));
  };

  const deleteProtocolHabit = (habitId: string) => {
    setState((prev) => ({
      ...prev,
      protocolHabits: prev.protocolHabits.filter((h) => h.id !== habitId),
    }));
  };

  const activateSafeRestDay = (): boolean => {
    const today = getLocalDateKey();
    const snap = stateRef.current;
    if ((snap.inventory.status_recovery ?? 0) <= 0) return false;

    setState((prev) => {
      if ((prev.inventory.status_recovery ?? 0) <= 0) return prev;
      const log: DailyProtocolLog = prev.protocolLogsByDate[today] ?? {
        dateKey: today,
        completedHabitIds: [],
        rewardClaimed: false,
      };
      return {
        ...prev,
        inventory: {
          ...prev.inventory,
          status_recovery: prev.inventory.status_recovery - 1,
        },
        penaltyZone: { ...prev.penaltyZone, active: false },
        protocolLogsByDate: {
          ...prev.protocolLogsByDate,
          [today]: { ...log, isSafeRestDay: true },
        },
      };
    });
    playSystemSound('pass', snap.player.soundEnabled);
    return true;
  };

  const clearPenaltyZone = (method: 'redemption' | 'gold' | 'pass'): boolean => {
    const snap = stateRef.current;
    if (method === 'gold' && snap.player.gold < 60) return false;
    if (method === 'pass' && (snap.inventory.status_recovery ?? 0) <= 0) return false;
    const newEvents: CelebrationEvent[] = [];

    setState((prev) => {
      if (method === 'gold' && prev.player.gold < 60) return prev;
      if (method === 'pass' && (prev.inventory.status_recovery ?? 0) <= 0) return prev;

      const candidate: SystemState = {
        ...prev,
        player: {
          ...prev.player,
          gold: method === 'gold' ? prev.player.gold - 60 : prev.player.gold + (method === 'redemption' ? 25 : 0),
        },
        inventory:
          method === 'pass'
            ? { ...prev.inventory, status_recovery: prev.inventory.status_recovery - 1 }
            : prev.inventory,
        penaltyZone: {
          ...prev.penaltyZone,
          active: false,
          survivedCount: prev.penaltyZone.survivedCount + (method === 'redemption' ? 1 : 0),
        },
      };
      return evaluateHiddenQuestsOnState(candidate, newEvents);
    });

    playSystemSound('pass', snap.player.soundEnabled);
    if (newEvents.length > 0) {
      setCelebrationQueue((q) => [...q, ...newEvents]);
    }
    return true;
  };

  const triggerPenaltyZonePreview = () => {
    const today = getLocalDateKey();
    const pick = PENALTY_REDEMPTION_POOL[Math.floor(Math.random() * PENALTY_REDEMPTION_POOL.length)];
    setState((prev) => ({
      ...prev,
      penaltyZone: {
        ...prev.penaltyZone,
        active: true,
        triggeredDateKey: today,
        missedDateKey: addDaysToDateKey(today, -1),
        redemptionTaskAr: pick.ar,
        redemptionTaskEn: pick.en,
      },
    }));
    playSystemSound('fail', stateRef.current.player.soundEnabled);
  };

  // ==========================================================================
  // #3 ALLOCATE ABILITY POINTS
  // ==========================================================================
  const allocateAbilityPoint = (attr: AttributeKey, count = 1): boolean => {
    const amount = Math.max(1, Math.floor(count));
    if (stateRef.current.player.abilityPoints < amount) return false;

    setState((prev) => {
      if (prev.player.abilityPoints < amount) return prev;
      const curAttr = prev.player.attributes[attr];
      return {
        ...prev,
        player: {
          ...prev.player,
          abilityPoints: prev.player.abilityPoints - amount,
          attributes: {
            ...prev.player.attributes,
            [attr]: {
              ...curAttr,
              allocatedPoints: (curAttr.allocatedPoints ?? 0) + amount,
            },
          },
        },
      };
    });
    playSystemSound('select', stateRef.current.player.soundEnabled);
    return true;
  };

  // ==========================================================================
  // #4 SYSTEM SHOP, INVENTORY & RANDOM BOXES
  // ==========================================================================
  const buySystemItem = (itemId: InventoryItemId): boolean => {
    const itemDef = SYSTEM_SHOP_ITEMS.find((i) => i.id === itemId);
    if (!itemDef || stateRef.current.player.gold < itemDef.costGold) return false;

    setState((prev) => {
      if (prev.player.gold < itemDef.costGold) return prev;
      return {
        ...prev,
        player: {
          ...prev.player,
          gold: prev.player.gold - itemDef.costGold,
        },
        inventory: {
          ...prev.inventory,
          [itemId]: (prev.inventory[itemId] ?? 0) + 1,
        },
      };
    });
    playSystemSound('pass', stateRef.current.player.soundEnabled);
    return true;
  };

  const useInventoryItem = (
    itemId: InventoryItemId
  ): { ok: boolean; outcome?: RandomBoxOutcome; messageAr: string; messageEn: string } => {
    const snap = stateRef.current;
    if ((snap.inventory[itemId] ?? 0) <= 0) {
      return {
        ok: false,
        messageAr: 'لا تملك هذا العنصر في المخزون حاليًا.',
        messageEn: 'You do not own this item in your Inventory.',
      };
    }

    if (itemId === 'random_box' || itemId === 'blessed_box') {
      const outcome = rollRandomBox(itemId);
      const newEvents: CelebrationEvent[] = [];
      setState((prev) => {
        if ((prev.inventory[itemId] ?? 0) <= 0) return prev;
        const { updatedPlayer, leveledUp, rankedUp, previousLevel, previousRank } = applyXpToPlayer(
          prev.player,
          outcome.xpAwarded,
          'perception',
          false
        );
        if (leveledUp) {
          const gained = updatedPlayer.level - previousLevel;
          newEvents.push({
            id: `evt-blv-${Date.now()}`,
            type: 'level_up',
            previousLevel,
            newLevel: updatedPlayer.level,
            levelsGained: gained,
            abilityPointsGained: gained * ABILITY_POINTS_PER_LEVEL,
            xpAwarded: outcome.xpAwarded,
          });
        }
        if (rankedUp) {
          newEvents.push({
            id: `evt-brk-${Date.now() + 1}`,
            type: 'rank_up',
            previousRank,
            newRank: updatedPlayer.rank,
          });
        }
        const nextInv = {
          ...prev.inventory,
          [itemId]: prev.inventory[itemId] - 1,
        };
        if (outcome.itemAwarded) {
          nextInv[outcome.itemAwarded] = (nextInv[outcome.itemAwarded] ?? 0) + 1;
        }
        return {
          ...prev,
          player: {
            ...updatedPlayer,
            gold: updatedPlayer.gold + outcome.goldAwarded,
          },
          inventory: nextInv,
        };
      });
      playSystemSound('level_up', snap.player.soundEnabled);
      if (newEvents.length > 0) setCelebrationQueue((q) => [...q, ...newEvents]);
      return {
        ok: true,
        outcome,
        messageAr: outcome.summaryAr,
        messageEn: outcome.summaryEn,
      };
    }

    if (itemId === 'xp_potion') {
      const until = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      setState((prev) => ({
        ...prev,
        inventory: { ...prev.inventory, xp_potion: prev.inventory.xp_potion - 1 },
        activeBuffs: { ...prev.activeBuffs, xpBoostUntil: until },
      }));
      playSystemSound('awaken', snap.player.soundEnabled);
      return {
        ok: true,
        messageAr: 'تم تفعيل جرعة الخبرة (×1.5 XP) لمدة ساعتين!',
        messageEn: 'XP Surge Potion (+50% XP) activated for 2 hours!',
      };
    }

    if (itemId === 'gold_elixir') {
      const until = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      setState((prev) => ({
        ...prev,
        inventory: { ...prev.inventory, gold_elixir: prev.inventory.gold_elixir - 1 },
        activeBuffs: { ...prev.activeBuffs, goldBoostUntil: until },
      }));
      playSystemSound('awaken', snap.player.soundEnabled);
      return {
        ok: true,
        messageAr: 'تم تفعيل إكسير الذهب (×1.5 ذهب) لمدة ساعتين!',
        messageEn: 'Golden Elixir (+50% Gold) activated for 2 hours!',
      };
    }

    if (itemId === 'status_recovery') {
      activateSafeRestDay();
      return {
        ok: true,
        messageAr: 'تم تفعيل «استعادة الحالة»: يومك اليوم محمي كـ يوم راحة آمن ورُفع أي عقاب.',
        messageEn: 'Status Recovery activated: Today is protected as a Safe Rest Day and any Penalty is cleared.',
      };
    }

    // rune_stone falls through to shatterRuneStone
    const res = shatterRuneStone();
    return { ok: res.ok, messageAr: res.messageAr, messageEn: res.messageEn };
  };

  // ==========================================================================
  // #5 JOB CHANGE QUEST
  // ==========================================================================
  const startJobChangeTrial = () => {
    setState((prev) => ({
      ...prev,
      jobChange: {
        ...prev.jobChange,
        unlocked: true,
        trialActive: true,
        trialStartedAt: new Date().toISOString(),
        questsDuringTrial: 0,
        focusDuringTrial: 0,
      },
    }));
    playSystemSound('awaken', stateRef.current.player.soundEnabled);
  };

  const completeJobChange = (chosenClass: JobClassKey) => {
    const newEvents: CelebrationEvent[] = [];
    setState((prev) => {
      const { updatedPlayer } = applyXpToPlayer(prev.player, 120, 'perception', false);
      newEvents.push({
        id: `evt-job-${Date.now()}`,
        type: 'job_change',
        jobClass: chosenClass,
        xpAwarded: 120,
      });
      return {
        ...prev,
        player: {
          ...updatedPlayer,
          jobClass: chosenClass,
          gold: updatedPlayer.gold + 100,
        },
        jobChange: {
          ...prev.jobChange,
          unlocked: true,
          trialActive: false,
          completedAt: new Date().toISOString(),
          chosenClass,
        },
      };
    });
    playSystemSound('level_up', stateRef.current.player.soundEnabled);
    if (newEvents.length > 0) setCelebrationQueue((q) => [...q, ...newEvents]);
  };

  // ==========================================================================
  // #6 EMERGENCY QUESTS
  // ==========================================================================
  const startEmergencyQuest = (params: {
    title: string;
    description?: string;
    category: AttributeKey;
    durationMinutes: number;
  }): EmergencyQuest => {
    const mins = Math.max(5, Math.min(180, Math.round(params.durationMinutes)));
    const now = Date.now();
    const eq: EmergencyQuest = {
      id: `emg-${now}`,
      title: params.title.trim(),
      description: (params.description ?? '').trim(),
      category: params.category,
      durationMinutes: mins,
      startedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + mins * 60_000).toISOString(),
      xpReward: Math.round(mins * 4), // 2x urgency XP
      goldReward: Math.round(mins * 2.5),
      status: 'active',
    };
    setState((prev) => ({
      ...prev,
      emergencyQuest: eq,
    }));
    playSystemSound('notify', stateRef.current.player.soundEnabled);
    return eq;
  };

  const completeEmergencyQuest = () => {
    const eq = stateRef.current.emergencyQuest;
    if (!eq || eq.status !== 'active') return;
    const expired = new Date(eq.expiresAt).getTime() < Date.now();
    const awardedXp = expired ? Math.round(eq.xpReward * 0.5) : eq.xpReward;
    const awardedGold = expired ? Math.round(eq.goldReward * 0.5) : eq.goldReward;
    const newEvents: CelebrationEvent[] = [];

    setState((prev) => {
      if (!prev.emergencyQuest) return prev;
      const today = getLocalDateKey();
      const { updatedPlayer, leveledUp, rankedUp, previousLevel, previousRank } = applyXpToPlayer(
        prev.player,
        awardedXp,
        prev.emergencyQuest.category,
        true
      );
      const prevDay = prev.activityByDate[today] ?? {
        dateKey: today,
        questsCompleted: 0,
        focusMinutes: 0,
        xpEarned: 0,
      };
      if (leveledUp) {
        const gained = updatedPlayer.level - previousLevel;
        newEvents.push({
          id: `evt-elv-${Date.now()}`,
          type: 'level_up',
          previousLevel,
          newLevel: updatedPlayer.level,
          levelsGained: gained,
          abilityPointsGained: gained * ABILITY_POINTS_PER_LEVEL,
          xpAwarded: awardedXp,
        });
      }
      if (rankedUp) {
        newEvents.push({
          id: `evt-erk-${Date.now() + 1}`,
          type: 'rank_up',
          previousRank,
          newRank: updatedPlayer.rank,
        });
      }
      const candidate: SystemState = {
        ...prev,
        player: {
          ...updatedPlayer,
          gold: updatedPlayer.gold + awardedGold,
        },
        inventory: {
          ...prev.inventory,
          random_box: (prev.inventory.random_box ?? 0) + (expired ? 0 : 1),
        },
        activityByDate: {
          ...prev.activityByDate,
          [today]: {
            ...prevDay,
            questsCompleted: prevDay.questsCompleted + 1,
            xpEarned: prevDay.xpEarned + awardedXp,
          },
        },
        emergencyQuest: null,
        emergencyHistoryCount: prev.emergencyHistoryCount + (expired ? 0 : 1),
      };
      return evaluateHiddenQuestsOnState(candidate, newEvents);
    });

    playSystemSound('level_up', stateRef.current.player.soundEnabled);
    if (newEvents.length > 0) setCelebrationQueue((q) => [...q, ...newEvents]);
  };

  const abandonEmergencyQuest = () => {
    setState((prev) => ({
      ...prev,
      emergencyQuest: null,
    }));
    playSystemSound('fail', stateRef.current.player.soundEnabled);
  };

  // ==========================================================================
  // #7 SHADOW ARMY ("ARISE")
  // ==========================================================================
  const extractShadow = (params: {
    name: string;
    originTitle: string;
    category: AttributeKey;
    questId?: string;
  }): ShadowSoldier => {
    const soldier: ShadowSoldier = {
      id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: params.name.trim() || 'Igris',
      originTitle: params.originTitle.trim(),
      category: params.category,
      grade: 'normal',
      extractedAt: new Date().toISOString(),
    };
    const newEvents: CelebrationEvent[] = [];

    setState((prev) => {
      const updatedQuests = params.questId
        ? prev.quests.map((q) => (q.id === params.questId ? { ...q, shadowExtracted: true } : q))
        : prev.quests;

      const candidate: SystemState = {
        ...prev,
        quests: updatedQuests,
        shadows: [soldier, ...prev.shadows],
      };
      return evaluateHiddenQuestsOnState(candidate, newEvents);
    });

    playSystemSound('awaken', stateRef.current.player.soundEnabled);
    if (newEvents.length > 0) setCelebrationQueue((q) => [...q, ...newEvents]);
    return soldier;
  };

  const upgradeShadow = (shadowId: string): boolean => {
    const target = stateRef.current.shadows.find((s) => s.id === shadowId);
    if (!target) return false;
    const def = SHADOW_GRADES[target.grade];
    if (!def.nextGrade || def.upgradeCostGold === null) return false;
    if (stateRef.current.player.gold < def.upgradeCostGold) return false;

    setState((prev) => {
      const sh = prev.shadows.find((s) => s.id === shadowId);
      if (!sh) return prev;
      const gDef = SHADOW_GRADES[sh.grade];
      if (!gDef.nextGrade || gDef.upgradeCostGold === null || prev.player.gold < gDef.upgradeCostGold) {
        return prev;
      }
      return {
        ...prev,
        player: {
          ...prev.player,
          gold: prev.player.gold - gDef.upgradeCostGold,
        },
        shadows: prev.shadows.map((s) =>
          s.id === shadowId ? { ...s, grade: gDef.nextGrade! } : s
        ),
      };
    });
    playSystemSound('level_up', stateRef.current.player.soundEnabled);
    return true;
  };

  const renameShadow = (shadowId: string, newName: string) => {
    const clean = newName.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      shadows: prev.shadows.map((s) => (s.id === shadowId ? { ...s, name: clean } : s)),
    }));
  };

  const dismissShadow = (shadowId: string) => {
    setState((prev) => ({
      ...prev,
      shadows: prev.shadows.filter((s) => s.id !== shadowId),
    }));
  };

  // ==========================================================================
  // #10 SKILLS & RUNE STONES
  // ==========================================================================
  const shatterRuneStone = (
    targetSkillId?: SkillId
  ): { ok: boolean; skillId?: SkillId; unlockedNew?: boolean; messageAr: string; messageEn: string } => {
    const snap = stateRef.current;
    if ((snap.inventory.rune_stone ?? 0) <= 0) {
      return {
        ok: false,
        messageAr: 'لا تملك أحجار رون في المخزون. اهزم مهمة زعيم أو اشترِ حجر رون من المتجر.',
        messageEn: 'No Rune Stones in Inventory. Defeat a Boss Quest or buy one in the System Shop.',
      };
    }

    const activeDefs = SKILL_DEFS.filter((s) => s.kind === 'active');
    const lockedActives = activeDefs.filter(
      (s) => !snap.skills.unlockedActiveSkills.includes(s.id)
    );

    // If user chose a specific locked active skill, unlock it; else unlock a random locked active; else upgrade a passive skill!
    let chosenSkillId: SkillId | undefined = targetSkillId;
    let unlockingNew = false;

    if (chosenSkillId) {
      const isLockedActive = lockedActives.some((s) => s.id === chosenSkillId);
      unlockingNew = isLockedActive;
    } else if (lockedActives.length > 0) {
      chosenSkillId = lockedActives[Math.floor(Math.random() * lockedActives.length)].id;
      unlockingNew = true;
    } else {
      const passives = SKILL_DEFS.filter((s) => s.kind === 'passive');
      chosenSkillId = passives[Math.floor(Math.random() * passives.length)].id;
      unlockingNew = false;
    }

    const skillDef = SKILL_DEFS.find((s) => s.id === chosenSkillId)!;

    setState((prev) => {
      if ((prev.inventory.rune_stone ?? 0) <= 0) return prev;
      return {
        ...prev,
        inventory: {
          ...prev.inventory,
          rune_stone: prev.inventory.rune_stone - 1,
        },
        skills: {
          ...prev.skills,
          unlockedActiveSkills: unlockingNew
            ? Array.from(new Set([...prev.skills.unlockedActiveSkills, skillDef.id]))
            : prev.skills.unlockedActiveSkills,
          skillBonusLevels: !unlockingNew
            ? {
                ...prev.skills.skillBonusLevels,
                [skillDef.id]: (prev.skills.skillBonusLevels[skillDef.id] ?? 0) + 1,
              }
            : prev.skills.skillBonusLevels,
        },
      };
    });

    playSystemSound('level_up', snap.player.soundEnabled);
    return {
      ok: true,
      skillId: skillDef.id,
      unlockedNew: unlockingNew,
      messageAr: unlockingNew
        ? `تم تحطيم حجر الرون وفتح المهارة النشطة: [${skillDef.nameAr}]!`
        : `تم تحطيم حجر الرون ورفع مستوى مهارة [${skillDef.nameAr}] +1!`,
      messageEn: unlockingNew
        ? `Rune Stone shattered! Unlocked Active Skill: [${skillDef.nameEn}]!`
        : `Rune Stone shattered! Upgraded [${skillDef.nameEn}] by +1 level!`,
    };
  };

  const activateSkill = (skillId: SkillId): { ok: boolean; messageAr: string; messageEn: string } => {
    const snap = stateRef.current;
    const def = SKILL_DEFS.find((s) => s.id === skillId);
    if (!def || def.kind !== 'active') {
      return { ok: false, messageAr: 'مهارة غير صالحة.', messageEn: 'Invalid skill.' };
    }
    if (!snap.skills.unlockedActiveSkills.includes(skillId)) {
      return {
        ok: false,
        messageAr: 'هذه المهارة مغلقة. حطّم حجر رون لفتحها أولًا.',
        messageEn: 'Skill locked. Shatter a Rune Stone to unlock it first.',
      };
    }
    const cd = snap.skills.cooldownUntil[skillId];
    if (isIsoActive(cd)) {
      return {
        ok: false,
        messageAr: 'المهارة في فترة انتظار حاليًا.',
        messageEn: 'Skill is currently on cooldown.',
      };
    }

    const nextCd = new Date(Date.now() + (def.cooldownHours ?? 24) * 60 * 60 * 1000).toISOString();

    if (skillId === 'shadow_exchange') {
      const today = getLocalDateKey();
      const tomorrow = addDaysToDateKey(today, 1);
      let moved = 0;
      setState((prev) => {
        const updatedQuests = prev.quests.map((q) => {
          if (q.status === 'pending' && q.scheduledDate <= today) {
            moved += 1;
            return { ...q, scheduledDate: tomorrow };
          }
          return q;
        });
        return {
          ...prev,
          quests: updatedQuests,
          penaltyZone: { ...prev.penaltyZone, active: false },
          skills: {
            ...prev.skills,
            cooldownUntil: { ...prev.skills.cooldownUntil, [skillId]: nextCd },
          },
        };
      });
      playSystemSound('awaken', snap.player.soundEnabled);
      return {
        ok: true,
        messageAr: `تم تفعيل «تبادل الظلال»: ترحيل ${moved} مهام إلى الغد بأمان دون عقوبة!`,
        messageEn: `Shadow Exchange activated: Safely shifted ${moved} pending quests to tomorrow!`,
      };
    }

    if (skillId === 'monarchs_domain') {
      const domainUntil = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      setState((prev) => ({
        ...prev,
        activeBuffs: { ...prev.activeBuffs, monarchsDomainUntil: domainUntil },
        skills: {
          ...prev.skills,
          cooldownUntil: { ...prev.skills.cooldownUntil, [skillId]: nextCd },
        },
      }));
      playSystemSound('level_up', snap.player.soundEnabled);
      return {
        ok: true,
        messageAr: 'تم بسط «نطاق العاهل»: تضاعفت قوة جيش الظلال (×2) لمدة 60 دقيقة!',
        messageEn: 'Monarch’s Domain unleashed: Shadow Army bonuses doubled (2x) for 60 minutes!',
      };
    }

    if (skillId === 'rulers_authority') {
      setState((prev) => {
        const { updatedPlayer } = applyXpToPlayer(prev.player, 50, 'discipline', false);
        return {
          ...prev,
          player: { ...updatedPlayer, gold: updatedPlayer.gold + 30 },
          skills: {
            ...prev.skills,
            cooldownUntil: { ...prev.skills.cooldownUntil, [skillId]: nextCd },
          },
        };
      });
      playSystemSound('pass', snap.player.soundEnabled);
      return {
        ok: true,
        messageAr: 'تم تفعيل «سلطة الحاكم»: +50 XP و +30 ذهب فوري!',
        messageEn: 'Ruler’s Authority activated: +50 XP & +30 Gold granted instantly!',
      };
    }

    // stealth
    const shieldUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    setState((prev) => ({
      ...prev,
      penaltyZone: { ...prev.penaltyZone, active: false },
      activeBuffs: { ...prev.activeBuffs, stealthShieldUntil: shieldUntil },
      skills: {
        ...prev.skills,
        cooldownUntil: { ...prev.skills.cooldownUntil, [skillId]: nextCd },
      },
    }));
    playSystemSound('awaken', snap.player.soundEnabled);
    return {
      ok: true,
      messageAr: 'تم تفعيل «التسلل»: حماية 24 ساعة ضد منطقة العقاب!',
      messageEn: 'Stealth activated: 24-hour immunity shield against the Penalty Zone!',
    };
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

  const todayProtocolLog: DailyProtocolLog = state.protocolLogsByDate[todayKey] ?? {
    dateKey: todayKey,
    completedHabitIds: [],
    rewardClaimed: false,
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
      todayProtocolLog,
      toggleProtocolHabit,
      addProtocolHabit,
      deleteProtocolHabit,
      activateSafeRestDay,
      clearPenaltyZone,
      triggerPenaltyZonePreview,
      allocateAbilityPoint,
      buySystemItem,
      useInventoryItem,
      startJobChangeTrial,
      completeJobChange,
      startEmergencyQuest,
      completeEmergencyQuest,
      abandonEmergencyQuest,
      extractShadow,
      upgradeShadow,
      renameShadow,
      dismissShadow,
      shatterRuneStone,
      activateSkill,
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
      todayProtocolLog,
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
