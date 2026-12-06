import React, { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, Plus, Sparkles } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { addDaysToDateKey, ATTRIBUTE_META, getLocalDateKey } from '../lib/progression';
import type { Quest } from '../types/system';

interface PlannerViewProps {
  onOpenCreateForDate: (dateKey: string) => void;
  onStartTrial: (quest: Quest) => void;
}

export function PlannerView({ onOpenCreateForDate, onStartTrial }: PlannerViewProps) {
  const { state, autoScheduleToday } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const todayKey = getLocalDateKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [scheduleBanner, setScheduleBanner] = useState<string | null>(null);

  // Build 7-day rolling week (yesterday + today + next 5 days)
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dateKey = addDaysToDateKey(todayKey, i - 1);
      const [y, m, d] = dateKey.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const weekday = dt.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
        weekday: 'short',
      });
      const dayNum = d;
      const dayQuests = state.quests.filter((q) => q.scheduledDate === dateKey);
      const completedCount = dayQuests.filter((q) => q.status === 'completed').length;
      return {
        dateKey,
        weekday,
        dayNum,
        totalCount: dayQuests.length,
        completedCount,
        isToday: dateKey === todayKey,
      };
    });
  }, [todayKey, lang, state.quests]);

  const dayQuests = useMemo(
    () => state.quests.filter((q) => q.scheduledDate === selectedDate),
    [state.quests, selectedDate]
  );

  const scheduled = useMemo(
    () =>
      dayQuests
        .filter((q) => Boolean(q.scheduledTime))
        .sort((a, b) => (a.scheduledTime ?? '').localeCompare(b.scheduledTime ?? '')),
    [dayQuests]
  );

  const unscheduled = useMemo(
    () => dayQuests.filter((q) => !q.scheduledTime),
    [dayQuests]
  );

  const handleAutoSchedule = () => {
    const count = autoScheduleToday();
    if (count > 0) {
      setScheduleBanner(copy.planner.scheduledSuccess);
      setTimeout(() => setScheduleBanner(null), 3500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-[#E8FAFF] sys-text-glow">
            {copy.planner.title}
          </h2>
          <p className="text-sm text-[#8CC2E8]">{copy.planner.subtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {selectedDate === todayKey && unscheduled.some((q) => q.status === 'pending') && (
            <button
              type="button"
              onClick={handleAutoSchedule}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#051B3B] hover:bg-[#082957] border border-[#2B78C9] text-xs font-semibold text-[#38D4FF] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{copy.planner.autoSchedule}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenCreateForDate(selectedDate)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md sys-btn-primary text-xs font-extrabold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.planner.addForDay}</span>
          </button>
        </div>
      </div>

      {scheduleBanner && (
        <div className="p-3.5 rounded-md bg-[#041F1B] border border-[#4ADE80]/45 text-sm text-[#86EFAC]">
          {scheduleBanner}
        </div>
      )}

      {/* Weekly Calendar Strip */}
      <section className="sys-panel rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-[#E8FAFF]">
            <CalendarDays className="w-4 h-4 text-[#38D4FF]" />
            <span>{copy.planner.weeklyOverview}</span>
          </div>
          <span className="font-mono text-xs text-[#7EA8D6] tabular-nums">{selectedDate}</span>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((day) => {
            const isSelected = day.dateKey === selectedDate;
            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => setSelectedDate(day.dateKey)}
                className={`p-3 rounded-md border text-center transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#00A3FF]/22 border-[#38D4FF] text-[#E8FAFF] shadow-[0_0_18px_-6px_rgba(56,212,255,0.65)]'
                    : 'bg-[#030B1B] border-[#143668] text-[#8CC2E8] hover:border-[#2B78C9] hover:text-white'
                }`}
              >
                <div className="text-[11px] font-semibold opacity-85 truncate">{day.weekday}</div>
                <div className="text-lg font-extrabold font-mono mt-1 tabular-nums">{day.dayNum}</div>
                <div className="mt-1.5 text-[11px] font-mono tabular-nums text-[#7EA8D6]">
                  {day.totalCount > 0 ? `${day.completedCount}/${day.totalCount}` : '—'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Day Timeline + Unscheduled Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Scheduled Timeline */}
        <section className="lg:col-span-8 sys-panel rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#E8FAFF]">{copy.planner.dayTimeline}</h3>
            <span className="text-xs font-mono text-[#7EA8D6] tabular-nums">
              {scheduled.length}
            </span>
          </div>

          {scheduled.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-[#8CC2E8]">{copy.planner.noQuestsDay}</p>
              <button
                type="button"
                onClick={() => onOpenCreateForDate(selectedDate)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#051B3B] hover:bg-[#082957] border border-[#2B78C9] text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{copy.planner.addForDay}</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#12305E]">
              {scheduled.map((quest) => {
                const attrColor = ATTRIBUTE_META[quest.category].color;
                const isDone = quest.status === 'completed';

                return (
                  <div
                    key={quest.id}
                    className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-16 shrink-0 pt-0.5 font-mono text-sm font-bold text-[#38D4FF] tabular-nums">
                        {quest.scheduledTime}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          {isDone && <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />}
                          <p
                            className={`text-sm font-bold truncate ${
                              isDone ? 'text-[#7EA8D6] line-through' : 'text-[#E8FAFF]'
                            }`}
                          >
                            {quest.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#7EA8D6] flex-wrap tabular-nums">
                          <span style={{ color: attrColor }} className="font-semibold">
                            {copy.attributes[quest.category]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Clock className="w-3 h-3" />
                            {quest.durationMinutes} {copy.common.minutes}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#38D4FF]">+{quest.xpReward} XP</span>
                        </div>
                      </div>
                    </div>

                    {!isDone && (
                      <button
                        type="button"
                        onClick={() => onStartTrial(quest)}
                        className="px-3.5 py-2 rounded-md bg-[#051B3B] hover:bg-[#00A3FF] border border-[#2B78C9] hover:border-[#7CE6FF] text-xs font-bold text-[#E6F6FF] hover:text-[#020816] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copy.common.verifyAndComplete}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Unscheduled Quests */}
        <section className="lg:col-span-4 sys-panel rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#E8FAFF]">{copy.planner.unscheduled}</h3>
            <span className="text-xs font-mono text-[#7EA8D6] tabular-nums">
              {unscheduled.length}
            </span>
          </div>

          {unscheduled.length === 0 ? (
            <p className="text-xs text-[#7EA8D6] py-4">{copy.common.noData}</p>
          ) : (
            <div className="divide-y divide-[#12305E]">
              {unscheduled.map((quest) => (
                <div key={quest.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                  <p className="text-sm font-semibold text-[#E8FAFF]">{quest.title}</p>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#7EA8D6] tabular-nums">
                    <span style={{ color: ATTRIBUTE_META[quest.category].color }}>
                      {copy.attributes[quest.category]} · +{quest.xpReward} XP
                    </span>
                    {quest.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => onStartTrial(quest)}
                        className="text-[#38D4FF] hover:text-white font-semibold cursor-pointer"
                      >
                        {copy.common.verifyAndComplete}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
