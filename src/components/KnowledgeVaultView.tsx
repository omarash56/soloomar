import React, { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  CheckSquare,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Hash,
  Link2,
  Pin,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { ATTRIBUTE_META } from '../lib/progression';
import type { AttributeKey, KnowledgeNote } from '../types/system';

const ATTRIBUTES: AttributeKey[] = ['academic', 'physical', 'skills', 'discipline', 'perception'];

/** Lightweight safe Notion-like block renderer with interactive checkboxes */
function NotionBlockPreview({
  content,
  onToggleTaskLine,
}: {
  content: string;
  onToggleTaskLine: (lineIndex: number) => void;
}) {
  const lines = content.split('\n');

  return (
    <div className="space-y-2 text-sm text-[#C6E8FF] leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-2" />;
        }

        const taskMatch = line.match(/^(\s*)[-*]\s+\[([ xX])\]\s+(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[2].toLowerCase() === 'x';
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onToggleTaskLine(idx)}
              className="w-full flex items-start gap-2.5 text-start py-0.5 hover:bg-[#041530]/65 rounded-sm px-1 -mx-1 transition-colors cursor-pointer"
            >
              <span
                className={`mt-0.5 w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 transition-colors ${
                  checked
                    ? 'bg-[#38D4FF] border-[#38D4FF] text-[#021024]'
                    : 'border-[#5CE1FF]/55 bg-transparent'
                }`}
              >
                {checked && <Check className="w-3 h-3" />}
              </span>
              <span className={checked ? 'line-through text-[#6FA0CC]' : 'text-[#D6F2FF]'}>
                {taskMatch[3]}
              </span>
            </button>
          );
        }

        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-sm font-bold text-[#F4FBFF] pt-2">
              {trimmed.slice(4)}
            </h4>
          );
        }

        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={idx} className="text-base font-bold text-[#F4FBFF] pt-2.5 border-b border-[#9BE7FF]/20 pb-1">
              {trimmed.slice(3)}
            </h3>
          );
        }

        if (trimmed.startsWith('# ')) {
          return (
            <h2 key={idx} className="text-lg font-bold text-[#F4FBFF] pt-2">
              {trimmed.slice(2)}
            </h2>
          );
        }

        if (trimmed.startsWith('> ')) {
          return (
            <div
              key={idx}
              className="px-3.5 py-2.5 rounded-md bg-[#041530]/65 border border-[#1B4B8A] text-xs sm:text-sm text-[#C6E8FF]"
            >
              {trimmed.slice(2)}
            </div>
          );
        }

        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-2 ps-1">
              <span className="text-[#38D4FF] select-none">•</span>
              <span>{trimmed.replace(/^[-*•]\s+/, '')}</span>
            </div>
          );
        }

        return <p key={idx}>{line}</p>;
      })}
    </div>
  );
}

export function KnowledgeVaultView() {
  const {
    state,
    addKnowledgeNote,
    updateKnowledgeNote,
    deleteKnowledgeNote,
    togglePinKnowledgeNote,
  } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | AttributeKey>('all');
  const [modeFilter, setModeFilter] = useState<'all' | 'pinned' | 'trial'>('all');

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    state.knowledgeNotes[0]?.id ?? null
  );
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [editorMode, setEditorMode] = useState<'preview' | 'edit'>('preview');

  // Draft fields for active/new document
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftCategory, setDraftCategory] = useState<AttributeKey>('academic');
  const [draftTags, setDraftTags] = useState('');
  const [draftUrl, setDraftUrl] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.knowledgeNotes]
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      })
      .filter((note) => {
        if (catFilter !== 'all' && note.category !== catFilter) return false;
        if (modeFilter === 'pinned' && !note.pinned) return false;
        if (modeFilter === 'trial' && note.sourceType !== 'trial') return false;
        if (q) {
          const hay = `${note.title} ${note.content} ${note.tags.join(' ')} ${note.sourceQuestTitle ?? ''}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      });
  }, [state.knowledgeNotes, search, catFilter, modeFilter]);

  const activeNote: KnowledgeNote | null = useMemo(() => {
    if (isCreatingNew) return null;
    return state.knowledgeNotes.find((n) => n.id === selectedNoteId) ?? filteredNotes[0] ?? null;
  }, [isCreatingNew, state.knowledgeNotes, selectedNoteId, filteredNotes]);

  // Sync draft state whenever active note changes
  useEffect(() => {
    if (isCreatingNew) return;
    if (activeNote) {
      setDraftTitle(activeNote.title);
      setDraftContent(activeNote.content);
      setDraftCategory(activeNote.category);
      setDraftTags(activeNote.tags.join(', '));
      setDraftUrl(activeNote.resourceUrl ?? '');
    }
  }, [activeNote, isCreatingNew]);

  const startNewPage = () => {
    setIsCreatingNew(true);
    setSelectedNoteId(null);
    setEditorMode('edit');
    setDraftTitle('');
    setDraftContent('');
    setDraftCategory('academic');
    setDraftTags('');
    setDraftUrl('');
  };

  const handleSelectNote = (note: KnowledgeNote) => {
    setIsCreatingNew(false);
    setSelectedNoteId(note.id);
    setEditorMode('preview');
  };

  const handleSaveDocument = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!draftTitle.trim() || !draftContent.trim()) return;

    const tags = draftTags
      .split(/[،,]/)
      .map((t) => t.trim())
      .filter(Boolean);

    const safeUrl =
      draftUrl.trim() && /^https?:\/\//i.test(draftUrl.trim())
        ? draftUrl.trim()
        : undefined;

    if (isCreatingNew || !activeNote) {
      const created = addKnowledgeNote({
        title: draftTitle.trim(),
        content: draftContent.trim(),
        category: draftCategory,
        tags,
        resourceUrl: safeUrl,
        pinned: false,
        sourceType: 'manual',
      });
      setIsCreatingNew(false);
      setSelectedNoteId(created.id);
      setEditorMode('preview');
    } else {
      updateKnowledgeNote(activeNote.id, {
        title: draftTitle.trim(),
        content: draftContent.trim(),
        category: draftCategory,
        tags,
        resourceUrl: safeUrl ?? '',
      });
      setEditorMode('preview');
    }

    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  const handleToggleCheckboxInPreview = (lineIdx: number) => {
    if (!activeNote) return;
    const lines = activeNote.content.split('\n');
    const target = lines[lineIdx];
    if (!target) return;
    if (/\[\s\]/.test(target)) {
      lines[lineIdx] = target.replace(/\[\s\]/, '[x]');
    } else if (/\[[xX]\]/.test(target)) {
      lines[lineIdx] = target.replace(/\[[xX]\]/, '[ ]');
    } else {
      return;
    }
    const nextContent = lines.join('\n');
    setDraftContent(nextContent);
    updateKnowledgeNote(activeNote.id, { content: nextContent });
  };

  const insertTemplate = (kind: 'checklist' | 'study' | 'lesson') => {
    const snippets = {
      checklist:
        lang === 'ar'
          ? '\n## قائمة التنفيذ\n- [ ] الخطوة الأولى\n- [ ] الخطوة الثانية\n- [ ] مراجعة النتيجة\n'
          : '\n## Action Checklist\n- [ ] First concrete step\n- [ ] Second concrete step\n- [ ] Verify result\n',
      study:
        lang === 'ar'
          ? '\n## الخلاصة الأساسية\n> أهم فكرة يجب تذكرها دائمًا\n\n- نقطة رئيسية 1\n- نقطة رئيسية 2\n\n## تطبيق عملي\n- [ ] تمرين تطبيقي على الفكرة\n'
          : '\n## Core Takeaway\n> Key insight worth remembering\n\n- Primary concept 1\n- Primary concept 2\n\n## Practical Application\n- [ ] Apply this concept in a drill\n',
      lesson:
        lang === 'ar'
          ? '\n## ماذا حدث؟\n- \n\n## الدرس المستفاد\n> \n\n## القاعدة للمستقبل\n- [ ] '
          : '\n## Context\n- \n\n## Lesson Learned\n> \n\n## Rule Going Forward\n- [ ] ',
    };
    setDraftContent((prev) => `${prev.trimEnd()}${snippets[kind]}`);
    setEditorMode('edit');
  };

  const getSourceLabel = (source: KnowledgeNote['sourceType']) => {
    if (source === 'trial') return copy.vault.sourceTrialLabel;
    if (source === 'inbox') return copy.vault.sourceInboxLabel;
    return copy.vault.sourceManualLabel;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-[#F4FBFF] tracking-tight">
            {copy.vault.title}
          </h2>
          <p className="text-sm text-[#8CC2E8] max-w-2xl leading-relaxed">
            {copy.vault.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={startNewPage}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md sys-btn-primary text-xs font-semibold whitespace-nowrap shrink-0 self-start cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{copy.vault.newNoteBtn}</span>
        </button>
      </div>

      {/* Notion-Inspired 2-Pane Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE: Page Tree, Search & Filters */}
        <aside className="lg:col-span-4 sys-panel rounded-lg p-3.5 space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6FA0CC] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={copy.vault.searchPlaceholder}
              className="sys-input w-full ps-9 pe-3 py-1.5 rounded-md text-xs"
            />
          </div>

          {/* Mode + Category Compact Filters */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center p-0.5 rounded-md bg-[#041530]/65 border border-[#9BE7FF]/20">
              {(['all', 'pinned', 'trial'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={`px-2 py-1 rounded-sm text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    modeFilter === m
                      ? 'bg-[#0A3066]/85 text-[#F4FBFF]'
                      : 'text-[#8CC2E8] hover:text-white'
                  }`}
                >
                  {m === 'all'
                    ? copy.common.all
                    : m === 'pinned'
                      ? copy.vault.pinnedOnly
                      : copy.vault.fromTrialsOnly}
                </button>
              ))}
            </div>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as 'all' | AttributeKey)}
              aria-label={copy.missions.fieldCategory}
              className="sys-input px-2 py-1 rounded-md text-[11px]"
            >
              <option value="all">{copy.common.all}</option>
              {ATTRIBUTES.map((a) => (
                <option key={a} value={a}>
                  {copy.attributes[a]}
                </option>
              ))}
            </select>
          </div>

          {/* Notion-Style Page Tree List */}
          <div className="max-h-[560px] overflow-y-auto divide-y divide-[#9BE7FF]/18 pt-1">
            {filteredNotes.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <BookMarked className="w-6 h-6 text-[#4B82B8] mx-auto" />
                <p className="text-xs text-[#8CC2E8]">{copy.vault.emptyTitle}</p>
              </div>
            ) : (
              filteredNotes.map((note) => {
                const isSelected = !isCreatingNew && activeNote?.id === note.id;
                const attrColor = ATTRIBUTE_META[note.category].color;

                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => handleSelectNote(note)}
                    className={`w-full text-start px-2.5 py-2.5 rounded-md transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[#00A3FF]/20 text-[#F4FBFF]'
                        : 'hover:bg-[#051938]/70 text-[#C6E8FF]'
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <FileText
                        className="w-3.5 h-3.5 mt-0.5 shrink-0"
                        style={{ color: attrColor }}
                      />
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs font-semibold truncate">{note.title}</p>
                        <p className="text-[11px] text-[#6FA0CC] truncate">
                          {note.content.replace(/[#>*[\]]/g, '').slice(0, 64)}
                        </p>
                      </div>
                    </div>
                    {note.pinned && (
                      <Pin className="w-3 h-3 text-[#FBBF24] shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT PANE: Notion Document Canvas & Properties */}
        <section className="lg:col-span-8 sys-panel rounded-lg p-5 sm:p-7 min-h-[520px] flex flex-col">
          {!isCreatingNew && !activeNote ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-14 space-y-3">
              <BookMarked className="w-9 h-9 text-[#38D4FF]/60" />
              <h3 className="text-base font-bold text-[#F4FBFF]">{copy.vault.emptyTitle}</h3>
              <p className="text-sm text-[#8CC2E8] max-w-md leading-relaxed">
                {copy.vault.emptyDesc}
              </p>
              <button
                type="button"
                onClick={startNewPage}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md sys-btn-primary text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{copy.vault.newNoteBtn}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveDocument} className="flex-1 flex flex-col space-y-5">
              {/* Document Top Action Bar */}
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#9BE7FF]/20 flex-wrap">
                <div className="inline-flex items-center p-0.5 rounded-md bg-[#051938]/70 border border-[#9BE7FF]/20">
                  <button
                    type="button"
                    disabled={isCreatingNew}
                    onClick={() => setEditorMode('preview')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 ${
                      editorMode === 'preview'
                        ? 'bg-[#0A3066]/85 text-[#F4FBFF]'
                        : 'text-[#8CC2E8] hover:text-white'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'قراءة' : 'Read'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode('edit')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                      editorMode === 'edit'
                        ? 'bg-[#0A3066]/85 text-[#F4FBFF]'
                        : 'text-[#8CC2E8] hover:text-white'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'تحرير' : 'Edit'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {savedToast && (
                    <span className="text-xs font-medium text-[#4ADE80] px-2">
                      {lang === 'ar' ? 'تم الحفظ' : 'Saved'}
                    </span>
                  )}

                  {activeNote && !isCreatingNew && (
                    <>
                      <button
                        type="button"
                        onClick={() => togglePinKnowledgeNote(activeNote.id)}
                        aria-label={copy.vault.pinnedOnly}
                        className={`p-1.5 rounded-md border border-[#9BE7FF]/20 transition-colors cursor-pointer ${
                          activeNote.pinned
                            ? 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/35'
                            : 'text-[#8CC2E8] hover:text-white hover:bg-[#051B3B]/75'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteKnowledgeNote(activeNote.id);
                          setSelectedNoteId(null);
                        }}
                        aria-label={copy.common.delete}
                        className="p-1.5 rounded-md border border-[#9BE7FF]/20 text-[#8CC2E8] hover:text-[#FB7185] hover:bg-[#051B3B]/75 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}

                  {editorMode === 'edit' && (
                    <button
                      type="submit"
                      disabled={!draftTitle.trim() || !draftContent.trim()}
                      className="px-3.5 py-1.5 rounded-md sys-btn-primary disabled:opacity-45 text-xs font-semibold cursor-pointer"
                    >
                      {copy.common.save}
                    </button>
                  )}
                </div>
              </div>

              {/* Large Notion-Style Page Title */}
              {editorMode === 'edit' ? (
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder={copy.vault.fieldTitlePlaceholder}
                  className="w-full bg-transparent text-2xl font-bold text-[#F4FBFF] placeholder-[#5C8AB8] focus:outline-none"
                />
              ) : (
                <h2 className="text-2xl font-bold text-[#F4FBFF] leading-snug">
                  {activeNote?.title}
                </h2>
              )}

              {/* Notion-Style Clean Inline Page Properties */}
              <div className="rounded-lg border border-[#9BE7FF]/20 bg-[#041430]/55 divide-y divide-[#9BE7FF]/18 text-xs">
                <div className="px-3.5 py-2 flex items-center justify-between gap-4">
                  <span className="text-[#6FA0CC] inline-flex items-center gap-1.5 shrink-0">
                    <Hash className="w-3.5 h-3.5" />
                    {copy.missions.fieldCategory}
                  </span>
                  {editorMode === 'edit' ? (
                    <select
                      value={draftCategory}
                      onChange={(e) => setDraftCategory(e.target.value as AttributeKey)}
                      className="sys-input px-2 py-1 rounded-sm text-xs"
                    >
                      {ATTRIBUTES.map((a) => (
                        <option key={a} value={a}>
                          {copy.attributes[a]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span
                      style={{ color: ATTRIBUTE_META[draftCategory].color }}
                      className="font-semibold"
                    >
                      {copy.attributes[draftCategory]}
                    </span>
                  )}
                </div>

                <div className="px-3.5 py-2 flex items-center justify-between gap-4">
                  <span className="text-[#6FA0CC] inline-flex items-center gap-1.5 shrink-0">
                    <Tag className="w-3.5 h-3.5" />
                    {copy.vault.fieldTags}
                  </span>
                  {editorMode === 'edit' ? (
                    <input
                      type="text"
                      value={draftTags}
                      onChange={(e) => setDraftTags(e.target.value)}
                      placeholder={copy.vault.fieldTagsPlaceholder}
                      className="sys-input flex-1 max-w-xs px-2 py-1 rounded-sm text-xs"
                    />
                  ) : (
                    <span className="font-mono text-[#8CC2E8] truncate">
                      {activeNote && activeNote.tags.length > 0
                        ? activeNote.tags.map((t) => `#${t}`).join('  ')
                        : '—'}
                    </span>
                  )}
                </div>

                <div className="px-3.5 py-2 flex items-center justify-between gap-4">
                  <span className="text-[#6FA0CC] inline-flex items-center gap-1.5 shrink-0">
                    <Link2 className="w-3.5 h-3.5" />
                    {copy.vault.fieldUrl}
                  </span>
                  {editorMode === 'edit' ? (
                    <input
                      type="url"
                      value={draftUrl}
                      onChange={(e) => setDraftUrl(e.target.value)}
                      placeholder={copy.vault.fieldUrlPlaceholder}
                      className="sys-input flex-1 max-w-xs px-2 py-1 rounded-sm text-xs font-mono"
                    />
                  ) : activeNote?.resourceUrl ? (
                    <a
                      href={activeNote.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[#38D4FF] hover:text-white truncate max-w-xs"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span className="truncate">{activeNote.resourceUrl}</span>
                    </a>
                  ) : (
                    <span className="text-[#4B82B8]">—</span>
                  )}
                </div>

                {activeNote && !isCreatingNew && (
                  <div className="px-3.5 py-2 flex items-center justify-between gap-4 text-[#6FA0CC] tabular-nums">
                    <span>{getSourceLabel(activeNote.sourceType)}</span>
                    <span className="font-mono text-[11px]">
                      {new Date(activeNote.updatedAt).toLocaleDateString(
                        lang === 'ar' ? 'ar-EG' : 'en-US',
                        { year: 'numeric', month: 'short', day: 'numeric' }
                      )}
                    </span>
                  </div>
                )}
              </div>

              {/* Editor vs Rendered Notion Blocks */}
              {editorMode === 'edit' ? (
                <div className="flex-1 flex flex-col space-y-3">
                  {/* Notion Quick Block Template Inserts */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] text-[#6FA0CC] me-1">
                      {lang === 'ar' ? 'إدراج سريع:' : 'Insert block:'}
                    </span>
                    <button
                      type="button"
                      onClick={() => insertTemplate('checklist')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#051938]/70 hover:bg-[#082654]/85 border border-[#9BE7FF]/20 text-[11px] text-[#C6E8FF] cursor-pointer"
                    >
                      <CheckSquare className="w-3 h-3 text-[#38D4FF]" />
                      <span>{lang === 'ar' ? 'قائمة مهام' : 'Checklist'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => insertTemplate('study')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#051938]/70 hover:bg-[#082654]/85 border border-[#9BE7FF]/20 text-[11px] text-[#C6E8FF] cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-[#38D4FF]" />
                      <span>{lang === 'ar' ? 'ملخص دراسة' : 'Study Notes'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => insertTemplate('lesson')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#051938]/70 hover:bg-[#082654]/85 border border-[#9BE7FF]/20 text-[11px] text-[#C6E8FF] cursor-pointer"
                    >
                      <FileText className="w-3 h-3 text-[#FBBF24]" />
                      <span>{lang === 'ar' ? 'درس مستفاد' : 'Lesson Learned'}</span>
                    </button>
                  </div>

                  <textarea
                    rows={12}
                    required
                    value={draftContent}
                    onChange={(e) => setDraftContent(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'اكتب بحرية... يدعم العناوين (#)، القوائم (-)، الاقتباسات (>)، ومربعات الإنجاز (- [ ])...'
                        : 'Write freely... Supports # headings, - bullets, > callouts, and - [ ] interactive checkboxes...'
                    }
                    className="sys-input flex-1 w-full px-4 py-3 rounded-lg text-sm leading-relaxed resize-y font-sans"
                  />
                </div>
              ) : (
                <div className="flex-1 pt-1">
                  <NotionBlockPreview
                    content={activeNote?.content ?? ''}
                    onToggleTaskLine={handleToggleCheckboxInPreview}
                  />
                </div>
              )}
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
