import React, { useMemo } from 'react';
import {
  Activity,
  BellRing,
  BookOpen,
  Check,
  CheckCircle2,
  Cpu,
  Dumbbell,
  Flame,
  Moon,
  Plus,
  Shield,
  Star,
  Sun,
  Trophy,
  Zap,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import {
  addDaysToDateKey,
  ATTRIBUTE_META,
  computeStreaks,
  getLocalDateKey,
  getNextRankTier,
  getRankForLevel,
  getRankTier,
  getTitleById,
  getXpRequiredForAttributeLevel,
  getXpRequiredForLevel,
  MAX_LEVEL,
} from '../lib/progression';
import { DAILY_SYSTEM_CHALLENGE_LIMIT } from '../lib/systemChallenges';
import type { AttributeKey, NavSection, Quest } from '../types/system';
import { SystemHeaderBox, SystemWindowFrame } from './SystemFrame';

interface StatusViewProps {
  onNavigate: (section: NavSection) => void;
  onOpenCreateQuest: () => void;
  onStartTrial: (quest: Quest) => void;
  onOpenRitual: (mode: 'morning' | 'evening') => void;
  onOpenQuickCapture: () => void;
}

const ATTRIBUTE_ICONS: Record<AttributeKey, React.ComponentType<{ className?: string }>> = {
  academic: BookOpen,
  physical: Dumbbell,
  skills: Cpu,
  discipline: Shield,
};

const ATTRIBUTE_CODE: Record<AttributeKey, string> = {
  academic: 'INT',
  physical: 'STR',
  skills: 'AGI',
  discipline: 'VIT',
};

const MICRO_HEAT_COLORS = ['#061A3B', '#0E4429', '#006D32', '#26A641', '#39D353'];

export function StatusView({
  onNavigate,
  onOpenCreateQuest,
  onStartTrial,
  onOpenRitual,
  onOpenQuickCapture,
}: StatusViewProps) {
  const {
    state,
    todayChallengeLog,
    todayRitual,
    triggerSystemChallenge,
    respondToSystemChallenge,
    completeSystemChallenge,
  } = useSystem();
  const { player, quests, focusSessions, activityByDate } = state;
  const lang = player.language;
  const copy = getCopy(lang);

  const isMaxLevel = player.level >= MAX_LEVEL;
  const requiredXp = getXpRequiredForLevel(player.level);
  const xpPercent = isMaxLevel ? 100 : Math.min(100, Math.round((player.currentXp / requiredXp) * 100));
  const xpRemaining = isMaxLevel ? 0 : Math.max(0, requiredXp - player.currentXp);

  const rankTier = getRankTier(player.rank);
  const nextRankTier = getNextRankTier(player.rank);
  const equippedTitle = getTitleById(player.equippedTitleId, player.customTitles);
  const { currentStreak } = computeStreaks(activityByDate);

  const completedTotal = quests.filter((q) => q.status === 'completed').length;
  const totalFocusMinutes = focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  const todayKey = getLocalDateKey();
  const todayCompleted = activityByDate[todayKey]?.questsCompleted ?? 0;
  const quotaPct = Math.min(100, Math.round((todayCompleted / Math.max(1, player.dailyQuota)) * 100));

  const todayQuests = quests
    .filter((q) => q.scheduledDate === todayKey)
    .sort((a, b) => (a.scheduledTime ?? '99:99').localeCompare(b.scheduledTime ?? '99:99'));
  const todayPending = todayQuests.filter((q) => q.status === 'pending');
  const displayQuests =
    todayQuests.length > 0
      ? todayQuests.slice(0, 6)
      : quests.filter((q) => q.status === 'pending').slice(0, 5);

  const issuedTodayCount = todayChallengeLog.issuedTemplateIds.length;
  const canSummonMore = issuedTodayCount < DAILY_SYSTEM_CHALLENGE_LIMIT;

  // Compact 28-day GitHub-style micro consistency strip
  const microDays = useMemo(() => {
    return Array.from({ length: 28 }, (_, idx) => {
      const dateKey = addDaysToDateKey(todayKey, idx - 27);
      const xp = activityByDate[dateKey]?.xpEarned ?? 0;
      const level = xp === 0 ? 0 : xp < 50 ? 1 : xp < 120 ? 2 : xp < 220 ? 3 : 4;
      return { dateKey, xp, level };
    });
  }, [todayKey, activityByDate]);

  const upcomingLevels = Array.from({ length: 5 }, (_, idx) => {
    const lv = player.level + idx;
    const nextLv = lv + 1;
    const currentLvRank = getRankForLevel(lv);
    const nextLvRank = getRankForLevel(nextLv);
    return {
      level: lv,
      nextLevel: nextLv,
      xpNeeded: getXpRequiredForLevel(lv),
      isCurrent: idx === 0,
      promotedRank: nextLvRank !== currentLvRank ? getRankTier(nextLvRank) : null,
    };
  }).filter((row) => row.nextLevel <= MAX_LEVEL);

  const attrKeys: AttributeKey[] = ['physical', 'discipline', 'skills', 'academic'];

  const dialR = 20;
  const dialCirc = 2 * Math.PI * dialR;
  const focusDialProgress = Math.min(1, totalFocusMinutes / 60);
  const dialOffset = dialCirc * (1 - focusDialProgress);

  return (
    <div className="space-y-6">
      {/* PRIMARY [ STATUS ] ARCHITECTURAL GLASS WINDOW */}
      <SystemWindowFrame spatialTilt showTopCrest innerClassName="space-y-6">
        <SystemHeaderBox
          title={copy.status.statusHeader}
          subtitle={lang === 'ar' ? copy.status.statusHeaderEn : undefined}
          showExclamation={false}
        />

        {/* Hero Row: Crisp Level Display + Name / Rank / Title */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10 py-1">
          <div className="flex flex-col items-center justify-center shrink-0 min-w-[110px]">
            <div className="flex items-baseline gap-1">
              <span className="text-5xl sm:text-6xl font-extrabold font-display leading-none text-[#F4FBFF] tabular-nums tracking-tight">
                {player.level}
              </span>
              <span className="text-sm font-mono font-semibold text-[#6FA0CC] tabular-nums">
                /{MAX_LEVEL}
              </span>
            </div>
            <span className="text-[11px] font-mono font-semibold tracking-[0.22em] text-[#8CC2E8] mt-1.5 uppercase">
              {copy.status.levelWord}
            </span>
          </div>

          <div
            className="hidden sm:block w-px h-16 bg-[#00A3FF]/22"
            aria-hidden="true"
          />

          <div className="space-y-1.5 text-center sm:text-start min-w-0">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F4FBFF] truncate">
              {player.name || (lang === 'ar' ? 'اللاعب' : 'Player')}
            </h2>

            <div className="space-y-1 text-sm">
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <span className="text-xs font-mono text-[#6FA0CC]">
                  {copy.status.jobLabel}:
                </span>
                <span className="font-bold" style={{ color: rankTier.color }}>
                  {lang === 'ar' ? rankTier.labelAr : rankTier.labelEn}
                </span>
                <span className="text-xs font-mono text-[#6FA0CC] tabular-nums">
                  ({copy.common.lvShort} {rankTier.minLevel}–{rankTier.maxLevel})
                </span>
              </div>

              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <span className="text-xs font-mono text-[#6FA0CC]">
                  {copy.status.titleLabel}:
                </span>
                <span className="font-semibold" style={{ color: equippedTitle.accentColor }}>
                  {lang === 'ar' ? equippedTitle.nameAr : equippedTitle.nameEn}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Vitals Row: Daily Quota + XP Progress + Focus Dial */}
        <div className="sys-status-box p-4 sm:p-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 flex items-center gap-3">
              <div className="flex flex-col items-center shrink-0 w-9">
                <span className="text-base font-extrabold leading-none text-[#FB7185]" aria-hidden="true">
                  +
                </span>
                <span className="text-[10px] font-mono font-semibold text-[#FB7185] mt-0.5">
                  HP
                </span>
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium text-[#D6F2FF]">{copy.status.hpQuotaLabel}</span>
                  <span className="font-mono font-semibold text-[#FB7185]">
                    {todayCompleted} / {player.dailyQuota}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full sys-tube-red p-[1.5px] overflow-hidden">
                  <div
                    className="h-full rounded-full sys-tube-red-fill transition-all duration-500"
                    style={{ width: `${Math.max(quotaPct, todayCompleted > 0 ? 8 : 0)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-5 flex items-center gap-3">
              <div className="flex flex-col items-center shrink-0 w-9">
                <Zap className="w-4 h-4 text-[#38D4FF]" />
                <span className="text-[10px] font-mono font-semibold text-[#38D4FF] mt-0.5">
                  XP
                </span>
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium text-[#D6F2FF]">{copy.status.mpXpLabel}</span>
                  <span className="font-mono font-semibold text-[#5CE1FF]">
                    {isMaxLevel
                      ? `${copy.status.maxLevelLabel} · ${MAX_LEVEL}`
                      : `${player.currentXp} / ${requiredXp}`}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full sys-tube-blue p-[1.5px] overflow-hidden">
                  <div
                    className="h-full rounded-full sys-tube-blue-fill transition-all duration-500"
                    style={{ width: `${Math.max(xpPercent, player.currentXp > 0 ? 6 : 0)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-2 flex md:flex-col items-center justify-center gap-2.5 md:gap-1 border-t md:border-t-0 md:border-s border-[#9BE7FF]/20 pt-3 md:pt-0 md:ps-3">
              <div className="relative w-11 h-11 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
                  <circle
                    cx="24"
                    cy="24"
                    r={dialR}
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r={dialR}
                    fill="none"
                    stroke="#38D4FF"
                    strokeWidth="3.5"
                    strokeDasharray={dialCirc}
                    strokeDashoffset={dialOffset}
                    strokeLinecap="round"
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute text-[11px] font-mono font-bold text-[#F4FBFF] tabular-nums">
                  {totalFocusMinutes}
                </span>
              </div>
              <span className="text-[10px] font-mono text-[#8CC2E8] whitespace-nowrap">
                {copy.status.focusDialLabel}: {totalFocusMinutes} {copy.common.minutes}
              </span>
            </div>
          </div>
        </div>

        {/* Core Attributes Matrix */}
        <div className="sys-status-box p-4 sm:p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            {attrKeys.map((key) => {
              const attr = player.attributes[key];
              const meta = ATTRIBUTE_META[key];
              const Icon = ATTRIBUTE_ICONS[key];
              const attrReq = getXpRequiredForAttributeLevel(attr.level);
              const attrPct = Math.min(100, Math.round((attr.xp / attrReq) * 100));

              return (
                <div key={key} className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 text-[#8CC2E8] shrink-0" />
                      <span className="font-mono text-xs font-bold text-[#38D4FF]">
                        {ATTRIBUTE_CODE[key]}
                      </span>
                      <span className="text-sm font-semibold text-[#E8FAFF] truncate">
                        {copy.attributes[key]}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-2 font-mono tabular-nums shrink-0">
                      <span className="text-lg font-bold text-[#F4FBFF]">{attr.level}</span>
                      <span className="text-xs font-semibold text-[#4ADE80]">
                        (+{attr.xp} XP)
                      </span>
                    </div>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-[#072149]/80 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(attrPct, attr.xp > 0 ? 5 : 0)}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Unboxed Summary Strip + 28-Day GitHub Micro Contribution Strip */}
          <div className="pt-4 border-t border-[#9BE7FF]/20 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-[#8CC2E8] font-mono tabular-nums">
            <div className="flex items-center gap-2 flex-wrap">
              <span>{copy.status.totalXp}:</span>
              <span className="font-semibold text-[#F4FBFF]">{player.totalXp} XP</span>
              <span aria-hidden="true" className="text-[#38D4FF]/40">
                ·
              </span>
              <span>{copy.status.completedQuests}:</span>
              <span className="font-semibold text-[#4ADE80]">{completedTotal}</span>
              <span aria-hidden="true" className="text-[#38D4FF]/40">
                ·
              </span>
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-[#FBBF24]" />
                {copy.status.activeStreak}:{' '}
                <strong className="text-[#F4FBFF]">
                  {currentStreak} {currentStreak === 1 ? copy.common.day : copy.common.days}
                </strong>
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('review')}
              title={copy.review.heatmapTitle}
              className="inline-flex items-center gap-2 text-[#8CC2E8] hover:text-[#F4FBFF] transition-colors cursor-pointer self-start md:self-auto"
            >
              <Activity className="w-3.5 h-3.5 text-[#39D353]" />
              <span className="inline-flex items-center gap-[3px]" dir="ltr">
                {microDays.map((d) => (
                  <span
                    key={d.dateKey}
                    className="w-2.5 h-2.5 rounded-[2px] border border-[#9BE7FF]/15"
                    style={{ backgroundColor: MICRO_HEAT_COLORS[d.level] }}
                  />
                ))}
              </span>
            </button>
          </div>
        </div>
      </SystemWindowFrame>

      {/* Daily Rituals & Command Strip */}
      <section className="sys-panel rounded-lg p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-[#F4FBFF]">{copy.rituals.sectionTitle}</h3>
          <div className="flex items-center gap-2 text-xs text-[#6FA0CC] flex-wrap">
            <span>
              {todayRitual.morningCompletedAt ? copy.rituals.morningDone : copy.rituals.morningBtn}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {todayRitual.eveningCompletedAt ? copy.rituals.eveningDone : copy.rituals.eveningBtn}
            </span>
            {!isMaxLevel && nextRankTier && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {copy.status.xpRemaining}: {xpRemaining} XP
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onOpenRitual('morning')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              todayRitual.morningCompletedAt
                ? 'bg-[#072018] border-[#22C55E]/40 text-[#86EFAC]'
                : 'bg-[#051938]/70 hover:bg-[#082654]/85 border-[#1B4B8A] text-[#FDE68A]'
            }`}
          >
            {todayRitual.morningCompletedAt ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80]" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#FBBF24]" />
            )}
            <span>{copy.rituals.morningBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenRitual('evening')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              todayRitual.eveningCompletedAt
                ? 'bg-[#072018] border-[#22C55E]/40 text-[#86EFAC]'
                : 'bg-[#051938]/70 hover:bg-[#082654]/85 border-[#1B4B8A] text-[#C6E8FF]'
            }`}
          >
            {todayRitual.eveningCompletedAt ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80]" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[#818CF8]" />
            )}
            <span>{copy.rituals.eveningBtn}</span>
          </button>

          <button
            type="button"
            onClick={onOpenQuickCapture}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#051938]/70 hover:bg-[#082654]/85 border border-[#1B4B8A] text-xs font-medium text-[#C6E8FF] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-[#38D4FF]" />
            <span>
              {copy.quickCapture.triggerLabel}
              {state.inboxItems.length > 0 ? ` (${state.inboxItems.length})` : ''}
            </span>
          </button>
        </div>
      </section>

      {/* Random Daily System Challenges */}
      <section className="sys-panel rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#9BE7FF]/20">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Zap className="w-4 h-4 text-[#38D4FF] shrink-0" />
              <h3 className="text-base font-bold text-[#F4FBFF]">
                {copy.systemChallenges.sectionTitle}
              </h3>
              <span className="font-mono text-xs font-semibold text-[#38D4FF] tabular-nums">
                {issuedTodayCount}/{DAILY_SYSTEM_CHALLENGE_LIMIT}
              </span>
            </div>
            <p className="text-xs text-[#8CC2E8] leading-relaxed">
              {copy.systemChallenges.sectionSubtitle}
            </p>
          </div>

          <button
            type="button"
            disabled={!canSummonMore}
            onClick={() => triggerSystemChallenge()}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              canSummonMore
                ? 'sys-btn-primary cursor-pointer'
                : 'border border-[#1B4B8A] bg-[#041430]/55 text-[#6FA0CC] cursor-not-allowed'
            }`}
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>
              {canSummonMore
                ? copy.systemChallenges.summonNextBtn
                : copy.systemChallenges.allIssuedToday}
            </span>
          </button>
        </div>

        {todayChallengeLog.challenges.length === 0 ? (
          <div className="py-5 text-center space-y-1">
            <p className="text-sm text-[#8CC2E8]">{copy.systemChallenges.emptyToday}</p>
            <p className="text-xs text-[#6FA0CC]">{copy.systemChallenges.noRepeatNote}</p>
          </div>
        ) : (
          <div className="divide-y divide-[#9BE7FF]/18">
            {todayChallengeLog.challenges.map((ch) => {
              const title = lang === 'ar' ? ch.titleAr : ch.titleEn;
              const desc = lang === 'ar' ? ch.descriptionAr : ch.descriptionEn;
              const rewardTitle = lang === 'ar' ? ch.rewardTitleAr : ch.rewardTitleEn;
              const attrColor = ATTRIBUTE_META[ch.category].color;

              return (
                <div
                  key={ch.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-[#38D4FF] tabular-nums">
                        #{ch.slotIndex}
                      </span>
                      <p
                        className={`text-sm font-semibold ${
                          ch.status === 'completed'
                            ? 'text-[#6FA0CC] line-through'
                            : ch.status === 'declined'
                              ? 'text-[#6FA0CC]'
                              : 'text-[#F4FBFF]'
                        }`}
                      >
                        {title}
                      </p>
                    </div>
                    <p className="text-xs text-[#8CC2E8] leading-relaxed">{desc}</p>
                    <div className="flex items-center gap-2 text-xs text-[#6FA0CC] flex-wrap tabular-nums">
                      <span style={{ color: attrColor }} className="font-medium">
                        {copy.attributes[ch.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[#38D4FF] font-medium">
                        +{ch.xpReward} XP
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#4ADE80]">
                        {copy.systemChallenges.rewardTitleLabel}: [{rewardTitle}]
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {ch.status === 'pending_response' && (
                      <>
                        <button
                          type="button"
                          onClick={() => respondToSystemChallenge(ch.id, true)}
                          className="px-3 py-1.5 rounded-md sys-btn-primary text-xs font-semibold whitespace-nowrap cursor-pointer"
                        >
                          {copy.common.yes}
                        </button>
                        <button
                          type="button"
                          onClick={() => respondToSystemChallenge(ch.id, false)}
                          className="px-3 py-1.5 rounded-md border border-[#225CA6] text-xs font-medium text-[#C6E8FF] hover:text-white hover:bg-[#051B3B]/75 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {copy.common.no}
                        </button>
                      </>
                    )}

                    {ch.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => completeSystemChallenge(ch.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#072018] hover:bg-[#0D3527] border border-[#22C55E]/50 text-xs font-semibold text-[#4ADE80] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{copy.systemChallenges.completeChallengeBtn}</span>
                      </button>
                    )}

                    {ch.status === 'completed' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4ADE80] whitespace-nowrap">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{copy.systemChallenges.completedBadge}</span>
                      </span>
                    )}

                    {ch.status === 'declined' && (
                      <span className="text-xs font-medium text-[#6FA0CC] whitespace-nowrap">
                        {copy.systemChallenges.declinedBadge}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom 2-Column Split: Today's Missions + Upcoming XP Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 sys-panel rounded-lg p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#9BE7FF]/20">
            <h3 className="text-sm font-bold text-[#F4FBFF]">{copy.status.questInfoHeader}</h3>
            <button
              type="button"
              onClick={() => onNavigate('missions')}
              className="text-xs font-medium text-[#38D4FF] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.status.viewAllMissions}
            </button>
          </div>

          {displayQuests.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-[#8CC2E8] max-w-md mx-auto leading-relaxed">
                {copy.status.emptyToday}
              </p>
              <button
                type="button"
                onClick={onOpenCreateQuest}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md sys-btn-primary text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{copy.status.addFirstQuest}</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#9BE7FF]/18">
              {displayQuests.map((quest) => {
                const attrColor = ATTRIBUTE_META[quest.category].color;
                const isDone = quest.status === 'completed';
                const isTop3 = todayRitual.top3QuestIds.includes(quest.id);
                return (
                  <div
                    key={quest.id}
                    className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 ${
                            isDone
                              ? 'border-[#4ADE80] bg-[#4ADE80]/20 text-[#4ADE80]'
                              : 'border-[#5CE1FF]/55 bg-transparent'
                          }`}
                          aria-hidden="true"
                        >
                          {isDone && <Check className="w-3 h-3" />}
                        </span>
                        {isTop3 && (
                          <Star className="w-3.5 h-3.5 text-[#FBBF24] fill-[#FBBF24] shrink-0" />
                        )}
                        <p
                          className={`text-sm font-semibold truncate ${
                            isDone ? 'text-[#6FA0CC] line-through' : 'text-[#E8FAFF]'
                          }`}
                        >
                          {quest.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#6FA0CC] flex-wrap tabular-nums ps-6">
                        {isTop3 && (
                          <>
                            <span className="font-semibold text-[#FBBF24]">
                              {copy.rituals.top3Badge}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span style={{ color: attrColor }} className="font-medium">
                          {copy.attributes[quest.category]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[#38D4FF]">+{quest.xpReward} XP</span>
                        <span aria-hidden="true">·</span>
                        <span>{copy.difficulties[quest.difficulty]}</span>
                        {quest.scheduledTime && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{quest.scheduledTime}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {!isDone ? (
                      <button
                        type="button"
                        onClick={() => onStartTrial(quest)}
                        className="px-3.5 py-1.5 rounded-md bg-[#072149]/80 hover:bg-[#38D4FF] border border-[#1B4B8A] hover:border-transparent text-xs font-semibold text-[#D6F2FF] hover:text-[#021024] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copy.common.verifyAndComplete}
                      </button>
                    ) : (
                      <span className="font-mono text-xs font-semibold text-[#4ADE80] whitespace-nowrap shrink-0 tabular-nums">
                        [1/1] {copy.common.verified}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {todayPending.length > 0 && (
            <div className="pt-3 border-t border-[#9BE7FF]/20 text-xs text-[#8CC2E8] leading-relaxed">
              <span className="font-semibold text-[#38D4FF]">{copy.status.warningPrefix}</span>{' '}
              <span>{copy.status.warningText}</span>
            </div>
          )}
        </section>

        {/* Upcoming XP Curve */}
        <section className="lg:col-span-4 sys-panel rounded-lg p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#9BE7FF]/20">
            <h3 className="text-sm font-bold text-[#F4FBFF]">{copy.status.xpCurveTitle}</h3>
            <Trophy className="w-4 h-4 text-[#38D4FF] shrink-0" />
          </div>

          {upcomingLevels.length === 0 ? (
            <div className="py-4 text-center space-y-1.5">
              <p className="text-base font-bold text-[#4ADE80]">
                [SSS · {copy.common.lvShort} {MAX_LEVEL}]
              </p>
              <p className="text-xs text-[#8CC2E8]">{copy.status.pinnacleReached}</p>
            </div>
          ) : (
            <div className="divide-y divide-[#9BE7FF]/18">
              {upcomingLevels.map((row) => (
                <div
                  key={row.level}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs sm:text-sm tabular-nums"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`font-mono font-semibold whitespace-nowrap ${
                        row.isCurrent ? 'text-[#38D4FF]' : 'text-[#C6E8FF]'
                      }`}
                    >
                      {copy.common.lvShort} {row.level} → {row.nextLevel}
                    </span>
                    {row.promotedRank && (
                      <span
                        className="font-mono text-xs font-bold whitespace-nowrap"
                        style={{ color: row.promotedRank.color }}
                      >
                        · {row.promotedRank.rank}
                      </span>
                    )}
                    {row.nextLevel === MAX_LEVEL && (
                      <span className="font-mono text-xs font-bold text-[#FBBF24] whitespace-nowrap">
                        · MAX
                      </span>
                    )}
                  </div>
                  <span
                    className={`font-mono font-medium whitespace-nowrap ${
                      row.isCurrent ? 'text-[#F4FBFF]' : 'text-[#6FA0CC]'
                    }`}
                  >
                    {row.xpNeeded} XP
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
