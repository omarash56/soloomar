import React, { useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Cpu,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { generateLocalRoadmap } from '../lib/localRoadmapGenerator';
import { ATTRIBUTE_META, DIFFICULTY_XP } from '../lib/progression';
import type { AttributeKey, DifficultyKey, PriorityKey, SavedRoadmap } from '../types/system';

const ATTRIBUTES: AttributeKey[] = ['academic', 'physical', 'skills', 'discipline', 'perception'];
const DAILY_MINUTE_PRESETS = [15, 30, 45, 60, 90, 120];

// Remembers if a server AI backend is unavailable (e.g., static hosting / Vercel static / offline)
let roadmapApiAvailable: boolean | null = null;

function normalizeNumericInput(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[^\d]/g, '');
}

function clampWeeks(raw: string): number {
  const n = parseInt(normalizeNumericInput(raw), 10);
  if (Number.isNaN(n)) return 4;
  return Math.max(1, Math.min(52, n));
}

function clampDailyMinutes(raw: string): number {
  const n = parseInt(normalizeNumericInput(raw), 10);
  if (Number.isNaN(n)) return 60;
  return Math.max(5, Math.min(600, n));
}

export function RoadmapArchitectView() {
  const { state, saveRoadmap, deleteRoadmap, deployRoadmapQuests } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [goal, setGoal] = useState('');
  const [contextNotes, setContextNotes] = useState('');
  const [category, setCategory] = useState<AttributeKey>('skills');
  const [timeframeWeeksInput, setTimeframeWeeksInput] = useState('4');
  const [dailyMinutesInput, setDailyMinutesInput] = useState('60');

  const [loading, setLoading] = useState(false);
  const [engineNote, setEngineNote] = useState<string | null>(null);
  const [activeRoadmapId, setActiveRoadmapId] = useState<string | null>(
    state.roadmaps[0]?.id ?? null
  );
  const [selectedDraftIds, setSelectedDraftIds] = useState<Record<string, boolean>>({});
  const [deployBanner, setDeployBanner] = useState<string | null>(null);

  const activeRoadmap: SavedRoadmap | null =
    state.roadmaps.find((r) => r.id === activeRoadmapId) ?? state.roadmaps[0] ?? null;

  const commitRoadmap = (newRoadmap: SavedRoadmap) => {
    saveRoadmap(newRoadmap);
    setActiveRoadmapId(newRoadmap.id);

    const initialSelection: Record<string, boolean> = {};
    newRoadmap.phases[0]?.quests.forEach((q) => {
      initialSelection[q.id] = true;
    });
    setSelectedDraftIds(initialSelection);
    setGoal('');
    setContextNotes('');
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (goal.trim().length < 4 || loading) return;

    const timeframeWeeks = clampWeeks(timeframeWeeksInput);
    const dailyMinutes = clampDailyMinutes(dailyMinutesInput);
    setTimeframeWeeksInput(String(timeframeWeeks));
    setDailyMinutesInput(String(dailyMinutes));

    setLoading(true);
    setEngineNote(null);

    const cleanGoal = goal.trim();
    const cleanNotes = contextNotes.trim();

    try {
      // Attempt server AI endpoint only if online and not previously detected as static-only
      if (typeof navigator !== 'undefined' && navigator.onLine && roadmapApiAvailable !== false) {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 5000);
        try {
          const res = await fetch('/api/roadmap/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              goal: cleanGoal,
              contextNotes: cleanNotes,
              timeframeWeeks,
              dailyMinutes,
              category,
              lang,
            }),
          });
          window.clearTimeout(timeoutId);

          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
            const data = (await res.json()) as Record<string, unknown>;
            if (Array.isArray(data.phases) && data.phases.length > 0) {
              roadmapApiAvailable = true;
              const roadmapId = `rm-${Date.now()}`;
              const phases = data.phases.map(
                (
                  p: {
                    phaseLabel: string;
                    phaseTitle: string;
                    objective: string;
                    quests: Array<{
                      title: string;
                      description: string;
                      category: AttributeKey;
                      difficulty: DifficultyKey;
                      priority: PriorityKey;
                      durationMinutes: number;
                      dayOffset: number;
                    }>;
                  },
                  pIdx: number
                ) => ({
                  phaseLabel: p.phaseLabel,
                  phaseTitle: p.phaseTitle,
                  objective: p.objective,
                  quests: (p.quests || []).map((q, qIdx) => ({
                    id: `${roadmapId}-p${pIdx}-q${qIdx}`,
                    title: q.title,
                    description: q.description,
                    category: q.category,
                    difficulty: q.difficulty,
                    priority: q.priority,
                    durationMinutes: q.durationMinutes,
                    dayOffset: q.dayOffset,
                  })),
                })
              );

              commitRoadmap({
                id: roadmapId,
                goal: cleanGoal,
                roadmapTitle:
                  (typeof data.roadmapTitle === 'string' && data.roadmapTitle) || cleanGoal,
                summary: typeof data.summary === 'string' ? data.summary : '',
                category,
                timeframeWeeks,
                dailyMinutes,
                phases,
                createdAt: new Date().toISOString(),
              });
              return;
            }
          } else {
            roadmapApiAvailable = false;
          }
        } catch {
          window.clearTimeout(timeoutId);
          roadmapApiAvailable = false;
        }
      }

      // Seamless 100% client-side static roadmap generation
      const localRoadmap = generateLocalRoadmap({
        goal: cleanGoal,
        contextNotes: cleanNotes,
        category,
        timeframeWeeks,
        dailyMinutes,
        lang,
      });
      commitRoadmap(localRoadmap);
      setEngineNote(
        lang === 'ar'
          ? 'تم توليد خارطة الطريق محليًا على جهازك فورًا بدون الحاجة لخادم.'
          : 'Roadmap generated instantly on-device — works 100% locally as a static app.'
      );
      window.setTimeout(() => setEngineNote(null), 4500);
    } finally {
      setLoading(false);
    }
  };

  const toggleDraft = (draftId: string) => {
    setSelectedDraftIds((prev) => ({ ...prev, [draftId]: !prev[draftId] }));
  };

  const handleSelectAllAvailable = (roadmap: SavedRoadmap) => {
    const next: Record<string, boolean> = {};
    roadmap.phases.forEach((p) => {
      p.quests.forEach((q) => {
        if (!q.deployedQuestId) next[q.id] = true;
      });
    });
    setSelectedDraftIds(next);
  };

  const handleDeployIds = (roadmapId: string, ids: string[]) => {
    if (ids.length === 0) return;
    const count = deployRoadmapQuests(roadmapId, ids);
    if (count > 0) {
      setSelectedDraftIds({});
      setDeployBanner(copy.roadmap.deploySuccess);
      window.setTimeout(() => setDeployBanner(null), 4000);
    }
  };

  const selectedIdsForActive = activeRoadmap
    ? activeRoadmap.phases
        .flatMap((p) => p.quests)
        .filter((q) => !q.deployedQuestId && selectedDraftIds[q.id])
        .map((q) => q.id)
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h2 className="text-2xl font-bold text-[#F4FBFF] tracking-tight">
          {copy.roadmap.title}
        </h2>
        <p className="text-sm text-[#8CC2E8] max-w-3xl leading-relaxed">
          {copy.roadmap.subtitle}
        </p>
      </div>

      {/* Architect Generator Form */}
      <section className="sys-panel rounded-lg p-6">
        <form onSubmit={handleGenerate} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="rm-goal" className="block text-xs font-semibold text-[#C6E8FF]">
              {copy.roadmap.goalLabel}
            </label>
            <input
              id="rm-goal"
              type="text"
              required
              maxLength={400}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder={copy.roadmap.goalPlaceholder}
              className="sys-input w-full px-3.5 py-2.5 rounded-md text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="rm-cat" className="block text-xs font-semibold text-[#C6E8FF]">
                {copy.roadmap.categoryLabel}
              </label>
              <select
                id="rm-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as AttributeKey)}
                className="sys-input w-full px-3 py-2.5 rounded-md text-sm"
              >
                {ATTRIBUTES.map((a) => (
                  <option key={a} value={a}>
                    {copy.attributes[a]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="rm-weeks" className="block text-xs font-semibold text-[#C6E8FF]">
                {copy.roadmap.weeksLabel}
              </label>
              <input
                id="rm-weeks"
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={timeframeWeeksInput}
                onChange={(e) => setTimeframeWeeksInput(normalizeNumericInput(e.target.value))}
                onBlur={() => setTimeframeWeeksInput(String(clampWeeks(timeframeWeeksInput)))}
                placeholder="4"
                className="sys-input w-full px-3 py-2.5 rounded-md text-sm font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="rm-mins" className="block text-xs font-semibold text-[#C6E8FF]">
                {copy.roadmap.dailyMinutesLabel}
              </label>
              <input
                id="rm-mins"
                type="text"
                inputMode="numeric"
                maxLength={3}
                value={dailyMinutesInput}
                onChange={(e) => setDailyMinutesInput(normalizeNumericInput(e.target.value))}
                onBlur={() => setDailyMinutesInput(String(clampDailyMinutes(dailyMinutesInput)))}
                placeholder="60"
                className="sys-input w-full px-3 py-2.5 rounded-md text-sm font-mono tabular-nums"
              />
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                {DAILY_MINUTE_PRESETS.map((preset) => {
                  const active = dailyMinutesInput === String(preset);
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDailyMinutesInput(String(preset))}
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-mono tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#00A3FF]/22 border-[#5CE1FF]/70 text-[#F4FBFF]'
                          : 'bg-[#041430]/55 border-[#1B4B8A] text-[#8CC2E8] hover:text-white hover:border-[#38D4FF]/45'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rm-notes" className="block text-xs font-semibold text-[#C6E8FF]">
              {copy.roadmap.notesLabel}
            </label>
            <textarea
              id="rm-notes"
              rows={2}
              maxLength={600}
              value={contextNotes}
              onChange={(e) => setContextNotes(e.target.value)}
              placeholder={copy.roadmap.notesPlaceholder}
              className="sys-input w-full px-3.5 py-2.5 rounded-md text-sm resize-y"
            />
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#6FA0CC]">
              <Cpu className="w-3.5 h-3.5 text-[#38D4FF]" />
              <span>
                {lang === 'ar'
                  ? 'يعمل محليًا فورًا حتى بدون إنترنت أو خادم'
                  : 'Works locally & offline with zero backend required'}
              </span>
            </span>

            <button
              type="submit"
              disabled={loading || goal.trim().length < 4}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md sys-btn-primary disabled:opacity-45 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{copy.roadmap.generatingBtn}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{copy.roadmap.generateBtn}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {engineNote && (
        <div className="px-4 py-3 rounded-lg bg-[#051B3B]/90 border border-[#38D4FF]/45 text-xs font-medium text-[#C6E8FF] flex items-center gap-2">
          <Cpu className="w-4 h-4 text-[#38D4FF] shrink-0" />
          <span>{engineNote}</span>
        </div>
      )}

      {deployBanner && (
        <div className="px-4 py-3 rounded-lg bg-[#07221B] border border-[#22C55E]/40 text-xs font-medium text-[#86EFAC] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
          <span>{deployBanner}</span>
        </div>
      )}

      {/* Saved Roadmaps Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Saved Roadmaps Sidebar List */}
        <section className="lg:col-span-4 sys-panel rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#9BE7FF]/20">
            <h3 className="text-sm font-semibold text-[#F4FBFF] flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#38D4FF]" />
              <span>{copy.roadmap.savedTitle}</span>
            </h3>
            <span className="font-mono text-xs text-[#6FA0CC] tabular-nums">
              {state.roadmaps.length}
            </span>
          </div>

          {state.roadmaps.length === 0 ? (
            <p className="text-xs text-[#8CC2E8] leading-relaxed py-4">
              {copy.roadmap.emptySaved}
            </p>
          ) : (
            <div className="divide-y divide-[#9BE7FF]/18">
              {state.roadmaps.map((rm) => {
                const isSelected = activeRoadmap?.id === rm.id;
                const totalQ = rm.phases.reduce((acc, p) => acc + p.quests.length, 0);
                const deployedQ = rm.phases.reduce(
                  (acc, p) => acc + p.quests.filter((q) => Boolean(q.deployedQuestId)).length,
                  0
                );
                return (
                  <div
                    key={rm.id}
                    className={`py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3 ${
                      isSelected ? 'opacity-100' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveRoadmapId(rm.id);
                        setSelectedDraftIds({});
                      }}
                      className="text-start flex-1 min-w-0 space-y-1 cursor-pointer"
                    >
                      <p
                        className={`text-sm font-semibold truncate ${
                          isSelected ? 'text-[#38D4FF]' : 'text-[#D6F2FF]'
                        }`}
                      >
                        {rm.roadmapTitle}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-[#6FA0CC] font-mono tabular-nums">
                        <span style={{ color: ATTRIBUTE_META[rm.category].color }}>
                          {copy.attributes[rm.category]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {deployedQ}/{totalQ}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{rm.timeframeWeeks}w</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteRoadmap(rm.id)}
                      aria-label={copy.common.delete}
                      className="p-1.5 rounded-md text-[#6FA0CC] hover:text-[#FB7185] hover:bg-[#051B3B]/75 transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Active Roadmap Details & Phase Deployment */}
        <section className="lg:col-span-8 sys-panel rounded-lg p-6 space-y-6">
          {!activeRoadmap ? (
            <div className="py-12 text-center space-y-2">
              <Compass className="w-8 h-8 text-[#38D4FF]/60 mx-auto" />
              <p className="text-sm text-[#8CC2E8] max-w-md mx-auto leading-relaxed">
                {copy.roadmap.emptySaved}
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#9BE7FF]/20">
                <div className="space-y-1.5 min-w-0">
                  <h3 className="text-lg font-bold text-[#F4FBFF]">
                    {activeRoadmap.roadmapTitle}
                  </h3>
                  {activeRoadmap.summary && (
                    <p className="text-sm text-[#8CC2E8] leading-relaxed">
                      {activeRoadmap.summary}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleSelectAllAvailable(activeRoadmap)}
                    className="px-3 py-1.5 rounded-md border border-[#225CA6] text-xs font-medium text-[#C6E8FF] hover:text-white hover:bg-[#051B3B]/75 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copy.roadmap.selectAll}
                  </button>
                  <button
                    type="button"
                    disabled={selectedIdsForActive.length === 0}
                    onClick={() => handleDeployIds(activeRoadmap.id, selectedIdsForActive)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md sys-btn-primary disabled:opacity-40 text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>
                      {copy.roadmap.deploySelectedBtn} ({selectedIdsForActive.length})
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                {activeRoadmap.phases.map((phase, idx) => {
                  const undeployedInPhase = phase.quests
                    .filter((q) => !q.deployedQuestId)
                    .map((q) => q.id);

                  return (
                    <div
                      key={`${activeRoadmap.id}-ph-${idx}`}
                      className="rounded-lg border border-[#9BE7FF]/20 bg-[#041430]/55 p-5 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#9BE7FF]/15">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs font-mono text-[#38D4FF]">
                            <span>{phase.phaseLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans text-sm font-bold text-[#F4FBFF]">
                              {phase.phaseTitle}
                            </span>
                          </div>
                          {phase.objective && (
                            <p className="text-xs text-[#8CC2E8] leading-relaxed">
                              {phase.objective}
                            </p>
                          )}
                        </div>

                        {undeployedInPhase.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleDeployIds(activeRoadmap.id, undeployedInPhase)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#051938]/70 hover:bg-[#082654]/85 border border-[#225CA6] text-xs font-medium text-[#D6F2FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <CalendarPlus className="w-3.5 h-3.5 text-[#38D4FF]" />
                            <span>{copy.roadmap.deployAllBtn}</span>
                          </button>
                        )}
                      </div>

                      <div className="divide-y divide-[#9BE7FF]/18">
                        {phase.quests.map((draft) => {
                          const isDeployed = Boolean(draft.deployedQuestId);
                          const isChecked = Boolean(selectedDraftIds[draft.id]);
                          const attrColor = ATTRIBUTE_META[draft.category].color;

                          return (
                            <div
                              key={draft.id}
                              className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                            >
                              <button
                                type="button"
                                disabled={isDeployed}
                                onClick={() => toggleDraft(draft.id)}
                                className="flex items-start gap-3 text-start flex-1 min-w-0 cursor-pointer disabled:cursor-default"
                              >
                                <span
                                  className={`mt-0.5 w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 transition-colors ${
                                    isDeployed
                                      ? 'border-[#4ADE80] bg-[#4ADE80]/20 text-[#4ADE80]'
                                      : isChecked
                                        ? 'border-[#38D4FF] bg-[#38D4FF] text-[#021024]'
                                        : 'border-[#5CE1FF]/55 bg-transparent'
                                  }`}
                                >
                                  {(isDeployed || isChecked) && <Check className="w-3 h-3" />}
                                </span>

                                <div className="min-w-0 space-y-1">
                                  <p
                                    className={`text-sm font-semibold ${
                                      isDeployed ? 'text-[#6FA0CC]' : 'text-[#E8FAFF]'
                                    }`}
                                  >
                                    {draft.title}
                                  </p>
                                  {draft.description && (
                                    <p className="text-xs text-[#8CC2E8] leading-relaxed">
                                      {draft.description}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-2 text-xs text-[#6FA0CC] flex-wrap tabular-nums">
                                    <span style={{ color: attrColor }} className="font-medium">
                                      {copy.attributes[draft.category]}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono text-[#38D4FF]">
                                      +{DIFFICULTY_XP[draft.difficulty] ?? 60} XP
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 font-mono">
                                      <Clock className="w-3 h-3" />
                                      {draft.durationMinutes} {copy.common.minutes}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono">
                                      {copy.roadmap.dayLabel} +{draft.dayOffset}
                                    </span>
                                  </div>
                                </div>
                              </button>

                              {isDeployed && (
                                <span className="text-xs font-semibold text-[#4ADE80] whitespace-nowrap shrink-0">
                                  {copy.roadmap.deployedBadge}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
