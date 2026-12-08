import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Coins,
  Flame,
  GitCommitHorizontal,
  Moon,
  Target,
  Timer,
  Trophy,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import {
  addDaysToDateKey,
  ATTRIBUTE_META,
  computeStreaks,
  getLocalDateKey,
} from '../lib/progression';
import type { AttributeKey } from '../types/system';

const GITHUB_CONTRIB_COLORS = ['#061A3B', '#0E4429', '#006D32', '#26A641', '#39D353'];

export function ReviewView() {
  const { state } = useSystem();
  const { player, activityByDate, dailyRitualsByDate, quests, focusSessions, rewardHistory } = state;
  const lang = player.language;
  const copy = getCopy(lang);

  const todayKey = getLocalDateKey();
  const { currentStreak, bestStreak, activeDaysCount } = computeStreaks(activityByDate);

  const todayActivity = activityByDate[todayKey] ?? {
    dateKey: todayKey,
    questsCompleted: 0,
    focusMinutes: 0,
    xpEarned: 0,
  };

  const quotaPercent = Math.min(
    100,
    Math.round((todayActivity.questsCompleted / Math.max(1, player.dailyQuota)) * 100)
  );

  // Last 7 days XP data
  const last7Days = useMemo(() => {
    const items = Array.from({ length: 7 }, (_, idx) => {
      const dateKey = addDaysToDateKey(todayKey, idx - 6);
      const [y, m, d] = dateKey.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const label = dt.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
        weekday: 'short',
      });
      const rec = activityByDate[dateKey];
      return {
        dateKey,
        label,
        xp: rec?.xpEarned ?? 0,
        quests: rec?.questsCompleted ?? 0,
      };
    });
    const maxXp = Math.max(100, ...items.map((i) => i.xp));
    return { items, maxXp };
  }, [todayKey, lang, activityByDate]);

  // Full 20-week (140-day) GitHub-style Contribution Graph
  const { contributionWeeks, monthHeaders, totalWindowXp } = useMemo(() => {
    const totalDays = 140;
    const days = Array.from({ length: totalDays }, (_, idx) => {
      const dateKey = addDaysToDateKey(todayKey, idx - (totalDays - 1));
      const rec = activityByDate[dateKey];
      const xp = rec?.xpEarned ?? 0;
      const intensity = xp === 0 ? 0 : xp < 50 ? 1 : xp < 120 ? 2 : xp < 220 ? 3 : 4;
      const [y, m, d] = dateKey.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return {
        dateKey,
        monthKey: `${y}-${m}`,
        monthLabel: dt.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { month: 'short' }),
        xp,
        quests: rec?.questsCompleted ?? 0,
        focusMinutes: rec?.focusMinutes ?? 0,
        intensity,
      };
    });

    const weeks: Array<typeof days> = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }

    const headers: Array<{ weekIndex: number; label: string }> = [];
    let lastMonth = '';
    weeks.forEach((week, idx) => {
      const first = week[0];
      if (first && first.monthKey !== lastMonth) {
        lastMonth = first.monthKey;
        headers.push({ weekIndex: idx, label: first.monthLabel });
      }
    });

    const sumXp = days.reduce((acc, d) => acc + d.xp, 0);
    return { contributionWeeks: weeks, monthHeaders: headers, totalWindowXp: sumXp };
  }, [todayKey, activityByDate, lang]);

  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [hoveredDateKey, setHoveredDateKey] = useState<string | null>(null);

  const inspectedDateKey = hoveredDateKey ?? selectedDateKey;
  const inspectedActivity = activityByDate[inspectedDateKey] ?? {
    dateKey: inspectedDateKey,
    questsCompleted: 0,
    focusMinutes: 0,
    xpEarned: 0,
  };

  // Items completed on the clicked/selected day (GitHub daily contribution drilldown)
  const selectedDayQuests = useMemo(
    () =>
      quests.filter(
        (q) =>
          q.status === 'completed' &&
          (q.completedAt?.slice(0, 10) === selectedDateKey || q.scheduledDate === selectedDateKey)
      ),
    [quests, selectedDateKey]
  );

  const selectedDayFocus = useMemo(
    () => focusSessions.filter((s) => s.dateKey === selectedDateKey),
    [focusSessions, selectedDateKey]
  );

  // Unified GitHub-style Commit/Activity Timeline
  const activityFeed = useMemo(() => {
    const events: Array<{
      id: string;
      kind: 'quest' | 'focus' | 'reward';
      title: string;
      meta: string;
      delta: string;
      deltaColor: string;
      timestamp: string;
    }> = [];

    quests
      .filter((q) => q.status === 'completed')
      .forEach((q) => {
        events.push({
          id: `q-${q.id}`,
          kind: 'quest',
          title: q.title,
          meta: copy.attributes[q.category],
          delta: `+${q.trialRecord?.awardedXp ?? q.xpReward} XP`,
          deltaColor: '#39D353',
          timestamp: q.completedAt ?? q.createdAt,
        });
      });

    focusSessions.forEach((s) => {
      events.push({
        id: `f-${s.id}`,
        kind: 'focus',
        title: s.questTitle || (lang === 'ar' ? 'جلسة تركيز عميق' : 'Deep Focus Session'),
        meta: `${s.durationMinutes} ${copy.common.minutes} · ${copy.attributes[s.category]}`,
        delta: `+${s.xpEarned} XP`,
        deltaColor: '#38D4FF',
        timestamp: s.completedAt,
      });
    });

    rewardHistory.forEach((r) => {
      events.push({
        id: `r-${r.id}`,
        kind: 'reward',
        title: r.rewardTitle,
        meta: lang === 'ar' ? 'مكافأة مستبدلة' : 'Reward Redeemed',
        delta: `-${r.costGold} ${copy.shop.goldUnit}`,
        deltaColor: '#FBBF24',
        timestamp: r.redeemedAt,
      });
    });

    return events.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 12);
  }, [quests, focusSessions, rewardHistory, copy, lang]);

  const attrKeys: AttributeKey[] = ['academic', 'physical', 'skills', 'discipline', 'perception'];
  const totalAttrXp = Math.max(
    1,
    attrKeys.reduce((acc, k) => acc + player.attributes[k].totalXp, 0)
  );

  const reflections = useMemo(() => {
    return Object.values(dailyRitualsByDate)
      .filter((r) => Boolean(r.proudWin?.trim() || r.lessonLearned?.trim()))
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [dailyRitualsByDate]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold text-[#F4FBFF] tracking-tight">{copy.review.title}</h2>
        <p className="text-sm text-[#8CC2E8]">{copy.review.subtitle}</p>
      </div>

      {/* 4-Column Consistency KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sys-panel rounded-lg p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#8CC2E8]">
            <Flame className="w-4 h-4 text-[#FBBF24]" />
            <span>{copy.review.currentStreak}</span>
          </div>
          <p className="text-2xl font-bold font-mono text-[#F4FBFF] tabular-nums">
            {currentStreak}{' '}
            <span className="text-xs font-sans font-normal text-[#6FA0CC]">
              {currentStreak === 1 ? copy.common.day : copy.common.days}
            </span>
          </p>
        </div>

        <div className="sys-panel rounded-lg p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#8CC2E8]">
            <Trophy className="w-4 h-4 text-[#38D4FF]" />
            <span>{copy.review.bestStreak}</span>
          </div>
          <p className="text-2xl font-bold font-mono text-[#F4FBFF] tabular-nums">
            {bestStreak}{' '}
            <span className="text-xs font-sans font-normal text-[#6FA0CC]">
              {bestStreak === 1 ? copy.common.day : copy.common.days}
            </span>
          </p>
        </div>

        <div className="sys-panel rounded-lg p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#8CC2E8]">
            <Calendar className="w-4 h-4 text-[#60A5FA]" />
            <span>{copy.review.activeDays}</span>
          </div>
          <p className="text-2xl font-bold font-mono text-[#F4FBFF] tabular-nums">
            {activeDaysCount}
          </p>
        </div>

        <div className="sys-panel rounded-lg p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#8CC2E8]">
            <Target className="w-4 h-4 text-[#39D353]" />
            <span>{copy.review.todayProgress}</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-2xl font-bold font-mono text-[#F4FBFF] tabular-nums">
              {todayActivity.questsCompleted}/{player.dailyQuota}
            </p>
            <span className="text-xs font-mono text-[#39D353] tabular-nums">{quotaPercent}%</span>
          </div>
        </div>
      </div>

      {/* GITHUB-INSPIRED 20-WEEK CONTRIBUTION GRAPH + DAY DRILLDOWN */}
      <section className="sys-panel rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-[#F4FBFF]">{copy.review.heatmapTitle}</h3>
            <p className="text-xs font-mono text-[#8CC2E8] tabular-nums">
              {lang === 'ar'
                ? `${totalWindowXp} XP خلال آخر 20 أسبوعًا — انقر على أي يوم لعرض تفاصيله`
                : `${totalWindowXp} XP earned across the last 20 weeks — click any day to inspect`}
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-[#6FA0CC]">
            <span>{copy.review.less}</span>
            {GITHUB_CONTRIB_COLORS.map((color, idx) => (
              <span
                key={idx}
                className="w-3 h-3 rounded-[2px] border border-[#1B4B8A]"
                style={{ backgroundColor: color }}
              />
            ))}
            <span>{copy.review.more}</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2" dir="ltr">
          <div className="inline-flex flex-col gap-1.5 min-w-[600px]">
            {/* Month Labels */}
            <div className="flex items-center gap-[5px] text-[10px] font-mono text-[#6FA0CC] h-4">
              {contributionWeeks.map((_week, idx) => {
                const mh = monthHeaders.find((h) => h.weekIndex === idx);
                return (
                  <span key={idx} className="w-[14px] shrink-0 overflow-visible whitespace-nowrap">
                    {mh ? mh.label : ''}
                  </span>
                );
              })}
            </div>

            {/* 20 Columns x 7 Rows Contribution Matrix */}
            <div className="flex items-start gap-[5px]">
              {contributionWeeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[5px]">
                  {week.map((day) => {
                    const isSelected = day.dateKey === selectedDateKey;
                    return (
                      <button
                        key={day.dateKey}
                        type="button"
                        onMouseEnter={() => setHoveredDateKey(day.dateKey)}
                        onMouseLeave={() => setHoveredDateKey(null)}
                        onFocus={() => setHoveredDateKey(day.dateKey)}
                        onClick={() => setSelectedDateKey(day.dateKey)}
                        aria-label={`${day.dateKey}: ${day.xp} XP`}
                        className={`w-[14px] h-[14px] rounded-[3px] border transition-transform hover:scale-125 cursor-pointer ${
                          isSelected
                            ? 'border-white ring-1 ring-[#38D4FF]'
                            : 'border-[#9BE7FF]/15'
                        }`}
                        style={{ backgroundColor: GITHUB_CONTRIB_COLORS[day.intensity] }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Hover / Selected Day Summary + Drilldown */}
        <div className="pt-4 border-t border-[#9BE7FF]/20 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap text-xs font-mono tabular-nums">
            <span className="text-[#F4FBFF] font-semibold">{inspectedDateKey}</span>
            <div className="flex items-center gap-3 text-[#8CC2E8]">
              <span className="text-[#39D353] font-semibold">+{inspectedActivity.xpEarned} XP</span>
              <span aria-hidden="true">·</span>
              <span>
                {inspectedActivity.questsCompleted} {copy.common.completed}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {inspectedActivity.focusMinutes} {copy.common.minutes}
              </span>
            </div>
          </div>

          {(selectedDayQuests.length > 0 || selectedDayFocus.length > 0) && (
            <div className="rounded-md bg-[#041430]/55 border border-[#9BE7FF]/20 p-3.5 space-y-2 text-xs">
              <p className="text-[11px] font-semibold text-[#8CC2E8]">
                {lang === 'ar'
                  ? `سجل يوم ${selectedDateKey}`
                  : `Contribution log for ${selectedDateKey}`}
              </p>
              <div className="space-y-1.5">
                {selectedDayQuests.map((q) => (
                  <div key={q.id} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[#D6F2FF] truncate">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#39D353] shrink-0" />
                      <span className="truncate">{q.title}</span>
                    </span>
                    <span className="font-mono text-[#39D353] shrink-0">
                      +{q.trialRecord?.awardedXp ?? q.xpReward} XP
                    </span>
                  </div>
                ))}
                {selectedDayFocus.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[#C6E8FF] truncate">
                      <Timer className="w-3.5 h-3.5 text-[#38D4FF] shrink-0" />
                      <span className="truncate">
                        {s.questTitle || (lang === 'ar' ? 'جلسة تركيز' : 'Focus Session')} (
                        {s.durationMinutes} {copy.common.minutes})
                      </span>
                    </span>
                    <span className="font-mono text-[#38D4FF] shrink-0">+{s.xpEarned} XP</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Weekly XP Chart + Attribute Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 sys-panel rounded-lg p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#F4FBFF] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#38D4FF]" />
              <span>{copy.review.weeklyXpChart}</span>
            </h3>
          </div>

          <div className="h-48 flex items-end justify-between gap-3 pt-4">
            {last7Days.items.map((day) => {
              const heightPct =
                day.xp > 0 ? Math.max(10, Math.round((day.xp / last7Days.maxXp) * 100)) : 4;
              return (
                <div
                  key={day.dateKey}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-[11px] font-mono text-[#8CC2E8] tabular-nums">
                    {day.xp > 0 ? day.xp : ''}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-sm transition-all duration-500"
                      style={{
                        height: `${heightPct}%`,
                        background:
                          day.xp > 0
                            ? 'linear-gradient(180deg, #39D353 0%, #006D32 100%)'
                            : 'rgba(255,255,255,0.06)',
                      }}
                    />
                  </div>
                  <span className="text-xs text-[#6FA0CC] truncate max-w-full">{day.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 sys-panel rounded-lg p-6 space-y-5">
          <h3 className="text-sm font-bold text-[#F4FBFF]">{copy.review.categoryBreakdown}</h3>
          <div className="space-y-4">
            {attrKeys.map((key) => {
              const attr = player.attributes[key];
              const pct = Math.round((attr.totalXp / totalAttrXp) * 100);
              const color = ATTRIBUTE_META[key].color;
              return (
                <div key={key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-semibold text-[#D6F2FF]">{copy.attributes[key]}</span>
                    <span className="font-mono text-[#8CC2E8]">
                      {attr.totalXp} XP ({attr.totalXp > 0 ? pct : 0}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#072149]/80 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${attr.totalXp > 0 ? Math.max(4, pct) : 0}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Split: GitHub Commit-Style Activity Timeline + Reflection Journal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* GitHub-Style Activity Feed */}
        <section className="lg:col-span-6 sys-panel rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#9BE7FF]/20">
            <h3 className="text-sm font-bold text-[#F4FBFF] flex items-center gap-2">
              <GitCommitHorizontal className="w-4 h-4 text-[#39D353]" />
              <span>{lang === 'ar' ? 'سجل المساهمات الأخير' : 'Recent Activity Feed'}</span>
            </h3>
            <span className="text-xs font-mono text-[#6FA0CC] tabular-nums">
              {activityFeed.length}
            </span>
          </div>

          {activityFeed.length === 0 ? (
            <p className="text-xs text-[#6FA0CC] py-4">{copy.common.noData}</p>
          ) : (
            <div className="space-y-0 divide-y divide-[#9BE7FF]/18">
              {activityFeed.map((ev) => (
                <div key={ev.id} className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {ev.kind === 'quest' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#39D353] shrink-0" />
                    ) : ev.kind === 'focus' ? (
                      <Timer className="w-4 h-4 text-[#38D4FF] shrink-0" />
                    ) : (
                      <Coins className="w-4 h-4 text-[#FBBF24] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-[#D6F2FF] truncate">
                        {ev.title}
                      </p>
                      <p className="text-[11px] text-[#6FA0CC] truncate tabular-nums">
                        {ev.meta} · {ev.timestamp.slice(0, 10)}
                      </p>
                    </div>
                  </div>
                  <span
                    className="font-mono text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums"
                    style={{ color: ev.deltaColor }}
                  >
                    {ev.delta}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Evening Shutdown Reflection Journal */}
        <section className="lg:col-span-6 sys-panel rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#9BE7FF]/20">
            <h3 className="text-sm font-bold text-[#F4FBFF] flex items-center gap-2">
              <Moon className="w-4 h-4 text-[#818CF8]" />
              <span>{copy.rituals.reflectionsLogTitle}</span>
            </h3>
            {reflections.length > 0 && (
              <span className="text-xs font-mono text-[#6FA0CC] tabular-nums">
                {reflections.length}
              </span>
            )}
          </div>

          {reflections.length === 0 ? (
            <p className="text-xs text-[#6FA0CC] leading-relaxed py-4">
              {copy.rituals.reflectionsEmpty}
            </p>
          ) : (
            <div className="divide-y divide-[#9BE7FF]/18">
              {reflections.slice(0, 10).map((entry) => (
                <article key={entry.dateKey} className="py-3.5 first:pt-1 last:pb-0 space-y-2">
                  <p className="text-xs font-mono font-semibold text-[#38D4FF] tabular-nums">
                    {entry.dateKey}
                  </p>
                  {entry.proudWin?.trim() && (
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-semibold text-[#4ADE80]">
                        {copy.rituals.proudWinLabel}
                      </p>
                      <p className="text-xs sm:text-sm text-[#D6F2FF] leading-relaxed">
                        {entry.proudWin}
                      </p>
                    </div>
                  )}
                  {entry.lessonLearned?.trim() && (
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-semibold text-[#FBBF24]">
                        {copy.rituals.lessonLabel}
                      </p>
                      <p className="text-xs sm:text-sm text-[#8CC2E8] leading-relaxed">
                        {entry.lessonLearned}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
