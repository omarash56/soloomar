import React from 'react';
import {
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

  // Circular radial gauge geometry (inspired by IMG_0527 FATIGUE dial)
  const dialR = 20;
  const dialCirc = 2 * Math.PI * dialR;
  const focusDialProgress = Math.min(1, totalFocusMinutes / 60);
  const dialOffset = dialCirc * (1 - focusDialProgress);

  return (
    <div className="space-y-8">
      {/* PRIMARY SOLO LEVELING [ STATUS ] HOLOGRAM WINDOW — Directly modeled after IMG_0527 */}
      <SystemWindowFrame spatialTilt showTopCrest innerClassName="space-y-6">
        {/* Centered Hairline [ STATUS ] Header Box */}
        <SystemHeaderBox
          title={copy.status.statusHeader}
          subtitle={lang === 'ar' ? copy.status.statusHeaderEn : undefined}
          showExclamation={false}
        />

        {/* Hero Row: Giant Glowing LEVEL Numeral + Player Name / JOB (RANK) / TITLE */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10 py-1">
          {/* Radiant Level Display */}
          <div className="flex flex-col items-center justify-center shrink-0 min-w-[116px]">
            <div className="flex items-baseline gap-1">
              <span className="text-6xl sm:text-7xl font-black font-display leading-none text-white sys-text-glow tabular-nums tracking-tight">
                {player.level}
              </span>
              <span className="text-sm font-mono font-bold text-[#7EA8D6] tabular-nums">
                /{MAX_LEVEL}
              </span>
            </div>
            <span className="text-[11px] font-mono font-bold tracking-[0.26em] text-[#B8E6FF] mt-1.5 uppercase">
              {copy.status.levelWord}
            </span>
          </div>

          {/* Vertical Hairline Divider on Desktop */}
          <div
            className="hidden sm:block w-px h-20 bg-gradient-to-b from-transparent via-[#A6ECFF]/50 to-transparent"
            aria-hidden="true"
          />

          {/* Player Name, Rank & Equipped Title */}
          <div className="space-y-2 text-center sm:text-start min-w-0">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#F4FBFF] sys-text-glow-soft truncate">
              {player.name || (lang === 'ar' ? 'اللاعب' : 'Player')}
            </h2>

            <div className="space-y-1 text-sm">
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <span className="text-xs font-mono tracking-wider text-[#8CC0E6]">
                  {copy.status.jobLabel}:
                </span>
                <span
                  className="font-extrabold tracking-wide"
                  style={{
                    color: rankTier.color,
                    textShadow: `0 0 14px ${rankTier.glow}`,
                  }}
                >
                  {lang === 'ar' ? rankTier.labelAr : rankTier.labelEn}
                </span>
                <span className="text-xs font-mono text-[#7EA8D6] tabular-nums">
                  ({copy.common.lvShort} {rankTier.minLevel}–{rankTier.maxLevel})
                </span>
              </div>

              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <span className="text-xs font-mono tracking-wider text-[#8CC0E6]">
                  {copy.status.titleLabel}:
                </span>
                <span
                  className="font-bold sys-text-glow-soft"
                  style={{ color: equippedTitle.accentColor }}
                >
                  {lang === 'ar' ? equippedTitle.nameAr : equippedTitle.nameEn}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* INNER HAIRLINE BOX 1: Vitals Tubes (Daily Quota Crimson Tube + XP Cyan Tube + Focus Radial Dial — IMG_0527) */}
        <div className="sys-status-box p-4 sm:p-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            {/* Crimson Tubular Bar: Daily Quota Vitality (matching IMG_0527 crimson HP bar) */}
            <div className="md:col-span-5 flex items-center gap-3.5">
              <div className="flex flex-col items-center shrink-0 w-10">
                <span className="text-lg font-black leading-none sys-text-glow-red" aria-hidden="true">
                  +
                </span>
                <span className="text-[10px] font-mono font-bold text-[#FF6B81] mt-0.5 tracking-wider">
                  HP
                </span>
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-semibold text-[#E8F6FF]">{copy.status.hpQuotaLabel}</span>
                  <span className="font-mono font-bold text-[#FF7A8F]">
                    {todayCompleted} / {player.dailyQuota}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full sys-tube-red p-[2px] overflow-hidden">
                  <div
                    className="h-full rounded-full sys-tube-red-fill transition-all duration-500"
                    style={{ width: `${Math.max(quotaPct, todayCompleted > 0 ? 8 : 0)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Cyan Tubular Bar: Level XP Energy (matching IMG_0527 MP bar) */}
            <div className="md:col-span-5 flex items-center gap-3.5">
              <div className="flex flex-col items-center shrink-0 w-10">
                <Zap className="w-4 h-4 text-[#5CE1FF]" />
                <span className="text-[10px] font-mono font-bold text-[#5CE1FF] mt-0.5 tracking-wider">
                  XP
                </span>
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-semibold text-[#E8F6FF]">{copy.status.mpXpLabel}</span>
                  <span className="font-mono font-bold text-[#9BEBFF]">
                    {isMaxLevel
                      ? `${copy.status.maxLevelLabel} · ${MAX_LEVEL}`
                      : `${player.currentXp} / ${requiredXp}`}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full sys-tube-blue p-[2px] overflow-hidden">
                  <div
                    className="h-full rounded-full sys-tube-blue-fill transition-all duration-500"
                    style={{ width: `${Math.max(xpPercent, player.currentXp > 0 ? 6 : 0)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Circular Radial Focus Dial (matching IMG_0527 FATIGUE ring on the right) */}
            <div className="md:col-span-2 flex md:flex-col items-center justify-center gap-3 md:gap-1 border-t md:border-t-0 md:border-s border-[#9BE7FF]/20 pt-3 md:pt-0 md:ps-3">
              <div className="relative w-12 h-12 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
                  <circle
                    cx="24"
                    cy="24"
                    r={dialR}
                    fill="none"
                    stroke="rgba(180,235,255,0.2)"
                    strokeWidth="4"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r={dialR}
                    fill="none"
                    stroke="#E8FAFF"
                    strokeWidth="4"
                    strokeDasharray={dialCirc}
                    strokeDashoffset={dialOffset}
                    strokeLinecap="round"
                    className="drop-shadow-[0_0_6px_rgba(92,225,255,0.85)] transition-all duration-500"
                  />
                </svg>
                <span className="absolute text-[11px] font-mono font-extrabold text-white tabular-nums">
                  {totalFocusMinutes}
                </span>
              </div>
              <span className="text-[10px] font-mono tracking-wider text-[#B6E4FF] whitespace-nowrap">
                {copy.status.focusDialLabel}: {totalFocusMinutes} {copy.common.minutes}
              </span>
            </div>
          </div>
        </div>

        {/* INNER HAIRLINE BOX 2: Core Attributes Matrix with Radiant Green (+XP) Bonuses (IMG_0527) */}
        <div className="sys-status-box p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
            {attrKeys.map((key) => {
              const attr = player.attributes[key];
              const meta = ATTRIBUTE_META[key];
              const Icon = ATTRIBUTE_ICONS[key];
              const attrReq = getXpRequiredForAttributeLevel(attr.level);
              const attrPct = Math.min(100, Math.round((attr.xp / attrReq) * 100));

              return (
                <div key={key} className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 text-[#DCF6FF] shrink-0 opacity-90" />
                      <span className="font-mono text-xs font-extrabold tracking-wider text-[#8EDBFF]">
                        {ATTRIBUTE_CODE[key]}:
                      </span>
                      <span className="text-sm font-bold text-[#F4FBFF] truncate">
                        {copy.attributes[key]}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-2 font-mono tabular-nums shrink-0">
                      <span className="text-xl font-black text-white sys-text-glow-soft">
                        {attr.level}
                      </span>
                      <span className="text-xs font-bold sys-text-glow-green">
                        (+{attr.xp} XP)
                      </span>
                    </div>
                  </div>

                  {/* Slim luminous progress bar */}
                  <div className="h-1.5 w-full bg-[#020A18]/80 border border-[#9BE7FF]/25 overflow-hidden">
                    <div
                      className="h-full transition-all duration-500"
                      style={{
                        width: `${Math.max(attrPct, attr.xp > 0 ? 5 : 0)}%`,
                        backgroundColor: meta.color,
                        boxShadow: `0 0 10px ${meta.color}`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Unboxed Inline Summary Strip (Zero-pill clean metadata) */}
          <div className="pt-4 border-t border-[#9BE7FF]/20 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9CCAF0] font-mono tabular-nums">
            <div className="flex items-center gap-2 flex-wrap">
              <span>{copy.status.totalXp}:</span>
              <span className="font-bold text-white">{player.totalXp} XP</span>
              <span aria-hidden="true" className="text-[#4B82B8]">
                ·
              </span>
              <span>{copy.status.completedQuests}:</span>
              <span className="font-bold text-[#67FF9A]">{completedTotal}</span>
              <span aria-hidden="true" className="text-[#4B82B8]">
                ·
              </span>
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-[#FBBF24]" />
                {copy.status.activeStreak}:{' '}
                <strong className="text-white">
                  {currentStreak} {currentStreak === 1 ? copy.common.day : copy.common.days}
                </strong>
              </span>
            </div>

            <div className="text-[#7FE4FF] flex items-center gap-2 flex-wrap">
              {isMaxLevel ? (
                <strong className="text-[#4ADE80]">{copy.status.pinnacleReached}</strong>
              ) : (
                <>
                  <span>
                    {copy.status.xpRemaining}: <strong className="text-white">{xpRemaining} XP</strong>
                  </span>
                  {nextRankTier && (
                    <>
                      <span aria-hidden="true" className="text-[#4B82B8]">
                        ·
                      </span>
                      <span>
                        {copy.status.nextRankLabel}:{' '}
                        <strong style={{ color: nextRankTier.color }}>{nextRankTier.rank}</strong> (
                        {copy.common.lvShort} {nextRankTier.minLevel})
                      </span>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </SystemWindowFrame>

      {/* Feature #6 & #4: Daily Rituals Command Strip (Morning Briefing, Evening Shutdown, Quick Capture) */}
      <section className="sys-panel rounded-xs p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-extrabold text-[#F4FBFF]">{copy.rituals.sectionTitle}</h3>
          <div className="flex items-center gap-2 text-xs text-[#8AB3D8] flex-wrap">
            <span>
              {todayRitual.morningCompletedAt ? copy.rituals.morningDone : copy.rituals.morningBtn}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {todayRitual.eveningCompletedAt ? copy.rituals.eveningDone : copy.rituals.eveningBtn}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => onOpenRitual('morning')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xs border text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              todayRitual.morningCompletedAt
                ? 'bg-[#041F1B]/80 border-[#4ADE80]/55 text-[#86EFAC]'
                : 'bg-[#061C3B]/80 hover:bg-[#0B2E5E] border-[#FBBF24]/55 text-[#FDE68A]'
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
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xs border text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              todayRitual.eveningCompletedAt
                ? 'bg-[#041F1B]/80 border-[#4ADE80]/55 text-[#86EFAC]'
                : 'bg-[#051833]/85 hover:bg-[#0A2954] border-[#5CE1FF]/45 text-[#DCF6FF]'
            }`}
          >
            {todayRitual.eveningCompletedAt ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80]" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[#5CE1FF]" />
            )}
            <span>{copy.rituals.eveningBtn}</span>
          </button>

          <button
            type="button"
            onClick={onOpenQuickCapture}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xs bg-[#030D20]/80 hover:bg-[#071D3F] border border-[#9BE7FF]/30 text-xs font-semibold text-[#C6E8FF] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-[#5CE1FF]" />
            <span>
              {copy.quickCapture.triggerLabel}
              {state.inboxItems.length > 0 ? ` (${state.inboxItems.length})` : ''}
            </span>
          </button>
        </div>
      </section>

      {/* Random Daily System Challenges (4 unique alerts/day, separate from user quests) */}
      <section className="sys-panel rounded-xs p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#9BE7FF]/20">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Zap className="w-4 h-4 text-[#5CE1FF] shrink-0" />
              <h3 className="text-lg font-extrabold text-[#F4FBFF] sys-text-glow-soft">
                {copy.systemChallenges.sectionTitle}
              </h3>
              <span className="font-mono text-xs font-bold text-[#5CE1FF] tabular-nums">
                [{issuedTodayCount}/{DAILY_SYSTEM_CHALLENGE_LIMIT}]
              </span>
            </div>
            <p className="text-xs md:text-sm text-[#9BC6E8] leading-relaxed">
              {copy.systemChallenges.sectionSubtitle}
            </p>
          </div>

          <button
            type="button"
            disabled={!canSummonMore}
            onClick={() => triggerSystemChallenge()}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xs text-xs font-extrabold transition-all whitespace-nowrap shrink-0 ${
              canSummonMore
                ? 'sys-btn-primary cursor-pointer'
                : 'border border-[#26548A]/60 bg-[#030D1E]/60 text-[#668EB8] cursor-not-allowed'
            }`}
          >
            <BellRing className="w-4 h-4" />
            <span>
              {canSummonMore
                ? copy.systemChallenges.summonNextBtn
                : copy.systemChallenges.allIssuedToday}
            </span>
          </button>
        </div>

        {todayChallengeLog.challenges.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <p className="text-sm text-[#9BC6E8]">{copy.systemChallenges.emptyToday}</p>
            <p className="text-xs text-[#6B9AC4]">{copy.systemChallenges.noRepeatNote}</p>
          </div>
        ) : (
          <div className="divide-y divide-[#9BE7FF]/15">
            {todayChallengeLog.challenges.map((ch) => {
              const title = lang === 'ar' ? ch.titleAr : ch.titleEn;
              const desc = lang === 'ar' ? ch.descriptionAr : ch.descriptionEn;
              const rewardTitle = lang === 'ar' ? ch.rewardTitleAr : ch.rewardTitleEn;
              const attrColor = ATTRIBUTE_META[ch.category].color;

              return (
                <div
                  key={ch.id}
                  className="py-4 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs text-[#5CE1FF] tabular-nums">
                        #{ch.slotIndex}
                      </span>
                      <p
                        className={`text-sm md:text-base font-bold ${
                          ch.status === 'completed'
                            ? 'text-[#7EA8D6] line-through'
                            : ch.status === 'declined'
                              ? 'text-[#6284AA]'
                              : 'text-[#F4FBFF]'
                        }`}
                      >
                        {title}
                      </p>
                    </div>
                    <p className="text-xs text-[#9BC6E8] leading-relaxed">{desc}</p>
                    <div className="flex items-center gap-2 text-xs text-[#8AB3D8] flex-wrap tabular-nums">
                      <span style={{ color: attrColor }} className="font-semibold">
                        {copy.attributes[ch.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[#5CE1FF] font-semibold">
                        +{ch.xpReward} XP
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#67FF9A]">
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
                          className="px-3.5 py-2 rounded-xs sys-btn-primary text-xs font-extrabold whitespace-nowrap cursor-pointer"
                        >
                          {copy.common.yes}
                        </button>
                        <button
                          type="button"
                          onClick={() => respondToSystemChallenge(ch.id, false)}
                          className="px-3.5 py-2 rounded-xs border border-[#9BE7FF]/35 text-xs font-semibold text-[#B6E2FF] hover:text-white hover:border-[#9BE7FF]/70 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {copy.common.no}
                        </button>
                      </>
                    )}

                    {ch.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => completeSystemChallenge(ch.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xs bg-[#082A20]/80 hover:bg-[#0D4132] border border-[#67FF9A]/65 text-xs font-bold text-[#67FF9A] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{copy.systemChallenges.completeChallengeBtn}</span>
                      </button>
                    )}

                    {ch.status === 'completed' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#67FF9A] whitespace-nowrap">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{copy.systemChallenges.completedBadge}</span>
                      </span>
                    )}

                    {ch.status === 'declined' && (
                      <span className="text-xs font-semibold text-[#6284AA] whitespace-nowrap">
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

      {/* Bottom 2-Column Split: QUEST INFO Checklist + Upcoming XP Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 sys-panel rounded-xs p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#9BE7FF]/20">
            <SystemHeaderBox title={copy.status.questInfoHeader} compact />
            <button
              type="button"
              onClick={() => onNavigate('missions')}
              className="text-xs font-bold text-[#5CE1FF] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.status.viewAllMissions}
            </button>
          </div>

          <div className="text-center">
            <span className="inline-block text-sm font-extrabold tracking-[0.2em] text-[#B6F0FF] sys-text-glow-soft pb-1 border-b-2 border-double border-[#5CE1FF]/70">
              {copy.status.goalHeading}
            </span>
          </div>

          {displayQuests.length === 0 ? (
            <div className="py-8 text-center space-y-4">
              <p className="text-sm text-[#9BC6E8] max-w-md mx-auto leading-relaxed">
                {copy.status.emptyToday}
              </p>
              <button
                type="button"
                onClick={onOpenCreateQuest}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xs sys-btn-primary text-sm font-extrabold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{copy.status.addFirstQuest}</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#9BE7FF]/15">
              {displayQuests.map((quest) => {
                const attrColor = ATTRIBUTE_META[quest.category].color;
                const isDone = quest.status === 'completed';
                const isTop3 = todayRitual.top3QuestIds.includes(quest.id);
                return (
                  <div
                    key={quest.id}
                    className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-4 h-4 border flex items-center justify-center shrink-0 ${
                            isDone
                              ? 'border-[#67FF9A] bg-[#67FF9A]/20 text-[#67FF9A]'
                              : 'border-[#B8EEFF]/75 bg-[#020A18]/75'
                          }`}
                          aria-hidden="true"
                        >
                          {isDone && <Check className="w-3 h-3" />}
                        </span>
                        {isTop3 && (
                          <Star className="w-3.5 h-3.5 text-[#FBBF24] fill-[#FBBF24] shrink-0" />
                        )}
                        <p
                          className={`text-base font-bold truncate ${
                            isDone ? 'text-[#7EA8D6] line-through' : 'text-[#F4FBFF]'
                          }`}
                        >
                          {quest.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#8AB3D8] flex-wrap tabular-nums ps-6">
                        {isTop3 && (
                          <>
                            <span className="font-bold text-[#FBBF24]">
                              {copy.rituals.top3Badge}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span style={{ color: attrColor }} className="font-semibold">
                          {copy.attributes[quest.category]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[#5CE1FF]">+{quest.xpReward} XP</span>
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
                        className="px-4 py-2 rounded-xs bg-[#061C3B]/80 hover:bg-[#D4F4FF] border border-[#7CE6FF]/55 hover:border-white text-xs font-bold text-[#EDF8FF] hover:text-[#020816] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copy.common.verifyAndComplete}
                      </button>
                    ) : (
                      <span className="font-mono text-xs font-bold sys-text-glow-green whitespace-nowrap shrink-0 tabular-nums">
                        [1/1] {copy.common.verified}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {todayPending.length > 0 && (
            <div className="pt-4 border-t border-[#9BE7FF]/20 text-center text-xs text-[#9BC6E8] leading-relaxed">
              <span className="font-extrabold text-[#5CE1FF] sys-text-glow-soft">
                {copy.status.warningPrefix}
              </span>{' '}
              <span>{copy.status.warningText}</span>
            </div>
          )}
        </section>

        {/* Upcoming XP Curve Reference */}
        <section className="lg:col-span-4 sys-panel rounded-xs p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#9BE7FF]/20">
            <h3 className="text-base font-extrabold text-[#F4FBFF]">{copy.status.xpCurveTitle}</h3>
            <Trophy className="w-4 h-4 text-[#5CE1FF] shrink-0" />
          </div>

          {upcomingLevels.length === 0 ? (
            <div className="py-4 text-center space-y-1.5">
              <p className="text-base font-extrabold text-[#4ADE80] sys-text-glow-green">
                [SSS · {copy.common.lvShort} {MAX_LEVEL}]
              </p>
              <p className="text-xs text-[#9BC6E8]">{copy.status.pinnacleReached}</p>
            </div>
          ) : (
            <div className="divide-y divide-[#9BE7FF]/15">
              {upcomingLevels.map((row) => (
                <div
                  key={row.level}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-sm tabular-nums"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`font-mono font-bold whitespace-nowrap ${
                        row.isCurrent ? 'text-[#5CE1FF] sys-text-glow-soft' : 'text-[#C6E8FF]'
                      }`}
                    >
                      {copy.common.lvShort} {row.level} → {row.nextLevel}
                    </span>
                    {row.promotedRank && (
                      <span
                        className="font-mono text-xs font-extrabold whitespace-nowrap"
                        style={{ color: row.promotedRank.color }}
                      >
                        · {row.promotedRank.rank}
                      </span>
                    )}
                    {row.nextLevel === MAX_LEVEL && (
                      <span className="font-mono text-xs font-extrabold text-[#FBBF24] whitespace-nowrap">
                        · MAX
                      </span>
                    )}
                  </div>
                  <span
                    className={`font-mono font-semibold whitespace-nowrap ${
                      row.isCurrent ? 'text-white' : 'text-[#8AB3D8]'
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
