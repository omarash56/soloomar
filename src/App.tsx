import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BookMarked,
  CalendarDays,
  ChevronRight,
  Coins,
  Compass,
  Flame,
  Gem,
  Ghost,
  Globe,
  Keyboard,
  LayoutDashboard,
  ListChecks,
  Menu,
  MoonStar,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { SystemProvider, useSystem } from './context/SystemContext';
import { getCopy } from './lib/i18n';
import { getLocalDateKey, getRankTier, getXpRequiredForLevel, MAX_LEVEL } from './lib/progression';
import { playSystemSound } from './lib/sound';
import type { NavSection, Quest, RealmTheme } from './types/system';
import { AwakeningScreen } from './components/AwakeningScreen';
import { StatusView } from './components/StatusView';
import { MissionsView } from './components/MissionsView';
import { RoadmapArchitectView } from './components/RoadmapArchitectView';
import { PlannerView } from './components/PlannerView';
import { FocusTimerView } from './components/FocusTimerView';
import { RewardShopView } from './components/RewardShopView';
import { KnowledgeVaultView } from './components/KnowledgeVaultView';
import { ReviewView } from './components/ReviewView';
import { TitlesView } from './components/TitlesView';
import { SettingsView } from './components/SettingsView';
import { QuestFormModal } from './components/QuestFormModal';
import { VerificationTrialModal } from './components/VerificationTrialModal';
import { CelebrationOverlay } from './components/CelebrationOverlay';
import { WorldBackdrop } from './components/WorldBackdrop';
import { QuickCaptureModal } from './components/QuickCaptureModal';
import { DailyRitualsModal } from './components/DailyRitualsModal';
import { ReminderEngine } from './components/ReminderEngine';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ShadowArmyView } from './components/ShadowArmyView';
import { SkillsView } from './components/SkillsView';
import { JobChangeModal } from './components/JobChangeModal';
import { EmergencyQuestModal } from './components/EmergencyQuestModal';

interface NavGroup {
  groupAr: string;
  groupEn: string;
  items: Array<{
    id: NavSection;
    icon: React.ComponentType<{ className?: string }>;
    shortcut: string;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    groupAr: 'مساحة العمل',
    groupEn: 'Workspace',
    items: [
      { id: 'status', icon: LayoutDashboard, shortcut: 'G S' },
      { id: 'missions', icon: ListChecks, shortcut: 'G M' },
      { id: 'planner', icon: CalendarDays, shortcut: 'G P' },
      { id: 'focus', icon: Timer, shortcut: 'G F' },
    ],
  },
  {
    groupAr: 'التخطيط والقوى',
    groupEn: 'Strategy & Powers',
    items: [
      { id: 'roadmap', icon: Compass, shortcut: 'G R' },
      { id: 'vault', icon: BookMarked, shortcut: 'G V' },
      { id: 'shadows', icon: Ghost, shortcut: 'G H' },
      { id: 'skills', icon: Gem, shortcut: 'G K' },
    ],
  },
  {
    groupAr: 'التقدم والنظام',
    groupEn: 'Progression',
    items: [
      { id: 'review', icon: Activity, shortcut: 'G A' },
      { id: 'shop', icon: Coins, shortcut: 'G B' },
      { id: 'titles', icon: Award, shortcut: 'G T' },
      { id: 'settings', icon: Settings, shortcut: 'G ,' },
    ],
  },
];

const REALM_OPTIONS: Array<{
  id: RealmTheme;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  accent: string;
}> = [
  { id: 'abyssal', icon: Sparkles, accent: '#5CE1FF' },
  { id: 'ember', icon: Flame, accent: '#FB923C' },
  { id: 'void', icon: MoonStar, accent: '#A78BFA' },
];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

function SystemShell() {
  const { state, setLanguage, setRealm } = useSystem();
  const { player, activityByDate, inboxItems, quests, knowledgeNotes } = state;
  const lang = player.language;
  const copy = getCopy(lang);

  const [activeSection, setActiveSection] = useState<NavSection>('status');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Modals
  const [questModalOpen, setQuestModalOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [defaultQuestDate, setDefaultQuestDate] = useState<string | undefined>(undefined);
  const [trialQuest, setTrialQuest] = useState<Quest | null>(null);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [ritualModalMode, setRitualModalMode] = useState<'morning' | 'evening' | null>(null);
  const [jobChangeOpen, setJobChangeOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // Linear-style "G then <key>" chord tracker
  const gChordRef = useRef<number>(0);

  const openCreateQuest = (dateKey?: string) => {
    setEditingQuest(null);
    setDefaultQuestDate(dateKey);
    setQuestModalOpen(true);
  };

  const openEditQuest = (quest: Quest) => {
    setEditingQuest(quest);
    setDefaultQuestDate(undefined);
    setQuestModalOpen(true);
  };

  const handleSelectNav = (id: NavSection) => {
    if (id !== activeSection) {
      playSystemSound('select', player.soundEnabled);
    }
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  // Linear-grade global keyboard navigation (Cmd+K, C, [, ?, G+S/M/P/F/R/V/A/B/T)
  useEffect(() => {
    if (!player.awakened) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && key === 'k') {
        e.preventDefault();
        setShortcutsOpen(false);
        setQuickCaptureOpen((prev) => !prev);
        return;
      }

      if (key === 'escape') {
        if (shortcutsOpen) setShortcutsOpen(false);
        return;
      }

      if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;

      const now = Date.now();
      if (now - gChordRef.current < 900) {
        gChordRef.current = 0;
        const navMap: Record<string, NavSection> = {
          s: 'status',
          m: 'missions',
          p: 'planner',
          f: 'focus',
          r: 'roadmap',
          v: 'vault',
          h: 'shadows',
          k: 'skills',
          a: 'review',
          b: 'shop',
          t: 'titles',
          ',': 'settings',
        };
        if (navMap[key]) {
          e.preventDefault();
          setActiveSection(navMap[key]);
          return;
        }
      }

      if (key === 'g') {
        gChordRef.current = now;
        return;
      }

      if (key === 'c') {
        e.preventDefault();
        setEditingQuest(null);
        setDefaultQuestDate(undefined);
        setQuestModalOpen(true);
        return;
      }

      if (key === '[') {
        e.preventDefault();
        setSidebarCollapsed((prev) => !prev);
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [player.awakened, shortcutsOpen]);

  if (!player.awakened) {
    return <AwakeningScreen />;
  }

  const todayKey = getLocalDateKey();
  const todayCompleted = activityByDate[todayKey]?.questsCompleted ?? 0;
  const pendingQuestsCount = quests.filter((q) => q.status === 'pending').length;
  const rankTier = getRankTier(player.rank);
  const isMaxLevel = player.level >= MAX_LEVEL;
  const reqXp = getXpRequiredForLevel(player.level);
  const xpPct = isMaxLevel ? 100 : Math.min(100, Math.round((player.currentXp / reqXp) * 100));

  const unopenedBoxesCount =
    (state.inventory.random_box ?? 0) + (state.inventory.blessed_box ?? 0);

  const getBadgeCount = (id: NavSection): number | null => {
    if (id === 'missions' && pendingQuestsCount > 0) return pendingQuestsCount;
    if (id === 'vault' && knowledgeNotes.length > 0) return knowledgeNotes.length;
    if (id === 'shadows' && state.shadows.length > 0) return state.shadows.length;
    if (id === 'shop' && unopenedBoxesCount > 0) return unopenedBoxesCount;
    return null;
  };

  const renderSidebar = (collapsed: boolean) => (
    <div className="flex flex-col h-full select-none">
      {/* Workspace Brand Row */}
      <div className="h-14 px-3.5 flex items-center justify-between border-b border-[#9BE7FF]/20 shrink-0">
        <button
          type="button"
          onClick={() => handleSelectNav('status')}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer"
        >
          <span className="w-7 h-7 rounded-xs bg-[#00A3FF]/20 border border-[#5CE1FF]/55 shadow-[0_0_14px_-3px_rgba(56,212,255,0.65)] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-[#5CE1FF]" />
          </span>
          {!collapsed && (
            <span className="text-sm font-extrabold text-[#F4FBFF] sys-text-glow-soft tracking-tight whitespace-nowrap truncate">
              {copy.brand}
            </span>
          )}
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            title={lang === 'ar' ? 'طي القائمة الجانبية [' : 'Collapse sidebar ['}
            aria-label={lang === 'ar' ? 'طي القائمة الجانبية' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-xs text-[#6FA0CC] hover:text-[#E8FAFF] hover:bg-[#00A3FF]/15 transition-colors cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label={copy.common.close}
          className="lg:hidden p-1.5 rounded-xs text-[#8CC2E8] hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Command Palette Trigger */}
      <div className="px-3 pt-3 pb-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setQuickCaptureOpen(true);
            setMobileMenuOpen(false);
          }}
          title={copy.quickCapture.triggerLabel}
          className={`w-full flex items-center ${
            collapsed ? 'justify-center px-0' : 'justify-between px-2.5'
          } h-9 rounded-xs bg-[#041634]/85 hover:bg-[#07224E] border border-[#1E569E] text-xs text-[#8CC2E8] hover:text-[#E8FAFF] transition-colors cursor-pointer`}
        >
          <span className="inline-flex items-center gap-2 min-w-0 truncate">
            <Search className="w-3.5 h-3.5 text-[#38D4FF] shrink-0" />
            {!collapsed && (
              <span className="truncate font-medium">
                {lang === 'ar' ? 'أوامر والتقاط سريع...' : 'Search, command, capture...'}
              </span>
            )}
          </span>
          {!collapsed && (
            <span className="inline-flex items-center gap-1 shrink-0">
              {inboxItems.length > 0 && (
                <span className="font-mono text-[10px] font-bold text-[#5CE1FF] tabular-nums">
                  {inboxItems.length}
                </span>
              )}
              <kbd className="sys-kbd">⌘K</kbd>
            </span>
          )}
        </button>
      </div>

      {/* Compact Player Summary Strip */}
      {!collapsed ? (
        <div className="mx-3 my-1.5 p-3 rounded-xs bg-[#041430]/75 border border-[#9BE7FF]/22 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#F4FBFF] truncate">{player.name}</p>
              <p className="text-[11px] font-mono text-[#8CC2E8] tabular-nums mt-0.5">
                {copy.common.lvShort} {player.level} ·{' '}
                {isMaxLevel ? 'MAX' : `${player.currentXp}/${reqXp} XP`}
              </p>
            </div>
            <span
              className="min-w-[34px] px-2 h-7 rounded-xs flex items-center justify-center text-xs font-extrabold font-display border shrink-0"
              style={{
                color: rankTier.color,
                borderColor: `${rankTier.color}66`,
                backgroundColor: `${rankTier.color}1A`,
                boxShadow: `0 0 14px -4px ${rankTier.glow}`,
              }}
            >
              {player.rank}
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full sys-tube-blue p-[1px] overflow-hidden">
            <div
              className="h-full rounded-full sys-tube-blue-fill transition-all duration-500"
              style={{ width: `${Math.max(xpPct, player.currentXp > 0 ? 5 : 0)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#8CC2E8]">
            <span className="inline-flex items-center gap-1 text-[#FBBF24]">
              <Coins className="w-3 h-3 shrink-0" />
              <span>
                {player.gold} {copy.shop.goldUnit}
              </span>
            </span>
            <span className="text-[#9CCAF0]">
              {todayCompleted}/{player.dailyQuota}
            </span>
          </div>
        </div>
      ) : (
        <div className="px-3 py-2 flex flex-col items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            title={lang === 'ar' ? 'توسيع القائمة [' : 'Expand sidebar ['}
            className="p-1.5 rounded-xs text-[#6FA0CC] hover:text-white hover:bg-[#00A3FF]/15 cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
          <span
            className="w-8 h-7 rounded-xs flex items-center justify-center text-[11px] font-extrabold font-display border"
            style={{
              color: rankTier.color,
              borderColor: `${rankTier.color}66`,
              backgroundColor: `${rankTier.color}1A`,
            }}
          >
            {player.rank}
          </span>
        </div>
      )}

      {/* Grouped Navigation */}
      <nav className="flex-1 px-2.5 py-2 space-y-4 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.groupEn} className="space-y-0.5">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-semibold text-[#6393C0]">
                {lang === 'ar' ? group.groupAr : group.groupEn}
              </div>
            )}
            {group.items.map(({ id, icon: Icon }) => {
              const active = activeSection === id;
              const count = getBadgeCount(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectNav(id)}
                  title={collapsed ? copy.nav[id] : undefined}
                  className={`w-full flex items-center ${
                    collapsed ? 'justify-center px-0' : 'justify-between px-2.5'
                  } h-9 rounded-xs text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#00A3FF]/20 text-[#F4FBFF] border border-[#38D4FF]/45 shadow-[0_0_16px_-6px_rgba(56,212,255,0.65)]'
                      : 'text-[#8CC2E8] hover:text-[#F4FBFF] hover:bg-[#051B3B]/70 border border-transparent'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#5CE1FF]' : 'text-[#5C8AB8]'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{copy.nav[id]}</span>}
                  </span>
                  {!collapsed && count !== null && (
                    <span className="font-mono text-[11px] text-[#7EA8D6] tabular-nums">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Workspace Controls: Realm + PWA + Language + Shortcuts */}
      <div className="p-3 border-t border-[#9BE7FF]/20 space-y-2 shrink-0">
        {!collapsed ? (
          <>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xs bg-[#030D20]/85 border border-[#1B4B8A]/80">
              {REALM_OPTIONS.map(({ id, icon: RealmIcon, accent }) => {
                const active = player.realm === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRealm(id)}
                    title={copy.realms[id]}
                    className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-xs text-[11px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#082957] text-[#F4FBFF] border border-[#38D4FF]/45'
                        : 'text-[#6FA0CC] hover:text-[#D6F2FF] border border-transparent'
                    }`}
                  >
                    <RealmIcon
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: active ? accent : undefined }}
                    />
                    <span className="truncate">{copy.realms[id]}</span>
                  </button>
                );
              })}
            </div>

            <PWAInstallButton lang={lang} compact />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLanguage(lang === 'ar' ? 'en' : 'ar')}
                className="flex-1 flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-xs bg-[#041530]/80 hover:bg-[#07224E] border border-[#1B4B8A] text-xs font-semibold text-[#C6E8FF] hover:text-white transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#38D4FF]" />
                <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                title={lang === 'ar' ? 'اختصارات لوحة المفاتيح (?)' : 'Keyboard shortcuts (?)'}
                aria-label={lang === 'ar' ? 'اختصارات لوحة المفاتيح' : 'Keyboard shortcuts'}
                className="h-8 px-2.5 rounded-xs bg-[#041530]/80 hover:bg-[#07224E] border border-[#1B4B8A] text-[#8CC2E8] hover:text-white transition-colors cursor-pointer inline-flex items-center justify-center"
              >
                <Keyboard className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLanguage(lang === 'ar' ? 'en' : 'ar')}
              title={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
              className="w-8 h-8 rounded-xs bg-[#041530]/80 hover:bg-[#07224E] border border-[#1B4B8A] flex items-center justify-center text-[#8CC2E8] hover:text-white cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              title="?"
              className="w-8 h-8 rounded-xs bg-[#041530]/80 hover:bg-[#07224E] border border-[#1B4B8A] flex items-center justify-center text-[#8CC2E8] hover:text-white cursor-pointer"
            >
              <Keyboard className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex text-[#E8FAFF] relative isolate">
      {/* Atmospheric Realm Backdrop */}
      <WorldBackdrop realm={player.realm} />

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sys-hud-chrome border-e border-[#9BE7FF]/22 sticky top-0 h-screen z-20 transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'w-[64px]' : 'w-[252px]'
        }`}
      >
        {renderSidebar(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[268px] sys-hud-chrome border-e border-[#9BE7FF]/30 h-full shadow-2xl">
            {renderSidebar(false)}
          </div>
          <button
            type="button"
            aria-label={copy.common.close}
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-[#01050E]/75 backdrop-blur-xs"
          />
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Top Bar with Contextual Breadcrumb */}
        <header className="h-14 sticky top-0 z-30 sys-hud-chrome border-b border-[#9BE7FF]/22 px-4 md:px-7 flex items-center justify-between gap-4">
          {/* Zone 1: Mobile Menu + Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menu"
              className="lg:hidden p-1.5 rounded-xs text-[#8CC2E8] hover:text-white hover:bg-[#00A3FF]/15 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              <button
                type="button"
                onClick={() => handleSelectNav('status')}
                className="text-[#7EA8D6] hover:text-[#E8FAFF] font-semibold transition-colors whitespace-nowrap hidden sm:inline cursor-pointer"
              >
                {copy.brand}
              </button>
              <ChevronRight
                className={`w-3.5 h-3.5 text-[#4B82B8] shrink-0 hidden sm:inline ${
                  lang === 'ar' ? 'rotate-180' : ''
                }`}
              />
              <h1 className="font-extrabold text-[#F4FBFF] sys-text-glow-soft truncate whitespace-nowrap">
                {copy.nav[activeSection]}
              </h1>
            </nav>
          </div>

          {/* Zone 2: Inline Readout */}
          <div className="hidden md:flex items-center gap-2.5 text-xs text-[#8CC2E8] font-mono tabular-nums whitespace-nowrap">
            <span>
              {copy.common.todayQuota}{' '}
              <strong className="text-[#F4FBFF] font-bold">
                {todayCompleted}/{player.dailyQuota}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#38D4FF]/40">
              ·
            </span>
            <span className="text-[#FBBF24] font-bold">
              {player.gold} {copy.shop.goldUnit}
            </span>
            <span aria-hidden="true" className="text-[#38D4FF]/40">
              ·
            </span>
            <span style={{ color: rankTier.color }} className="font-extrabold">
              {player.rank} · {copy.common.lvShort} {player.level}
            </span>
          </div>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openCreateQuest()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xs sys-btn-primary text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{copy.common.newQuest}</span>
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-7">
          {activeSection === 'status' && (
            <StatusView
              onNavigate={setActiveSection}
              onOpenCreateQuest={() => openCreateQuest()}
              onStartTrial={(quest) => setTrialQuest(quest)}
              onOpenRitual={(mode) => setRitualModalMode(mode)}
              onOpenQuickCapture={() => setQuickCaptureOpen(true)}
              onOpenJobChange={() => setJobChangeOpen(true)}
              onOpenEmergencyQuest={() => setEmergencyOpen(true)}
            />
          )}
          {activeSection === 'missions' && (
            <MissionsView
              onOpenCreateQuest={() => openCreateQuest()}
              onEditQuest={openEditQuest}
              onStartTrial={(quest) => setTrialQuest(quest)}
            />
          )}
          {activeSection === 'roadmap' && <RoadmapArchitectView />}
          {activeSection === 'planner' && (
            <PlannerView
              onOpenCreateForDate={(dateKey) => openCreateQuest(dateKey)}
              onStartTrial={(quest) => setTrialQuest(quest)}
            />
          )}
          {activeSection === 'focus' && <FocusTimerView />}
          {activeSection === 'shadows' && <ShadowArmyView />}
          {activeSection === 'skills' && <SkillsView />}
          {activeSection === 'shop' && <RewardShopView />}
          {activeSection === 'vault' && <KnowledgeVaultView />}
          {activeSection === 'review' && <ReviewView />}
          {activeSection === 'titles' && <TitlesView />}
          {activeSection === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Modals & Overlays */}
      <QuestFormModal
        open={questModalOpen}
        editingQuest={editingQuest}
        defaultDate={defaultQuestDate}
        onClose={() => {
          setQuestModalOpen(false);
          setEditingQuest(null);
          setDefaultQuestDate(undefined);
        }}
      />

      <VerificationTrialModal quest={trialQuest} onClose={() => setTrialQuest(null)} />

      <QuickCaptureModal
        open={quickCaptureOpen}
        onClose={() => setQuickCaptureOpen(false)}
        onNavigate={(section) => {
          handleSelectNav(section);
          setQuickCaptureOpen(false);
        }}
        onOpenCreateQuest={() => {
          setQuickCaptureOpen(false);
          openCreateQuest();
        }}
        onOpenRitual={(mode) => {
          setQuickCaptureOpen(false);
          setRitualModalMode(mode);
        }}
        onStartTrial={(quest) => {
          setQuickCaptureOpen(false);
          setTrialQuest(quest);
        }}
      />

      <DailyRitualsModal mode={ritualModalMode} onClose={() => setRitualModalMode(null)} />

      <JobChangeModal open={jobChangeOpen} onClose={() => setJobChangeOpen(false)} />

      <EmergencyQuestModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />

      {/* Keyboard Shortcuts Cheat Sheet Modal */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#01050E]/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="w-full max-w-md sys-panel rounded-md p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#9BE7FF]/20">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#F4FBFF] sys-text-glow-soft">
                <Keyboard className="w-4 h-4 text-[#5CE1FF]" />
                <span>
                  {lang === 'ar' ? 'اختصارات لوحة المفاتيح' : 'Keyboard Shortcuts'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label={copy.common.close}
                className="p-1.5 rounded-xs text-[#8CC2E8] hover:text-white hover:bg-[#00A3FF]/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                {
                  label: lang === 'ar' ? 'لوحة الأوامر والالتقاط السريع' : 'Command Palette & Capture',
                  keys: ['⌘ / Ctrl', 'K'],
                },
                { label: lang === 'ar' ? 'إنشاء مهمة جديدة' : 'Create new mission', keys: ['C'] },
                { label: lang === 'ar' ? 'طي / توسيع القائمة الجانبية' : 'Toggle sidebar', keys: ['['] },
                { label: lang === 'ar' ? 'الانتقال إلى الحالة' : 'Go to Status', keys: ['G', 'S'] },
                { label: lang === 'ar' ? 'الانتقال إلى المهام' : 'Go to Missions', keys: ['G', 'M'] },
                { label: lang === 'ar' ? 'الانتقال إلى المخطط' : 'Go to Planner', keys: ['G', 'P'] },
                { label: lang === 'ar' ? 'الانتقال إلى مؤقت التركيز' : 'Go to Focus', keys: ['G', 'F'] },
                { label: lang === 'ar' ? 'الانتقال إلى خزينة المعرفة' : 'Go to Knowledge Vault', keys: ['G', 'V'] },
                { label: lang === 'ar' ? 'الانتقال إلى جيش الظلال' : 'Go to Shadow Army', keys: ['G', 'H'] },
                { label: lang === 'ar' ? 'الانتقال إلى المهارات والأحجار' : 'Go to Skills & Runes', keys: ['G', 'K'] },
                { label: lang === 'ar' ? 'الانتقال إلى سجل النشاط' : 'Go to Activity Review', keys: ['G', 'A'] },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-[#9BE7FF]/12 last:border-0"
                >
                  <span className="text-[#C6E8FF]">{item.label}</span>
                  <div className="flex items-center gap-1 shrink-0" dir="ltr">
                    {item.keys.map((k) => (
                      <kbd key={k} className="sys-kbd">
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ReminderEngine onStartTrial={(quest) => setTrialQuest(quest)} />

      <OfflineIndicator lang={lang} />

      <CelebrationOverlay />
    </div>
  );
}

export default function App() {
  return (
    <SystemProvider>
      <SystemShell />
    </SystemProvider>
  );
}
