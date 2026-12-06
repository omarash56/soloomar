import React, { useMemo, useState } from 'react';
import { BarChart3, Calendar, Flame, Moon, Target, Trophy } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import {
  addDaysToDateKey,
  ATTRIBUTE_META,
  computeStreaks,
  getLocalDateKey,
} from '../lib/progression';
import type { AttributeKey } from '../types/system';

export function ReviewView() {
  const { state } = useSystem();
  const { player, activityByDate, dailyRitualsByDate } = state;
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

  // Last 84 days (12 weeks) heatmap
  const heatmapDays = useMemo(() => {
    return Array.from({ length: 84 }, (_, idx) => {
      const dateKey = addDaysToDateKey(todayKey, idx - 83);
      const rec = activityByDate[dateKey];
      const xp = rec?.xpEarned ?? 0;
      const intensity = xp === 0 ? 0 : xp < 50 ? 1 : xp < 120 ? 2 : xp < 220 ? 3 : 4;
      return {
        dateKey,
        xp,
        quests: rec?.questsCompleted ?? 0,
        focusMinutes: rec?.focusMinutes ?? 0,
        intensity,
      };
    });
  }, [todayKey, activityByDate]);

  const [hoveredDay, setHoveredDay] = useState<(typeof heatmapDays)[number] | null>(null);

  const attrKeys: AttributeKey[] = ['academic', 'physical', 'skills', 'discipline'];
  const totalAttrXp = Math.max(
    1,
    attrKeys.reduce((acc, k) => acc + player.attributes[k].totalXp, 0)
  );

  const reflections = useMemo(() => {
    return Object.values(dailyRitualsByDate)
      .filter((r) => Boolean(r.proudWin?.trim() || r.lessonLearned?.trim()))
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [dailyRitualsByDate]);

  // Electric-blue holographic heatmap intensity ramp
  const HEATMAP_COLORS = ['#040E22', '#0A2B5E', '#0D529E', '#008CFF', '#5CE1FF'];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-extrabold text-[#E8FAFF] sys-text-glow">
          {copy.review.title}
        </h2>
        <p className="text-sm text-[#8CC2E8]">{copy.review.subtitle}</p>
      </div>

      {/* 4-column Consistency KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sys-panel rounded-lg p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#7EA8D6]">
            <Flame className="w-4 h-4 text-[#FBBF24]" />
            <span>{copy.review.currentStreak}</span>
          </div>
          <p className="text-2xl font-extrabold font-mono text-[#E8FAFF] tabular-nums">
            {currentStreak}{' '}
            <span className="text-xs font-sans font-normal text-[#7EA8D6]">
              {currentStreak === 1 ? copy.common.day : copy.common.days}
            </span>
          </p>
        </div>

        <div className="sys-panel rounded-lg p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#7EA8D6]">
            <Trophy className="w-4 h-4 text-[#38D4FF]" />
            <span>{copy.review.bestStreak}</span>
          </div>
          <p className="text-2xl font-extrabold font-mono text-[#E8FAFF] tabular-nums">
            {bestStreak}{' '}
            <span className="text-xs font-sans font-normal text-[#7EA8D6]">
              {bestStreak === 1 ? copy.common.day : copy.common.days}
            </span>
          </p>
        </div>

        <div className="sys-panel rounded-lg p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#7EA8D6]">
            <Calendar className="w-4 h-4 text-[#60A5FA]" />
            <span>{copy.review.activeDays}</span>
          </div>
          <p className="text-2xl font-extrabold font-mono text-[#E8FAFF] tabular-nums">
            {activeDaysCount}
          </p>
        </div>

        <div className="sys-panel rounded-lg p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#7EA8D6]">
            <Target className="w-4 h-4 text-[#4ADE80]" />
            <span>{copy.review.todayProgress}</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-2xl font-extrabold font-mono text-[#E8FAFF] tabular-nums">
              {todayActivity.questsCompleted}/{player.dailyQuota}
            </p>
            <span className="text-xs font-mono text-[#4ADE80] tabular-nums">{quotaPercent}%</span>
          </div>
        </div>
      </div>

      {/* Weekly XP Chart + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 sys-panel rounded-lg p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#E8FAFF] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#38D4FF]" />
              <span>{copy.review.weeklyXpChart}</span>
            </h3>
          </div>

          <div className="h-52 flex items-end justify-between gap-3 pt-6">
            {last7Days.items.map((day) => {
              const heightPct =
                day.xp > 0 ? Math.max(10, Math.round((day.xp / last7Days.maxXp) * 100)) : 3;
              return (
                <div
                  key={day.dateKey}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-[11px] font-mono text-[#8CC2E8] tabular-nums">
                    {day.xp > 0 ? day.xp : ''}
                  </span>
                  <div className="w-full max-w-[38px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-sm transition-all duration-500"
                      style={{
                        height: `${heightPct}%`,
                        background:
                          day.xp > 0
                            ? 'linear-gradient(180deg, #5CE1FF 0%, #0077FF 100%)'
                            : '#0E264C',
                        boxShadow: day.xp > 0 ? '0 0 14px rgba(0, 163, 255, 0.5)' : undefined,
                      }}
                    />
                  </div>
                  <span className="text-xs text-[#7EA8D6] truncate max-w-full">{day.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 sys-panel rounded-lg p-6 space-y-5">
          <h3 className="text-base font-bold text-[#E8FAFF]">{copy.review.categoryBreakdown}</h3>
          <div className="space-y-4">
            {attrKeys.map((key) => {
              const attr = player.attributes[key];
              const pct = Math.round((attr.totalXp / totalAttrXp) * 100);
              const color = ATTRIBUTE_META[key].color;
              return (
                <div key={key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-semibold text-[#E8FAFF]">{copy.attributes[key]}</span>
                    <span className="font-mono text-[#8CC2E8]">
                      {attr.totalXp} XP ({attr.totalXp > 0 ? pct : 0}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-sm bg-[#020A18] border border-[#12305E] overflow-hidden">
                    <div
                      className="h-full rounded-sm transition-all duration-500"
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

      {/* 12-Week Activity Heatmap */}
      <section className="sys-panel rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-bold text-[#E8FAFF]">{copy.review.heatmapTitle}</h3>

          <div className="flex items-center gap-2 text-xs text-[#7EA8D6]">
            <span>{copy.review.less}</span>
            {HEATMAP_COLORS.map((color, idx) => (
              <span
                key={idx}
                className="w-3.5 h-3.5 rounded-[2px] border border-[#143668]"
                style={{ backgroundColor: color }}
              />
            ))}
            <span>{copy.review.more}</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 min-w-[540px]">
            {heatmapDays.map((day) => (
              <button
                key={day.dateKey}
                type="button"
                onMouseEnter={() => setHoveredDay(day)}
                onFocus={() => setHoveredDay(day)}
                aria-label={`${day.dateKey}: ${day.xp} XP`}
                className="w-4 h-4 rounded-[2px] border border-[#143668] transition-transform hover:scale-125 focus:outline-none focus:ring-1 focus:ring-[#38D4FF] cursor-pointer"
                style={{ backgroundColor: HEATMAP_COLORS[day.intensity] }}
              />
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-[#143668] text-xs text-[#8CC2E8] font-mono tabular-nums min-h-[20px]">
          {hoveredDay ? (
            <span>
              {hoveredDay.dateKey} · +{hoveredDay.xp} XP · {hoveredDay.quests}{' '}
              {copy.common.completed} · {hoveredDay.focusMinutes} {copy.common.minutes}
            </span>
          ) : (
            <span>
              {todayKey} · +{todayActivity.xpEarned} XP · {todayActivity.questsCompleted}{' '}
              {copy.common.completed} · {todayActivity.focusMinutes} {copy.common.minutes}
            </span>
          )}
        </div>
      </section>

      {/* Evening Shutdown Reflection Journal */}
      <section className="sys-panel rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-bold text-[#E8FAFF] flex items-center gap-2">
            <Moon className="w-4 h-4 text-[#C084FC]" />
            <span>{copy.rituals.reflectionsLogTitle}</span>
          </h3>
          {reflections.length > 0 && (
            <span className="text-xs font-mono text-[#7EA8D6] tabular-nums">
              {reflections.length}
            </span>
          )}
        </div>

        {reflections.length === 0 ? (
          <p className="text-sm text-[#7EA8D6] leading-relaxed">{copy.rituals.reflectionsEmpty}</p>
        ) : (
          <div className="divide-y divide-[#143668]">
            {reflections.slice(0, 14).map((entry) => (
              <article key={entry.dateKey} className="py-4 first:pt-1 last:pb-0 space-y-2">
                <p className="text-xs font-mono font-semibold text-[#5CE1FF] tabular-nums">
                  {entry.dateKey}
                </p>
                {entry.proudWin?.trim() && (
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-semibold text-[#4ADE80]">
                      {copy.rituals.proudWinLabel}
                    </p>
                    <p className="text-sm text-[#E8FAFF] leading-relaxed">{entry.proudWin}</p>
                  </div>
                )}
                {entry.lessonLearned?.trim() && (
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-semibold text-[#FBBF24]">
                      {copy.rituals.lessonLabel}
                    </p>
                    <p className="text-sm text-[#C6E8FF] leading-relaxed">{entry.lessonLearned}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
