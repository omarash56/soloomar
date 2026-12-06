import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { ATTRIBUTE_META } from '../lib/progression';
import type { AttributeKey, Quest } from '../types/system';

interface MissionsViewProps {
  onOpenCreateQuest: () => void;
  onEditQuest: (quest: Quest) => void;
  onStartTrial: (quest: Quest) => void;
}

export function MissionsView({ onOpenCreateQuest, onEditQuest, onStartTrial }: MissionsViewProps) {
  const { state, deleteQuest } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AttributeKey>('all');
  const [expandedQuestId, setExpandedQuestId] = useState<string | null>(null);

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

  const categories: Array<'all' | AttributeKey> = [
    'all',
    'academic',
    'physical',
    'skills',
    'discipline',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-[#E8FAFF] sys-text-glow">
            {copy.missions.title}
          </h2>
          <p className="text-sm text-[#8CC2E8] max-w-2xl leading-relaxed">
            {copy.missions.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCreateQuest}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md sys-btn-primary text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{copy.common.newQuest}</span>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="sys-panel rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#5C89B8] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.missions.searchPlaceholder}
            className="w-full ps-10 pe-4 py-2 rounded-md bg-[#030B1B] border border-[#18437C] text-sm text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#38D4FF]"
          />
        </div>

        {/* Status & Category Segmented Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 rounded-md bg-[#030B1B] border border-[#143668]">
            {(['all', 'pending', 'completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#08254E] text-[#E8FAFF] border border-[#38D4FF]/40'
                    : 'text-[#7EA8D6] hover:text-white border border-transparent'
                }`}
              >
                {copy.common[st]}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center p-1 rounded-md bg-[#030B1B] border border-[#143668] overflow-x-auto max-w-full">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#08254E] text-[#E8FAFF] border border-[#38D4FF]/40'
                    : 'text-[#7EA8D6] hover:text-white border border-transparent'
                }`}
              >
                {cat === 'all' ? copy.common.all : copy.attributes[cat]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mission List */}
      {filtered.length === 0 ? (
        <div className="sys-panel rounded-lg p-12 text-center space-y-4">
          <p className="text-lg font-bold text-[#E8FAFF]">{copy.missions.emptyTitle}</p>
          <p className="text-sm text-[#8CC2E8] max-w-md mx-auto">{copy.missions.emptyDesc}</p>
          <button
            type="button"
            onClick={onOpenCreateQuest}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md sys-btn-primary text-sm font-extrabold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.common.newQuest}</span>
          </button>
        </div>
      ) : (
        <div className="sys-panel rounded-lg divide-y divide-[#12305E]">
          {filtered.map((quest) => {
            const attrColor = ATTRIBUTE_META[quest.category].color;
            const isCompleted = quest.status === 'completed';
            const isExpanded = expandedQuestId === quest.id;
            const earnedTitleText =
              lang === 'ar'
                ? quest.trialRecord?.earnedTitleAr
                : quest.trialRecord?.earnedTitleEn;

            return (
              <div key={quest.id} className="p-5 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {isCompleted && (
                        <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
                      )}
                      <h3
                        className={`text-base font-bold truncate ${
                          isCompleted ? 'text-[#7EA8D6] line-through' : 'text-[#E8FAFF]'
                        }`}
                      >
                        {quest.title}
                      </h3>
                      {isCompleted && earnedTitleText && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#4ADE80]">
                          <Award className="w-3.5 h-3.5" />
                          <span>[{earnedTitleText}]</span>
                        </span>
                      )}
                    </div>

                    {quest.description && (
                      <p className="text-sm text-[#8CC2E8] line-clamp-2 leading-relaxed">
                        {quest.description}
                      </p>
                    )}

                    {/* Zero-pill unboxed metadata line */}
                    <div className="flex items-center gap-2 text-xs text-[#7EA8D6] flex-wrap tabular-nums">
                      <span style={{ color: attrColor }} className="font-semibold">
                        {copy.attributes[quest.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{copy.difficulties[quest.difficulty]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-[#38D4FF]">
                        +{quest.trialRecord?.awardedXp ?? quest.xpReward} XP
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {copy.missions.fieldPriority}: {copy.priorities[quest.priority]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{quest.scheduledDate}</span>
                      {quest.scheduledTime && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{quest.scheduledTime}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex items-center gap-2 shrink-0">
                    {!isCompleted ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onStartTrial(quest)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-md sys-btn-primary text-xs font-extrabold whitespace-nowrap cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>{copy.common.verifyAndComplete}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditQuest(quest)}
                          aria-label={copy.common.edit}
                          className="p-2 rounded-md border border-[#1B4B8A] text-[#8CC2E8] hover:text-white hover:border-[#38D4FF] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteQuest(quest.id)}
                          aria-label={copy.common.delete}
                          className="p-2 rounded-md border border-[#1B4B8A] text-[#8CC2E8] hover:text-[#FB7185] hover:border-[#FB7185]/50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        {quest.trialRecord && (
                          <button
                            type="button"
                            onClick={() => setExpandedQuestId(isExpanded ? null : quest.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#041530] border border-[#1B4B8A] text-xs font-semibold text-[#38D4FF] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <span className="font-mono tabular-nums">
                              {copy.missions.trialScoreLabel}: {quest.trialRecord.score}/100
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteQuest(quest.id)}
                          aria-label={copy.common.delete}
                          className="p-2 rounded-md border border-[#1B4B8A] text-[#8CC2E8] hover:text-[#FB7185] hover:border-[#FB7185]/50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Expandable Verification Trial Record for Completed Quests */}
                {isCompleted && isExpanded && quest.trialRecord && (
                  <div className="pt-3 mt-2 border-t border-[#143668] space-y-2.5 text-sm">
                    <div>
                      <span className="text-xs font-semibold text-[#38D4FF]">
                        {copy.trial.questionLabel}:{' '}
                      </span>
                      <span className="text-[#C6E8FF]">{quest.trialRecord.question}</span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-[#7EA8D6]">
                        {copy.trial.answerLabel}:{' '}
                      </span>
                      <span className="text-[#9CCAF0]">{quest.trialRecord.answer}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#4ADE80] flex-wrap">
                      <span className="font-bold">{quest.trialRecord.verdictTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#C6E8FF]">{quest.trialRecord.feedback}</span>
                      {earnedTitleText && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-[#4ADE80]">
                            {copy.missions.earnedTitleLabel}: [{earnedTitleText}]
                          </span>
                        </>
                      )}
                      {quest.trialRecord.bonusPercent > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#FBBF24]">
                            +{quest.trialRecord.bonusPercent}% {copy.missions.bonusLabel}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
