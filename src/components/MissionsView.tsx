import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Columns3,
  List,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Signal,
  SignalHigh,
  SignalLow,
  Trash2,
  X,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { ATTRIBUTE_META } from '../lib/progression';
import type { AttributeKey, PriorityKey, Quest } from '../types/system';

interface MissionsViewProps {
  onOpenCreateQuest: () => void;
  onEditQuest: (quest: Quest) => void;
  onStartTrial: (quest: Quest) => void;
}

function PriorityIcon({ priority }: { priority: PriorityKey }) {
  if (priority === 'high') {
    return <SignalHigh className="w-3.5 h-3.5 text-[#F97316] shrink-0" />;
  }
  if (priority === 'medium') {
    return <Signal className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />;
  }
  return <SignalLow className="w-3.5 h-3.5 text-[#6FA0CC] shrink-0" />;
}

export function MissionsView({ onOpenCreateQuest, onEditQuest, onStartTrial }: MissionsViewProps) {
  const { state, deleteQuest } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AttributeKey>('all');
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [inspectedQuestId, setInspectedQuestId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return state.quests.filter((q) => {
      if (statusFilter !== 'all' && q.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && q.category !== categoryFilter) return false;
      if (
        qLower &&
        !q.title.toLowerCase().includes(qLower) &&
        !q.description.toLowerCase().includes(qLower)
      ) {
        return false;
      }
      return true;
    });
  }, [state.quests, search, statusFilter, categoryFilter]);

  const inspectedQuest = useMemo(
    () => state.quests.find((q) => q.id === inspectedQuestId) ?? null,
    [state.quests, inspectedQuestId]
  );

  // Board columns (Linear-style workflow lanes)
  const boardColumns = useMemo(() => {
    const highActive = filtered.filter((q) => q.status === 'pending' && q.priority === 'high');
    const standardActive = filtered.filter((q) => q.status === 'pending' && q.priority !== 'high');
    const completed = filtered.filter((q) => q.status === 'completed');

    return [
      {
        id: 'high',
        title: lang === 'ar' ? 'أولوية قصوى' : 'High Priority',
        accent: '#F97316',
        items: highActive,
      },
      {
        id: 'standard',
        title: lang === 'ar' ? 'قيد التنفيذ' : 'In Queue',
        accent: '#38D4FF',
        items: standardActive,
      },
      {
        id: 'done',
        title: copy.common.completed,
        accent: '#4ADE80',
        items: completed,
      },
    ];
  }, [filtered, lang, copy.common.completed]);

  const categories: Array<'all' | AttributeKey> = [
    'all',
    'academic',
    'physical',
    'skills',
    'discipline',
    'perception',
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-[#F4FBFF] tracking-tight">
            {copy.missions.title}
          </h2>
          <p className="text-sm text-[#8CC2E8] max-w-2xl leading-relaxed">
            {copy.missions.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Linear View Mode Switcher (List / Board) */}
          <div className="inline-flex items-center p-0.5 rounded-md bg-[#051938]/70 border border-[#1B4B8A]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#0A3066]/85 text-[#F4FBFF]'
                  : 'text-[#8CC2E8] hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'قائمة' : 'List'}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'board'
                  ? 'bg-[#0A3066]/85 text-[#F4FBFF]'
                  : 'text-[#8CC2E8] hover:text-white'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'لوحة' : 'Board'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCreateQuest}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md sys-btn-primary text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{copy.common.newQuest}</span>
          </button>
        </div>
      </div>

      {/* Linear-style Filter & Search Bar */}
      <div className="sys-panel rounded-lg p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-[#6FA0CC] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.missions.searchPlaceholder}
            className="sys-input w-full ps-9 pe-8 py-1.5 rounded-md text-xs sm:text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={copy.common.close}
              className="absolute top-1/2 -translate-y-1/2 end-2.5 text-[#6FA0CC] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status & Category Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-0.5 rounded-md bg-[#041530]/65 border border-[#9BE7FF]/20">
            {(['all', 'pending', 'completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#0A3066]/85 text-[#F4FBFF]'
                    : 'text-[#8CC2E8] hover:text-white'
                }`}
              >
                {copy.common[st]}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center p-0.5 rounded-md bg-[#041530]/65 border border-[#9BE7FF]/20 overflow-x-auto max-w-full">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#0A3066]/85 text-[#F4FBFF]'
                    : 'text-[#8CC2E8] hover:text-white'
                }`}
              >
                {cat === 'all' ? copy.common.all : copy.attributes[cat]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="sys-panel rounded-lg p-12 text-center space-y-3">
          <p className="text-base font-semibold text-[#F4FBFF]">{copy.missions.emptyTitle}</p>
          <p className="text-sm text-[#8CC2E8] max-w-md mx-auto">{copy.missions.emptyDesc}</p>
          <button
            type="button"
            onClick={onOpenCreateQuest}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md sys-btn-primary text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{copy.common.newQuest}</span>
          </button>
        </div>
      ) : viewMode === 'list' ? (
        /* LINEAR HIGH-DENSITY ISSUE LIST VIEW */
        <div className="sys-panel rounded-lg overflow-hidden divide-y divide-[#9BE7FF]/18">
          {filtered.map((quest) => {
            const attrColor = ATTRIBUTE_META[quest.category].color;
            const isCompleted = quest.status === 'completed';
            const isSelected = inspectedQuestId === quest.id;
            const earnedTitleText =
              lang === 'ar'
                ? quest.trialRecord?.earnedTitleAr
                : quest.trialRecord?.earnedTitleEn;

            return (
              <div
                key={quest.id}
                onClick={() => setInspectedQuestId(quest.id)}
                className={`group px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#38D4FF]/[0.08]' : 'hover:bg-[#041530]/65'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <PriorityIcon priority={quest.priority} />
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#4B82B8] group-hover:text-[#38D4FF] transition-colors shrink-0" />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-sm font-medium truncate ${
                          isCompleted ? 'text-[#6FA0CC] line-through' : 'text-[#E8FAFF]'
                        }`}
                      >
                        {quest.title}
                      </span>
                      {isCompleted && earnedTitleText && (
                        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-[#4ADE80] shrink-0">
                          <Award className="w-3 h-3" />
                          <span>[{earnedTitleText}]</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right-aligned Linear Metadata + Quick Actions */}
                <div
                  className="flex items-center justify-between md:justify-end gap-3 text-xs text-[#6FA0CC] tabular-nums shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span style={{ color: attrColor }} className="font-medium">
                      {copy.attributes[quest.category]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#38D4FF] font-medium">
                      +{quest.trialRecord?.awardedXp ?? quest.xpReward} XP
                    </span>
                    <span aria-hidden="true" className="hidden sm:inline">
                      ·
                    </span>
                    <span className="font-mono hidden sm:inline">{quest.scheduledDate}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    {!isCompleted ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onStartTrial(quest)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#072149]/80 hover:bg-[#38D4FF] text-[#D6F2FF] hover:text-[#021024] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>{copy.common.verifyAndComplete}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditQuest(quest)}
                          aria-label={copy.common.edit}
                          className="p-1.5 rounded-md text-[#6FA0CC] hover:text-white hover:bg-[#072149]/80 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      quest.trialRecord && (
                        <button
                          type="button"
                          onClick={() => setInspectedQuestId(quest.id)}
                          className="px-2 py-1 rounded-md bg-[#051938]/70 hover:bg-[#082654]/85 font-mono text-[11px] text-[#4ADE80] transition-colors cursor-pointer"
                        >
                          {quest.trialRecord.score}/100
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (inspectedQuestId === quest.id) setInspectedQuestId(null);
                        deleteQuest(quest.id);
                      }}
                      aria-label={copy.common.delete}
                      className="p-1.5 rounded-md text-[#6FA0CC] hover:text-[#FB7185] hover:bg-[#072149]/80 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LINEAR KANBAN BOARD VIEW */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {boardColumns.map((col) => (
            <section
              key={col.id}
              className="sys-panel rounded-lg p-3.5 space-y-3 min-h-[260px]"
            >
              <div className="flex items-center justify-between px-1 pb-2 border-b border-[#9BE7FF]/20">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: col.accent }}
                  />
                  <h3 className="text-xs font-semibold text-[#D6F2FF]">{col.title}</h3>
                </div>
                <span className="font-mono text-xs text-[#6FA0CC] tabular-nums">
                  {col.items.length}
                </span>
              </div>

              {col.items.length === 0 ? (
                <p className="text-xs text-[#6FA0CC] text-center py-8">{copy.common.noData}</p>
              ) : (
                <div className="space-y-2.5">
                  {col.items.map((quest) => {
                    const attrColor = ATTRIBUTE_META[quest.category].color;
                    const isCompleted = quest.status === 'completed';

                    return (
                      <div
                        key={quest.id}
                        onClick={() => setInspectedQuestId(quest.id)}
                        className="p-3.5 rounded-lg bg-[#041430]/60 hover:bg-[#051B3B]/75 border border-[#9BE7FF]/20 hover:border-[#2B78C9]/80 transition-all space-y-2.5 cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={`text-sm font-medium leading-snug ${
                              isCompleted ? 'text-[#6FA0CC] line-through' : 'text-[#F4FBFF]'
                            }`}
                          >
                            {quest.title}
                          </p>
                          <PriorityIcon priority={quest.priority} />
                        </div>

                        {quest.description && (
                          <p className="text-xs text-[#8CC2E8] line-clamp-2 leading-relaxed">
                            {quest.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-[#6FA0CC] tabular-nums">
                          <div className="flex items-center gap-1.5">
                            <span style={{ color: attrColor }} className="font-medium">
                              {copy.attributes[quest.category]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[#38D4FF]">
                              +{quest.xpReward} XP
                            </span>
                          </div>
                          <span className="font-mono">{quest.scheduledDate.slice(5)}</span>
                        </div>

                        {!isCompleted && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onStartTrial(quest);
                            }}
                            className="w-full py-1.5 rounded-md bg-[#051B3B]/75 hover:bg-[#38D4FF] text-[#C6E8FF] hover:text-[#021024] text-xs font-semibold transition-colors cursor-pointer"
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
          ))}
        </div>
      )}

      {/* LINEAR / NOTION SIDE-PEEK QUEST INSPECTOR DRAWER */}
      {inspectedQuest && (
        <div
          className="fixed inset-0 z-50 bg-[#01050E]/65 backdrop-blur-[2px] flex justify-end"
          role="dialog"
          aria-modal="true"
          onClick={() => setInspectedQuestId(null)}
        >
          <aside
            className="w-full max-w-md h-full bg-[#030D20] border-s border-[#225CA6] p-6 flex flex-col justify-between overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#9BE7FF]/20">
                <div className="flex items-center gap-2 text-xs font-mono text-[#6FA0CC]">
                  <PriorityIcon priority={inspectedQuest.priority} />
                  <span>{copy.priorities[inspectedQuest.priority]}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {inspectedQuest.status === 'completed'
                      ? copy.common.completed
                      : copy.common.pending}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedQuestId(null)}
                  aria-label={copy.common.close}
                  className="p-1.5 rounded-md text-[#8CC2E8] hover:text-white hover:bg-[#072149]/80 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold text-[#F4FBFF] leading-snug">
                  {inspectedQuest.title}
                </h3>
                {inspectedQuest.description ? (
                  <p className="text-sm text-[#8CC2E8] leading-relaxed whitespace-pre-line">
                    {inspectedQuest.description}
                  </p>
                ) : (
                  <p className="text-xs text-[#6FA0CC]">
                    {lang === 'ar' ? 'لا يوجد وصف إضافي لهذه المهمة.' : 'No additional notes.'}
                  </p>
                )}
              </div>

              {/* Notion-style clean property table */}
              <div className="rounded-lg border border-[#9BE7FF]/20 bg-[#041430]/55 divide-y divide-[#9BE7FF]/18 text-xs">
                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-[#6FA0CC]">{copy.missions.fieldCategory}</span>
                  <span
                    style={{ color: ATTRIBUTE_META[inspectedQuest.category].color }}
                    className="font-semibold"
                  >
                    {copy.attributes[inspectedQuest.category]}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-[#6FA0CC]">{copy.missions.fieldDifficulty}</span>
                  <span className="text-[#D6F2FF] font-medium">
                    {copy.difficulties[inspectedQuest.difficulty]}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between font-mono tabular-nums">
                  <span className="font-sans text-[#6FA0CC]">XP</span>
                  <span className="text-[#38D4FF] font-semibold">
                    +{inspectedQuest.trialRecord?.awardedXp ?? inspectedQuest.xpReward} XP
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between font-mono tabular-nums">
                  <span className="font-sans text-[#6FA0CC] inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {copy.missions.fieldDate}
                  </span>
                  <span className="text-[#C6E8FF]">
                    {inspectedQuest.scheduledDate}
                    {inspectedQuest.scheduledTime ? ` · ${inspectedQuest.scheduledTime}` : ''}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between font-mono tabular-nums">
                  <span className="font-sans text-[#6FA0CC] inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {copy.missions.fieldDuration}
                  </span>
                  <span className="text-[#C6E8FF]">
                    {inspectedQuest.durationMinutes} {copy.common.minutes}
                  </span>
                </div>
              </div>

              {/* Trial Record if verified */}
              {inspectedQuest.trialRecord && (
                <div className="p-4 rounded-lg bg-[#072018]/70 border border-[#22C55E]/30 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#4ADE80]">
                      {inspectedQuest.trialRecord.verdictTitle}
                    </span>
                    <span className="font-mono font-bold text-[#4ADE80] tabular-nums">
                      {inspectedQuest.trialRecord.score}/100
                    </span>
                  </div>
                  <p className="text-[#C6E8FF] leading-relaxed">
                    <strong className="text-[#8CC2E8]">{copy.trial.questionLabel}: </strong>
                    {inspectedQuest.trialRecord.question}
                  </p>
                  <p className="text-[#D6F2FF] leading-relaxed">
                    <strong className="text-[#8CC2E8]">{copy.trial.answerLabel}: </strong>
                    {inspectedQuest.trialRecord.answer}
                  </p>
                  <p className="text-[#86EFAC] leading-relaxed">
                    {inspectedQuest.trialRecord.feedback}
                  </p>
                </div>
              )}
            </div>

            {/* Bottom Inspector Actions */}
            <div className="pt-5 mt-6 border-t border-[#9BE7FF]/20 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const id = inspectedQuest.id;
                  setInspectedQuestId(null);
                  deleteQuest(id);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#1B4B8A] text-xs font-medium text-[#FB7185] hover:bg-[#FB7185]/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{copy.common.delete}</span>
              </button>

              <div className="flex items-center gap-2">
                {inspectedQuest.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const q = inspectedQuest;
                        setInspectedQuestId(null);
                        onEditQuest(q);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#225CA6] text-xs font-medium text-[#C6E8FF] hover:text-white hover:bg-[#072149]/80 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{copy.common.edit}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const q = inspectedQuest;
                        setInspectedQuestId(null);
                        onStartTrial(q);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md sys-btn-primary text-xs font-semibold cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{copy.common.verifyAndComplete}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
