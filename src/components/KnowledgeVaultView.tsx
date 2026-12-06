import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  ExternalLink,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { ATTRIBUTE_META } from '../lib/progression';
import type { AttributeKey, KnowledgeNote } from '../types/system';

const ATTRIBUTES: AttributeKey[] = ['academic', 'physical', 'skills', 'discipline'];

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

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<AttributeKey>('academic');
  const [tagsInput, setTagsInput] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [pinned, setPinned] = useState(false);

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

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setCategory('academic');
    setTagsInput('');
    setResourceUrl('');
    setPinned(false);
    setFormOpen(true);
  };

  const openEdit = (note: KnowledgeNote) => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setCategory(note.category);
    setTagsInput(note.tags.join(', '));
    setResourceUrl(note.resourceUrl ?? '');
    setPinned(note.pinned);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const tags = tagsInput
      .split(/[،,]/)
      .map((t) => t.trim())
      .filter(Boolean);

    const safeUrl =
      resourceUrl.trim() && /^https?:\/\//i.test(resourceUrl.trim())
        ? resourceUrl.trim()
        : undefined;

    if (editingId) {
      updateKnowledgeNote(editingId, {
        title,
        content,
        category,
        tags,
        resourceUrl: safeUrl ?? '',
        pinned,
      });
    } else {
      addKnowledgeNote({
        title,
        content,
        category,
        tags,
        resourceUrl: safeUrl,
        pinned,
        sourceType: 'manual',
      });
    }
    setFormOpen(false);
    setEditingId(null);
  };

  const getSourceLabel = (source: KnowledgeNote['sourceType']) => {
    if (source === 'trial') return copy.vault.sourceTrialLabel;
    if (source === 'inbox') return copy.vault.sourceInboxLabel;
    return copy.vault.sourceManualLabel;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-[#F4FBFF] sys-text-glow">
            {copy.vault.title}
          </h2>
          <p className="text-sm text-[#8CC2E8] max-w-2xl leading-relaxed">
            {copy.vault.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xs sys-btn-primary text-xs font-extrabold whitespace-nowrap shrink-0 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{copy.vault.newNoteBtn}</span>
        </button>
      </div>

      {/* Create / Edit Note Panel */}
      {formOpen && (
        <section className="sys-panel rounded-xs p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#F4FBFF]">{copy.vault.newNoteBtn}</h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label={copy.common.close}
              className="p-1.5 text-[#8AB3D8] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8 space-y-1.5">
                <label htmlFor="vault-title" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.vault.fieldTitle}
                </label>
                <input
                  id="vault-title"
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={copy.vault.fieldTitlePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#5CE1FF]"
                />
              </div>

              <div className="md:col-span-4 space-y-1.5">
                <label htmlFor="vault-cat" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.missions.fieldCategory}
                </label>
                <select
                  id="vault-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AttributeKey)}
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white focus:outline-none focus:border-[#5CE1FF]"
                >
                  {ATTRIBUTES.map((a) => (
                    <option key={a} value={a}>
                      {copy.attributes[a]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="vault-content" className="block text-xs font-semibold text-[#C6E8FF]">
                {copy.vault.fieldContent}
              </label>
              <textarea
                id="vault-content"
                rows={5}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={copy.vault.fieldContentPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#5CE1FF] resize-y leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="vault-tags" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.vault.fieldTags}
                </label>
                <input
                  id="vault-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder={copy.vault.fieldTagsPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#5CE1FF]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="vault-url" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.vault.fieldUrl}
                </label>
                <input
                  id="vault-url"
                  type="url"
                  value={resourceUrl}
                  onChange={(e) => setResourceUrl(e.target.value)}
                  placeholder={copy.vault.fieldUrlPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm font-mono text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#5CE1FF]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-xs border border-[#1B4B8A] text-xs font-semibold text-[#C6E8FF] hover:text-white cursor-pointer"
              >
                {copy.common.cancel}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xs sys-btn-primary text-xs font-extrabold cursor-pointer"
              >
                {copy.common.save}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Filters */}
      <section className="sys-panel rounded-xs p-4 space-y-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#7EA8D6] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.vault.searchPlaceholder}
            className="w-full ps-10 pe-4 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#5CE1FF]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setCatFilter('all')}
              className={`px-3 py-1.5 rounded-xs text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                catFilter === 'all'
                  ? 'bg-[#00A8FF]/20 border-[#5CE1FF] text-white'
                  : 'bg-[#030B1B]/70 border-[#9BE7FF]/20 text-[#8AB3D8] hover:text-white'
              }`}
            >
              {copy.common.all}
            </button>
            {ATTRIBUTES.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setCatFilter(a)}
                className={`px-3 py-1.5 rounded-xs text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                  catFilter === a
                    ? 'bg-[#00A8FF]/20 border-[#5CE1FF] text-white'
                    : 'bg-[#030B1B]/70 border-[#9BE7FF]/20 text-[#8AB3D8] hover:text-white'
                }`}
              >
                {copy.attributes[a]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {(['all', 'pinned', 'trial'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-3 py-1.5 rounded-xs text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  modeFilter === m
                    ? 'bg-[#062247] border-[#5CE1FF] text-[#DCF6FF]'
                    : 'bg-[#030B1B]/60 border-[#9BE7FF]/18 text-[#8AB3D8] hover:text-white'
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
        </div>
      </section>

      {/* Notes Grid */}
      {filteredNotes.length === 0 ? (
        <section className="sys-panel rounded-xs py-14 px-6 text-center space-y-3">
          <BookMarked className="w-8 h-8 text-[#5CE1FF]/60 mx-auto" />
          <h3 className="text-base font-extrabold text-[#F4FBFF]">{copy.vault.emptyTitle}</h3>
          <p className="text-sm text-[#8CC2E8] max-w-md mx-auto leading-relaxed">
            {copy.vault.emptyDesc}
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xs sys-btn-primary text-xs font-extrabold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.vault.newNoteBtn}</span>
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNotes.map((note) => {
            const attrColor = ATTRIBUTE_META[note.category].color;
            return (
              <article
                key={note.id}
                className="sys-panel sys-panel-hover rounded-xs p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-extrabold text-[#F4FBFF] leading-snug">
                      {note.title}
                    </h3>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => togglePinKnowledgeNote(note.id)}
                        aria-label={copy.vault.pinnedOnly}
                        className={`p-1.5 transition-colors cursor-pointer ${
                          note.pinned ? 'text-[#FBBF24]' : 'text-[#6A9AC7] hover:text-white'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(note)}
                        aria-label={copy.common.edit}
                        className="p-1.5 text-[#6A9AC7] hover:text-white cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteKnowledgeNote(note.id)}
                        aria-label={copy.common.delete}
                        className="p-1.5 text-[#6A9AC7] hover:text-[#FB7185] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-[#C6E8FF] leading-relaxed whitespace-pre-line line-clamp-6">
                    {note.content}
                  </p>

                  {note.resourceUrl && (
                    <a
                      href={note.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-[#5CE1FF] hover:text-white transition-colors truncate max-w-full"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{note.resourceUrl}</span>
                    </a>
                  )}
                </div>

                {/* Unboxed clean metadata footer */}
                <div className="pt-3 border-t border-[#9BE7FF]/15 flex items-center justify-between gap-2 flex-wrap text-xs text-[#7EA8D6] tabular-nums">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span style={{ color: attrColor }} className="font-semibold">
                      {copy.attributes[note.category]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{getSourceLabel(note.sourceType)}</span>
                    {note.tags.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[#8CC2E8]">
                          {note.tags.map((t) => `#${t}`).join(' ')}
                        </span>
                      </>
                    )}
                  </div>
                  <span className="font-mono text-[11px]">
                    {new Date(note.updatedAt).toLocaleDateString(
                      lang === 'ar' ? 'ar-EG' : 'en-US',
                      { month: 'short', day: 'numeric' }
                    )}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
