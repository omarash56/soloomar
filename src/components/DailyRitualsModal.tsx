import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Coins,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { ATTRIBUTE_META, getLocalDateKey } from '../lib/progression';
import { SystemHeaderBox, SystemWindowFrame } from './SystemFrame';

interface DailyRitualsModalProps {
  mode: 'morning' | 'evening' | null;
  onClose: () => void;
}

export function DailyRitualsModal({ mode, onClose }: DailyRitualsModalProps) {
  const {
    state,
    todayRitual,
    completeMorningBriefing,
    completeEveningShutdown,
  } = useSystem();
  const { player, quests } = state;
  const lang = player.language;
  const copy = getCopy(lang);

  const todayKey = getLocalDateKey();

  const todayPendingQuests = useMemo(
    () => quests.filter((q) => q.status === 'pending' && q.scheduledDate <= todayKey),
    [quests, todayKey]
  );

  const todayAllQuests = useMemo(
    () => quests.filter((q) => q.scheduledDate === todayKey),
    [quests, todayKey]
  );

  const todayCompletedCount = useMemo(
    () => quests.filter((q) => q.status === 'completed' && q.scheduledDate === todayKey).length,
    [quests, todayKey]
  );

  const candidateQuests =
    todayPendingQuests.length > 0
      ? todayPendingQuests
      : quests.filter((q) => q.status === 'pending').slice(0, 8);

  const totalScheduledMinutes = useMemo(
    () => todayAllQuests.reduce((acc, q) => acc + (q.durationMinutes || 30), 0),
    [todayAllQuests]
  );
  const availableMinutes = player.dailyWorkHours * 60;
  const isOverloaded = totalScheduledMinutes > availableMinutes;

  const [selectedTop3, setSelectedTop3] = useState<string[]>(todayRitual.top3QuestIds);
  const [proudWin, setProudWin] = useState(todayRitual.proudWin ?? '');
  const [lessonLearned, setLessonLearned] = useState(todayRitual.lessonLearned ?? '');
  const [rolloverUnfinished, setRolloverUnfinished] = useState(true);

  useEffect(() => {
    if (!mode) return;
    setSelectedTop3(todayRitual.top3QuestIds);
    setProudWin(todayRitual.proudWin ?? '');
    setLessonLearned(todayRitual.lessonLearned ?? '');
    setRolloverUnfinished(todayPendingQuests.length > 0);
  }, [mode, todayRitual, todayPendingQuests.length]);

  if (!mode) return null;

  const toggleTop3 = (questId: string) => {
    setSelectedTop3((prev) => {
      if (prev.includes(questId)) return prev.filter((id) => id !== questId);
      if (prev.length >= 3) return prev;
      return [...prev, questId];
    });
  };

  const handleSaveMorning = (e: React.FormEvent) => {
    e.preventDefault();
    completeMorningBriefing(selectedTop3);
    onClose();
  };

  const handleSaveEvening = (e: React.FormEvent) => {
    e.preventDefault();
    completeEveningShutdown({
      proudWin,
      lessonLearned,
      rolloverUnfinished,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#01040A]/85 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <SystemWindowFrame innerClassName="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#9BE7FF]/20">
            <div className="space-y-2 min-w-0">
              <div className="flex justify-start">
                <SystemHeaderBox
                  title={mode === 'morning' ? copy.rituals.morningBtn : copy.rituals.eveningBtn}
                  compact
                />
              </div>
              <h3 className="text-lg font-extrabold text-[#F4FBFF] sys-text-glow-soft flex items-center gap-2">
                {mode === 'morning' ? (
                  <Sun className="w-5 h-5 text-[#FBBF24] shrink-0" />
                ) : (
                  <Moon className="w-5 h-5 text-[#5CE1FF] shrink-0" />
                )}
                <span>
                  {mode === 'morning' ? copy.rituals.morningTitle : copy.rituals.eveningTitle}
                </span>
              </h3>
              <p className="text-xs text-[#9BC6E8] leading-relaxed">
                {mode === 'morning' ? copy.rituals.morningSubtitle : copy.rituals.eveningSubtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={copy.common.close}
              className="p-2 rounded-xs text-[#8AB3D8] hover:text-white hover:bg-[#072042] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {mode === 'morning' ? (
            <form onSubmit={handleSaveMorning} className="space-y-5">
              {/* Workload Realism Check */}
              <div
                className={`p-4 rounded-xs border space-y-2 ${
                  isOverloaded
                    ? 'bg-[#26190E] border-[#FBBF24]/55'
                    : 'bg-[#041F1B] border-[#4ADE80]/45'
                }`}
              >
                <div className="flex items-center justify-between gap-3 flex-wrap text-xs font-mono tabular-nums">
                  <span className="inline-flex items-center gap-2 font-sans font-bold text-sm">
                    {isOverloaded ? (
                      <>
                        <AlertTriangle className="w-4 h-4 text-[#FBBF24]" />
                        <span className="text-[#FDE68A]">{copy.rituals.overloadWarningTitle}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" />
                        <span className="text-[#86EFAC]">{copy.rituals.workloadOk}</span>
                      </>
                    )}
                  </span>

                  <span className={isOverloaded ? 'text-[#FBBF24]' : 'text-[#86EFAC]'}>
                    {copy.rituals.scheduledTimeLabel}: {(totalScheduledMinutes / 60).toFixed(1)}h /{' '}
                    {player.dailyWorkHours}h
                  </span>
                </div>
                {isOverloaded && (
                  <p className="text-xs text-[#FDE68A]/90 leading-relaxed">
                    {copy.rituals.overloadWarningDesc}
                  </p>
                )}
              </div>

              {/* Top 3 Non-Negotiable MITs */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#E8FAFF]">{copy.rituals.selectTop3Label}</span>
                  <span className="font-mono text-[#5CE1FF] tabular-nums">
                    {selectedTop3.length}/3
                  </span>
                </div>

                {candidateQuests.length === 0 ? (
                  <p className="text-xs text-[#8AB3D8] py-4">{copy.status.emptyToday}</p>
                ) : (
                  <div className="divide-y divide-[#9BE7FF]/15 sys-status-box px-4">
                    {candidateQuests.map((q) => {
                      const checked = selectedTop3.includes(q.id);
                      const disabled = !checked && selectedTop3.length >= 3;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => toggleTop3(q.id)}
                          className="w-full py-3.5 flex items-center justify-between gap-3 text-start cursor-pointer disabled:opacity-45"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-4 h-4 border flex items-center justify-center shrink-0 transition-colors ${
                                checked
                                  ? 'border-[#FBBF24] bg-[#FBBF24] text-[#0A0802]'
                                  : 'border-[#9BE7FF]/55 bg-[#020A18]'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#F4FBFF] truncate">{q.title}</p>
                              <div className="flex items-center gap-2 text-xs text-[#7EA8D6] tabular-nums">
                                <span style={{ color: ATTRIBUTE_META[q.category].color }}>
                                  {copy.attributes[q.category]}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">
                                  {q.durationMinutes} {copy.common.minutes}
                                </span>
                                {q.scheduledTime && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono">{q.scheduledTime}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xs border border-[#1B4B8A] text-xs font-semibold text-[#C6E8FF] hover:text-white cursor-pointer"
                >
                  {copy.common.cancel}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xs sys-btn-primary text-xs font-extrabold cursor-pointer"
                >
                  <Coins className="w-4 h-4" />
                  <span>{copy.rituals.completeMorningBtn}</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSaveEvening} className="space-y-5">
              {/* Today Score Summary */}
              <div className="grid grid-cols-2 gap-4">
                <div className="sys-status-box p-4 space-y-1">
                  <p className="text-xs text-[#8AB3D8]">{copy.rituals.completedTodayLabel}</p>
                  <p className="text-2xl font-black font-mono text-[#67FF9A] tabular-nums">
                    {todayCompletedCount}
                  </p>
                </div>
                <div className="sys-status-box p-4 space-y-1">
                  <p className="text-xs text-[#8AB3D8]">{copy.rituals.unfinishedTodayLabel}</p>
                  <p className="text-2xl font-black font-mono text-[#FBBF24] tabular-nums">
                    {todayPendingQuests.length}
                  </p>
                </div>
              </div>

              {/* 1-Click Clean Rollover */}
              {todayPendingQuests.length > 0 && (
                <label className="flex items-start gap-3 p-4 rounded-xs bg-[#04142B] border border-[#5CE1FF]/35 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rolloverUnfinished}
                    onChange={(e) => setRolloverUnfinished(e.target.checked)}
                    className="mt-1 accent-[#5CE1FF] cursor-pointer"
                  />
                  <span className="text-xs text-[#DCF6FF] leading-relaxed font-semibold">
                    {copy.rituals.rolloverToggle} ({todayPendingQuests.length})
                  </span>
                </label>
              )}

              {/* Proud Win */}
              <div className="space-y-1.5">
                <label htmlFor="ev-win" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.rituals.proudWinLabel}
                </label>
                <input
                  id="ev-win"
                  type="text"
                  maxLength={240}
                  value={proudWin}
                  onChange={(e) => setProudWin(e.target.value)}
                  placeholder={copy.rituals.proudWinPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#5CE1FF]"
                />
              </div>

              {/* Lesson Learned */}
              <div className="space-y-1.5">
                <label htmlFor="ev-lesson" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.rituals.lessonLabel}
                </label>
                <textarea
                  id="ev-lesson"
                  rows={3}
                  maxLength={400}
                  value={lessonLearned}
                  onChange={(e) => setLessonLearned(e.target.value)}
                  placeholder={copy.rituals.lessonPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#5CE1FF] resize-y"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xs border border-[#1B4B8A] text-xs font-semibold text-[#C6E8FF] hover:text-white cursor-pointer"
                >
                  {copy.common.cancel}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xs sys-btn-primary text-xs font-extrabold cursor-pointer"
                >
                  <Coins className="w-4 h-4" />
                  <span>{copy.rituals.completeEveningBtn}</span>
                </button>
              </div>
            </form>
          )}
        </SystemWindowFrame>
      </div>
    </div>
  );
}
