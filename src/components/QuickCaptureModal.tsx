import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  BookMarked,
  Calendar,
  CalendarDays,
  Clock,
  Coins,
  Command,
  Compass,
  CornerDownLeft,
  Globe,
  Inbox,
  LayoutDashboard,
  ListChecks,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Timer,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { addDaysToDateKey, ATTRIBUTE_META, getLocalDateKey } from '../lib/progression';
import type { AttributeKey, NavSection, Quest } from '../types/system';

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate?: (section: NavSection) => void;
  onOpenCreateQuest?: () => void;
  onOpenRitual?: (mode: 'morning' | 'evening') => void;
  onStartTrial?: (quest: Quest) => void;
}

interface CommandItem {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  shortcut?: string[];
  accent?: string;
  action: () => void;
}

function parseQuickText(raw: string): { detectedDate?: string; detectedTime?: string } {
  const today = getLocalDateKey();
  let detectedDate: string | undefined;
  let detectedTime: string | undefined;

  const timeMatch = raw.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (timeMatch) {
    detectedTime = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`;
  }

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

export function QuickCaptureModal({
  open,
  onClose,
  onNavigate,
  onOpenCreateQuest,
  onOpenRitual,
  onStartTrial,
}: QuickCaptureModalProps) {
  const {
    state,
    setLanguage,
    addInboxItem,
    deleteInboxItem,
    convertInboxToQuest,
    convertInboxToNote,
  } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [mode, setMode] = useState<'commands' | 'inbox'>('commands');
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Inbox capture state
  const [captureText, setCaptureText] = useState('');
  const [defaultCategory, setDefaultCategory] = useState<AttributeKey>('discipline');
  const [notice, setNotice] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const captureInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelectedIndex(0);
    window.setTimeout(() => {
      if (mode === 'commands') {
        searchInputRef.current?.focus();
      } else {
        captureInputRef.current?.focus();
      }
    }, 30);
  }, [open, mode]);

  const commands = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [];
    const actionsGroup = lang === 'ar' ? 'إجراءات سريعة' : 'Quick Actions';
    const navGroup = lang === 'ar' ? 'الانتقال السريع' : 'Navigation';
    const questsGroup = lang === 'ar' ? 'المهام النشطة' : 'Pending Missions';
    const notesGroup = lang === 'ar' ? 'خزينة المعرفة' : 'Knowledge Vault';

    if (onOpenCreateQuest) {
      items.push({
        id: 'act-new-quest',
        group: actionsGroup,
        label: copy.common.newQuest,
        subtitle: lang === 'ar' ? 'إضافة مهمة جديدة للمخطط' : 'Create a new mission',
        icon: Plus,
        shortcut: ['C'],
        accent: '#38D4FF',
        action: onOpenCreateQuest,
      });
    }

    items.push({
      id: 'act-capture',
      group: actionsGroup,
      label: lang === 'ar' ? 'التقاط فكرة لصندوق الوارد' : 'Capture thought to Inbox',
      subtitle:
        lang === 'ar'
          ? `لديك ${state.inboxItems.length} عناصر في الصندوق`
          : `${state.inboxItems.length} items waiting in inbox`,
      icon: Inbox,
      accent: '#38D4FF',
      action: () => setMode('inbox'),
    });

    if (onOpenRitual) {
      items.push(
        {
          id: 'act-morning',
          group: actionsGroup,
          label: copy.rituals.morningBtn,
          subtitle: lang === 'ar' ? 'تحديد أهم 3 مهام لليوم' : 'Lock in today’s Top 3 priorities',
          icon: Sun,
          accent: '#FBBF24',
          action: () => onOpenRitual('morning'),
        },
        {
          id: 'act-evening',
          group: actionsGroup,
          label: copy.rituals.eveningBtn,
          subtitle: lang === 'ar' ? 'مراجعة اليوم وترحيل المهام' : 'Reflect & roll over unfinished work',
          icon: Moon,
          accent: '#818CF8',
          action: () => onOpenRitual('evening'),
        }
      );
    }

    items.push({
      id: 'act-lang',
      group: actionsGroup,
      label: lang === 'ar' ? 'Switch interface to English' : 'التبديل إلى اللغة العربية',
      icon: Globe,
      action: () => {
        setLanguage(lang === 'ar' ? 'en' : 'ar');
        onClose();
      },
    });

    if (onNavigate) {
      const navEntries: Array<{
        id: NavSection;
        icon: React.ComponentType<{ className?: string }>;
        shortcut: string[];
      }> = [
        { id: 'status', icon: LayoutDashboard, shortcut: ['G', 'S'] },
        { id: 'missions', icon: ListChecks, shortcut: ['G', 'M'] },
        { id: 'planner', icon: CalendarDays, shortcut: ['G', 'P'] },
        { id: 'focus', icon: Timer, shortcut: ['G', 'F'] },
        { id: 'roadmap', icon: Compass, shortcut: ['G', 'R'] },
        { id: 'vault', icon: BookMarked, shortcut: ['G', 'V'] },
        { id: 'review', icon: Activity, shortcut: ['G', 'A'] },
        { id: 'shop', icon: Coins, shortcut: ['G', 'B'] },
        { id: 'titles', icon: Award, shortcut: ['G', 'T'] },
        { id: 'settings', icon: Settings, shortcut: ['G', ','] },
      ];

      navEntries.forEach((n) => {
        items.push({
          id: `nav-${n.id}`,
          group: navGroup,
          label: copy.nav[n.id],
          icon: n.icon,
          shortcut: n.shortcut,
          action: () => onNavigate(n.id),
        });
      });
    }

    // Active pending quests searchable directly from Command Palette
    state.quests
      .filter((q) => q.status === 'pending')
      .slice(0, 8)
      .forEach((quest) => {
        items.push({
          id: `quest-${quest.id}`,
          group: questsGroup,
          label: quest.title,
          subtitle: `${copy.attributes[quest.category]} · +${quest.xpReward} XP · ${quest.scheduledDate}`,
          icon: ShieldCheck,
          accent: ATTRIBUTE_META[quest.category].color,
          action: () => {
            if (onStartTrial) onStartTrial(quest);
            else if (onNavigate) onNavigate('missions');
          },
        });
      });

    // Knowledge Vault notes searchable directly
    state.knowledgeNotes.slice(0, 6).forEach((note) => {
      items.push({
        id: `note-${note.id}`,
        group: notesGroup,
        label: note.title,
        subtitle: note.tags.length > 0 ? note.tags.map((t) => `#${t}`).join(' ') : copy.attributes[note.category],
        icon: BookMarked,
        accent: ATTRIBUTE_META[note.category].color,
        action: () => {
          if (onNavigate) onNavigate('vault');
          else onClose();
        },
      });
    });

    return items;
  }, [
    lang,
    copy,
    state.inboxItems.length,
    state.quests,
    state.knowledgeNotes,
    onOpenCreateQuest,
    onOpenRitual,
    onNavigate,
    onStartTrial,
    setLanguage,
    onClose,
  ]);

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
        item.group.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, mode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (mode !== 'commands' || filteredCommands.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const picked = filteredCommands[selectedIndex];
        if (picked) picked.action();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, mode, filteredCommands, selectedIndex, onClose]);

  if (!open) return null;

  const previewParsed = parseQuickText(captureText);

  const handleCapture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!captureText.trim()) return;
    const { detectedDate, detectedTime } = parseQuickText(captureText);
    addInboxItem(captureText.trim(), detectedDate, detectedTime);
    setCaptureText('');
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

  // Group filtered commands preserving order
  const groupedCommands: Array<{ group: string; items: Array<{ item: CommandItem; flatIndex: number }> }> = [];
  filteredCommands.forEach((item, flatIndex) => {
    let bucket = groupedCommands.find((g) => g.group === item.group);
    if (!bucket) {
      bucket = { group: item.group, items: [] };
      groupedCommands.push(bucket);
    }
    bucket.items.push({ item, flatIndex });
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-[#01050E]/78 backdrop-blur-xs flex items-start justify-center p-4 pt-14 sm:pt-20"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-[#2B78C9]/70 bg-[#030E24]/96 backdrop-blur-xl shadow-[0_28px_80px_-16px_rgba(0,0,0,0.9)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Mode Tabs (Linear Command Palette | Quick Capture Inbox) */}
        <div className="px-4 py-2.5 border-b border-[#9BE7FF]/20 flex items-center justify-between gap-3">
          <div className="inline-flex items-center p-0.5 rounded-md bg-[#051938]/70 border border-[#9BE7FF]/20">
            <button
              type="button"
              onClick={() => setMode('commands')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'commands'
                  ? 'bg-[#0A3066]/85 text-[#F4FBFF]'
                  : 'text-[#8CC2E8] hover:text-white'
              }`}
            >
              <Command className="w-3.5 h-3.5 text-[#38D4FF]" />
              <span>{lang === 'ar' ? 'لوحة الأوامر' : 'Commands'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('inbox')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'inbox'
                  ? 'bg-[#0A3066]/85 text-[#F4FBFF]'
                  : 'text-[#8CC2E8] hover:text-white'
              }`}
            >
              <Inbox className="w-3.5 h-3.5 text-[#38D4FF]" />
              <span>{copy.quickCapture.inboxTitle}</span>
              {state.inboxItems.length > 0 && (
                <span className="font-mono text-[11px] text-[#38D4FF] tabular-nums">
                  ({state.inboxItems.length})
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.common.close}
            className="p-1.5 rounded-md text-[#6FA0CC] hover:text-white hover:bg-[#072149]/80 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* MODE 1: LINEAR COMMAND PALETTE */}
        {mode === 'commands' ? (
          <div>
            <div className="relative border-b border-[#9BE7FF]/20">
              <Search className="w-4 h-4 text-[#6FA0CC] absolute top-1/2 -translate-y-1/2 start-4 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'ابحث عن أمر، قسم، مهمة، أو ملاحظة...'
                    : 'Type a command, view, mission, or note...'
                }
                className="w-full ps-11 pe-4 py-3.5 bg-transparent text-sm text-[#F4FBFF] placeholder-[#5C8AB8] focus:outline-none"
              />
            </div>

            <div className="max-h-[52vh] overflow-y-auto p-2 space-y-3">
              {groupedCommands.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm text-[#8CC2E8]">
                    {lang === 'ar'
                      ? `لا توجد نتائج مطابقة لـ «${query}»`
                      : `No matching commands for "${query}"`}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCaptureText(query);
                      setMode('inbox');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md sys-btn-primary text-xs font-semibold cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'ar'
                        ? 'حفظها كفكرة في صندوق الالتقاط'
                        : 'Save to Quick Capture Inbox'}
                    </span>
                  </button>
                </div>
              ) : (
                groupedCommands.map(({ group, items }) => (
                  <div key={group} className="space-y-0.5">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-[#6FA0CC]">
                      {group}
                    </div>
                    {items.map(({ item, flatIndex }) => {
                      const Icon = item.icon;
                      const isActive = flatIndex === selectedIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(flatIndex)}
                          onClick={() => item.action()}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-start transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#00A3FF]/20 text-[#F4FBFF]'
                              : 'text-[#C6E8FF] hover:bg-[#051938]/70'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Icon
                              className="w-4 h-4 shrink-0"
                              style={{ color: item.accent ?? (isActive ? '#38D4FF' : '#6FA0CC') }}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">{item.label}</p>
                              {item.subtitle && (
                                <p className="text-[11px] text-[#6FA0CC] truncate tabular-nums">
                                  {item.subtitle}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0" dir="ltr">
                            {item.shortcut ? (
                              item.shortcut.map((k) => (
                                <kbd key={k} className="sys-kbd">
                                  {k}
                                </kbd>
                              ))
                            ) : isActive ? (
                              <CornerDownLeft className="w-3.5 h-3.5 text-[#6FA0CC]" />
                            ) : null}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="px-4 py-2 border-t border-[#9BE7FF]/20 flex items-center justify-between text-[11px] text-[#6FA0CC]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="sys-kbd">↑↓</kbd>
                  <span>{lang === 'ar' ? 'تنقل' : 'Navigate'}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="sys-kbd">↵</kbd>
                  <span>{lang === 'ar' ? 'تنفيذ' : 'Select'}</span>
                </span>
              </div>
              <span className="inline-flex items-center gap-1">
                <kbd className="sys-kbd">Esc</kbd>
                <span>{copy.common.close}</span>
              </span>
            </div>
          </div>
        ) : (
          /* MODE 2: QUICK CAPTURE INBOX */
          <div className="p-4 sm:p-5 space-y-4 max-h-[70vh] overflow-y-auto">
            <form onSubmit={handleCapture} className="space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  ref={captureInputRef}
                  type="text"
                  maxLength={220}
                  value={captureText}
                  onChange={(e) => setCaptureText(e.target.value)}
                  placeholder={copy.quickCapture.inputPlaceholder}
                  className="sys-input flex-1 px-3.5 py-2.5 rounded-md text-sm"
                />
                <button
                  type="submit"
                  disabled={!captureText.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md sys-btn-primary disabled:opacity-45 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{copy.quickCapture.captureBtn}</span>
                </button>
              </div>

              {(previewParsed.detectedDate || previewParsed.detectedTime) && (
                <div className="flex items-center gap-3 text-xs font-mono text-[#38D4FF] tabular-nums">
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

            {notice && <p className="text-xs font-semibold text-[#4ADE80]">{notice}</p>}

            <div className="space-y-3 pt-3 border-t border-[#9BE7FF]/20">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="text-xs font-semibold text-[#C6E8FF]">
                  {copy.quickCapture.inboxTitle} ({state.inboxItems.length})
                </span>
                <select
                  value={defaultCategory}
                  onChange={(e) => setDefaultCategory(e.target.value as AttributeKey)}
                  aria-label={copy.missions.fieldCategory}
                  className="sys-input px-2.5 py-1 rounded-md text-xs"
                >
                  <option value="discipline">{copy.attributes.discipline}</option>
                  <option value="academic">{copy.attributes.academic}</option>
                  <option value="skills">{copy.attributes.skills}</option>
                  <option value="physical">{copy.attributes.physical}</option>
                  <option value="perception">{copy.attributes.perception}</option>
                </select>
              </div>

              {state.inboxItems.length === 0 ? (
                <p className="text-xs text-[#6FA0CC] py-8 text-center">
                  {copy.quickCapture.emptyInbox}
                </p>
              ) : (
                <div className="divide-y divide-[#9BE7FF]/18">
                  {state.inboxItems.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-medium text-[#E8FAFF] leading-snug">
                          {item.text}
                        </p>
                        {(item.detectedDate || item.detectedTime) && (
                          <div className="flex items-center gap-2 text-[11px] font-mono text-[#38D4FF] tabular-nums">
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#072149]/80 hover:bg-[#0A3066]/85 border border-[#1B4B8A] text-[11px] font-medium text-[#F4FBFF] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <ListChecks className="w-3.5 h-3.5 text-[#38D4FF]" />
                          <span>{copy.quickCapture.toQuestBtn}</span>
                          <ArrowRight className="w-3 h-3 opacity-60" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToNote(item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#041530]/65 hover:bg-[#082654]/85 border border-[#9BE7FF]/20 text-[11px] font-medium text-[#C6E8FF] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <BookMarked className="w-3.5 h-3.5 text-[#FBBF24]" />
                          <span>{copy.quickCapture.toNoteBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteInboxItem(item.id)}
                          aria-label={copy.common.delete}
                          className="p-1.5 rounded-md text-[#6FA0CC] hover:text-[#FB7185] hover:bg-[#051B3B]/75 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
