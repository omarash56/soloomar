import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Calendar,
  Clock,
  Inbox,
  ListChecks,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { addDaysToDateKey, getLocalDateKey } from '../lib/progression';
import type { AttributeKey } from '../types/system';
import { SystemHeaderBox, SystemWindowFrame } from './SystemFrame';

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
}

function parseQuickText(raw: string): { detectedDate?: string; detectedTime?: string } {
  const today = getLocalDateKey();
  let detectedDate: string | undefined;
  let detectedTime: string | undefined;

  // Detect 24h HH:MM time (e.g., 17:30 or 9:00)
  const timeMatch = raw.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (timeMatch) {
    detectedTime = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`;
  }

  // Detect explicit YYYY-MM-DD
  const isoMatch = raw.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch) {
    detectedDate = isoMatch[1];
  } else if (/(غدًا|غدا|بكرة|بكره|\btomorrow\b)/i.test(raw)) {
    detectedDate = addDaysToDateKey(today, 1);
  } else if (/(اليوم|\btoday\b)/i.test(raw)) {
    detectedDate = today;
  }

  return { detectedDate, detectedTime };
}

export function QuickCaptureModal({ open, onClose }: QuickCaptureModalProps) {
  const {
    state,
    addInboxItem,
    deleteInboxItem,
    convertInboxToQuest,
    convertInboxToNote,
  } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [text, setText] = useState('');
  const [defaultCategory, setDefaultCategory] = useState<AttributeKey>('discipline');
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const previewParsed = parseQuickText(text);

  const handleCapture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const { detectedDate, detectedTime } = parseQuickText(text);
    addInboxItem(text.trim(), detectedDate, detectedTime);
    setText('');
  };

  const handleToQuest = (id: string) => {
    const q = convertInboxToQuest(id, { category: defaultCategory });
    if (q) {
      setNotice(copy.quickCapture.convertedToast);
      window.setTimeout(() => setNotice(null), 2500);
    }
  };

  const handleToNote = (id: string) => {
    const n = convertInboxToNote(id, defaultCategory);
    if (n) {
      setNotice(copy.quickCapture.convertedToast);
      window.setTimeout(() => setNotice(null), 2500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#01040A]/82 backdrop-blur-xs flex items-start justify-center p-4 pt-12 sm:pt-16"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto">
        <SystemWindowFrame innerClassName="space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#9BE7FF]/20">
            <div className="space-y-2 min-w-0">
              <div className="flex justify-start">
                <SystemHeaderBox title={copy.quickCapture.modalTitle} compact />
              </div>
              <p className="text-xs text-[#9BC6E8] leading-relaxed">
                {copy.quickCapture.modalSubtitle}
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

          {/* Instant Capture Input */}
          <form onSubmit={handleCapture} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                ref={inputRef}
                type="text"
                maxLength={220}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={copy.quickCapture.inputPlaceholder}
                className="flex-1 px-4 py-3 rounded-xs bg-[#030B1B] border border-[#2B78C9] text-sm text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#5CE1FF]"
              />
              <button
                type="submit"
                disabled={!text.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xs sys-btn-primary disabled:opacity-45 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>{copy.quickCapture.captureBtn}</span>
              </button>
            </div>

            {(previewParsed.detectedDate || previewParsed.detectedTime) && (
              <div className="flex items-center gap-3 text-xs font-mono text-[#5CE1FF] tabular-nums">
                {previewParsed.detectedDate && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {previewParsed.detectedDate}
                  </span>
                )}
                {previewParsed.detectedTime && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {previewParsed.detectedTime}
                  </span>
                )}
              </div>
            )}
          </form>

          {notice && (
            <p className="text-xs font-semibold text-[#67FF9A]">{notice}</p>
          )}

          {/* Inbox Queue */}
          <div className="space-y-3 pt-2 border-t border-[#9BE7FF]/18">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#F4FBFF]">
                <Inbox className="w-4 h-4 text-[#5CE1FF]" />
                <span>{copy.quickCapture.inboxTitle}</span>
                <span className="font-mono text-xs text-[#7EA8D6] tabular-nums">
                  ({state.inboxItems.length})
                </span>
              </div>

              <select
                value={defaultCategory}
                onChange={(e) => setDefaultCategory(e.target.value as AttributeKey)}
                aria-label={copy.missions.fieldCategory}
                className="px-2.5 py-1.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-xs text-[#C6E8FF] focus:outline-none focus:border-[#5CE1FF]"
              >
                <option value="discipline">{copy.attributes.discipline}</option>
                <option value="academic">{copy.attributes.academic}</option>
                <option value="skills">{copy.attributes.skills}</option>
                <option value="physical">{copy.attributes.physical}</option>
              </select>
            </div>

            {state.inboxItems.length === 0 ? (
              <p className="text-xs text-[#8AB3D8] py-6 text-center">
                {copy.quickCapture.emptyInbox}
              </p>
            ) : (
              <div className="divide-y divide-[#9BE7FF]/15">
                {state.inboxItems.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-[#F4FBFF] leading-snug">
                        {item.text}
                      </p>
                      {(item.detectedDate || item.detectedTime) && (
                        <div className="flex items-center gap-2 text-[11px] font-mono text-[#5CE1FF] tabular-nums">
                          {item.detectedDate && <span>{item.detectedDate}</span>}
                          {item.detectedDate && item.detectedTime && <span aria-hidden="true">·</span>}
                          {item.detectedTime && <span>{item.detectedTime}</span>}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleToQuest(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xs bg-[#061C3B] hover:bg-[#0B2E5E] border border-[#5CE1FF]/45 text-[11px] font-bold text-[#DCF6FF] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <ListChecks className="w-3.5 h-3.5 text-[#5CE1FF]" />
                        <span>{copy.quickCapture.toQuestBtn}</span>
                        <ArrowRight className="w-3 h-3 opacity-70" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToNote(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xs bg-[#030D20] hover:bg-[#071D3F] border border-[#9BE7FF]/28 text-[11px] font-semibold text-[#C6E8FF] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <BookMarked className="w-3.5 h-3.5 text-[#FBBF24]" />
                        <span>{copy.quickCapture.toNoteBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteInboxItem(item.id)}
                        aria-label={copy.common.delete}
                        className="p-1.5 text-[#7EA8D6] hover:text-[#FB7185] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SystemWindowFrame>
      </div>
    </div>
  );
}
