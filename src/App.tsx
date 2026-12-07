import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BookMarked,
  CalendarDays,
  Coins,
  Compass,
  Flame,
  Globe,
  LayoutDashboard,
  ListChecks,
  Menu,
  MoonStar,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import { SystemProvider, useSystem } from './context/SystemContext';
import { getCopy } from './lib/i18n';
import { getLocalDateKey, getRankTier, getXpRequiredForLevel, MAX_LEVEL } from './lib/progression';
import { playSystemSound } from './lib/sound';
import { DAILY_SYSTEM_CHALLENGE_LIMIT } from './lib/systemChallenges';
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

const NAV_ITEMS: Array<{
  id: NavSection;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'status', icon: LayoutDashboard },
  { id: 'missions', icon: ListChecks },
  { id: 'roadmap', icon: Compass },
  { id: 'planner', icon: CalendarDays },
  { id: 'focus', icon: Timer },
  { id: 'shop', icon: Coins },
  { id: 'vault', icon: BookMarked },
  { id: 'review', icon: Activity },
  { id: 'titles', icon: Award },
  { id: 'settings', icon: Settings },
];

const REALM_OPTIONS: Array<{
  id: RealmTheme;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  accent: string;
}> = [
  { id: 'abyssal', icon: Sparkles, accent: '#5CE1FF' },
  { id: 'ember', icon: Flame, accent: '#FB923C' },
  { id: 'void', icon: MoonStar, accent: '#60A5FA' },
];

function SystemShell() {
  const { state, setLanguage, setRealm, todayChallengeLog } = useSystem();
  const { player, activityByDate, inboxItems } = state;
  const lang = player.language;
  const copy = getCopy(lang);

  const [activeSection, setActiveSection] = useState<NavSection>('status');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Quest Form Modal state
  const [questModalOpen, setQuestModalOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [defaultQuestDate, setDefaultQuestDate] = useState<string | undefined>(undefined);

  // Verification Trial Modal state
  const [trialQuest, setTrialQuest] = useState<Quest | null>(null);

  // Feature #4: Quick Capture Modal (Ctrl+K / Cmd+K)
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);

  // Feature #6: Daily Rituals Modal (Morning Briefing / Evening Shutdown)
  const [ritualModalMode, setRitualModalMode] = useState<'morning' | 'evening' | null>(null);

  useEffect(() => {
    if (!player.awakened) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickCaptureOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [player.awakened]);

  if (!player.awakened) {
    return <AwakeningScreen />;
  }

  const todayKey = getLocalDateKey();
  const todayCompleted = activityByDate[todayKey]?.questsCompleted ?? 0;
  const rankTier = getRankTier(player.rank);
  const isMaxLevel = player.level >= MAX_LEVEL;
  const reqXp = getXpRequiredForLevel(player.level);
  const xpPct = isMaxLevel ? 100 : Math.min(100, Math.round((player.currentXp / reqXp) * 100));
  const issuedChallengesCount = todayChallengeLog.issuedTemplateIds.length;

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

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#9BE7FF]/20 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <ShieldCheck className="w-5 h-5 text-[#5CE1FF] shrink-0" />
          <span className="text-base font-extrabold text-[#F4FBFF] sys-text-glow tracking-wide whitespace-nowrap">
            {copy.brand}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label={copy.common.close}
          className="lg:hidden p-1.5 rounded-xs text-[#8AB3D8] hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Compact Holographic Player Summary */}
      <div className="p-4 border-b border-[#9BE7FF]/20 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#F4FBFF] truncate">{player.name}</p>
            <p className="text-xs font-mono text-[#8AB3D8] tabular-nums">
              {copy.common.lvShort} {player.level}/{MAX_LEVEL} ·{' '}
              {isMaxLevel ? 'MAX' : `${player.currentXp}/${reqXp} XP`}
            </p>
            <p className="text-xs font-mono text-[#FBBF24] tabular-nums mt-0.5 flex items-center gap-1">
              <Coins className="w-3 h-3 shrink-0" />
              <span>
                {player.gold} {copy.shop.goldUnit}
              </span>
            </p>
          </div>
          <span
            className="min-w-[40px] px-2 h-9 rounded-xs flex items-center justify-center text-xs font-extrabold font-display border shrink-0 tracking-wider"
            style={{
              color: rankTier.color,
              borderColor: `${rankTier.color}88`,
              backgroundColor: `${rankTier.color}18`,
              boxShadow: `0 0 16px -4px ${rankTier.glow}`,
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

        {/* Quick Capture Ctrl+K Trigger */}
        <button
          type="button"
          onClick={() => {
            setQuickCaptureOpen(true);
            setMobileMenuOpen(false);
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xs bg-[#04142B]/80 hover:bg-[#08244B] border border-[#5CE1FF]/35 text-xs font-bold text-[#DCF6FF] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 min-w-0 truncate">
            <Zap className="w-3.5 h-3.5 text-[#5CE1FF] shrink-0" />
            <span className="truncate">{copy.quickCapture.triggerLabel}</span>
          </span>
          <span className="font-mono text-[10px] text-[#8AB3D8] tabular-nums shrink-0">
            {inboxItems.length > 0 ? `${inboxItems.length} · ` : ''}
            {copy.quickCapture.shortcutHint}
          </span>
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ id, icon: Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectNav(id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xs text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#00A8FF]/16 text-[#F4FBFF] border border-[#9BE7FF]/55 shadow-[0_0_20px_-6px_rgba(56,212,255,0.65)]'
                  : 'text-[#9BC6E8] hover:text-[#F4FBFF] hover:bg-[#0A2042]/45 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#5CE1FF]' : 'text-[#6A9AC7]'}`} />
              <span className="truncate">{copy.nav[id]}</span>
            </button>
          );
        })}
      </nav>

      {/* World Atmosphere Switcher + PWA Install + Language Toggle */}
      <div className="p-4 border-t border-[#9BE7FF]/20 space-y-2.5">
        <div className="space-y-1.5">
          <span className="block text-[11px] font-semibold text-[#8AB3D8]">
            {copy.realms.label}
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {REALM_OPTIONS.map(({ id, icon: RealmIcon, accent }) => {
              const active = player.realm === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRealm(id)}
                  title={copy.realms[id]}
                  className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xs border text-[10px] font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0A2246]/75 border-[#B4EEFF]/70 text-white shadow-[0_0_16px_-4px_rgba(56,212,255,0.55)]'
                      : 'bg-[#030C1B]/55 border-[#9BE7FF]/18 text-[#8AB3D8] hover:text-white hover:border-[#9BE7FF]/45'
                  }`}
                >
                  <RealmIcon className="w-3.5 h-3.5" style={{ color: active ? accent : undefined }} />
                  <span className="truncate max-w-full">{copy.realms[id]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <PWAInstallButton lang={lang} compact />

        <button
          type="button"
          onClick={() => setLanguage(lang === 'ar' ? 'en' : 'ar')}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xs bg-[#030D20]/65 hover:bg-[#071D3F]/80 border border-[#9BE7FF]/28 text-xs font-semibold text-[#D6F2FF] hover:text-white transition-colors cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-[#5CE1FF]" />
          <span>{lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex text-[#EDF8FF] relative isolate">
      {/* Live Photorealistic Otherworldly Dungeon Atmosphere & Mana Particles */}
      <WorldBackdrop realm={player.realm} />

      {/* Desktop Translucent Holographic Sidebar */}
      <aside className="hidden lg:block w-[268px] shrink-0 sys-hud-chrome border-e border-[#9BE7FF]/22 sticky top-0 h-screen z-20">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[276px] sys-hud-chrome border-e border-[#9BE7FF]/35 h-full shadow-2xl">
            {SidebarContent}
          </div>
          <button
            type="button"
            aria-label={copy.common.close}
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-black/75 backdrop-blur-xs"
          />
        </div>
      )}

      {/* Main Content Area floating over the dungeon world */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Clean 3-Zone Translucent Hologram Top Bar */}
        <header className="h-16 sticky top-0 z-30 sys-hud-chrome border-b border-[#9BE7FF]/22 px-4 md:px-8 flex items-center justify-between gap-4">
          {/* Zone 1: Menu toggle (mobile) + Active View Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menu"
              className="lg:hidden p-2 rounded-xs text-[#9BC6E8] hover:text-white hover:bg-[#071D3F]/70 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base md:text-lg font-extrabold text-[#F4FBFF] sys-text-glow truncate whitespace-nowrap">
              {copy.nav[activeSection]}
            </h1>
          </div>

          {/* Zone 2: Quiet inline Daily Quota + System Alerts + Gold readout (desktop) */}
          <div className="hidden md:flex items-center gap-2 text-xs text-[#8AB3D8] font-mono tabular-nums whitespace-nowrap">
            <span>{copy.common.todayQuota}:</span>
            <span className="font-bold text-[#F4FBFF]">
              {todayCompleted}/{player.dailyQuota}
            </span>
            <span aria-hidden="true">·</span>
            <span>{copy.systemChallenges.slotCounter}:</span>
            <span className="font-bold text-[#5CE1FF]">
              {issuedChallengesCount}/{DAILY_SYSTEM_CHALLENGE_LIMIT}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[#FBBF24]">
              {player.gold} {copy.shop.goldUnit}
            </span>
            <span aria-hidden="true">·</span>
            <span style={{ color: rankTier.color }} className="font-extrabold">
              {player.rank} · {copy.common.lvShort} {player.level}/{MAX_LEVEL}
            </span>
          </div>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openCreateQuest()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xs sys-btn-primary text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.common.newQuest}</span>
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-8">
          {activeSection === 'status' && (
            <StatusView
              onNavigate={setActiveSection}
              onOpenCreateQuest={() => openCreateQuest()}
              onStartTrial={(quest) => setTrialQuest(quest)}
              onOpenRitual={(mode) => setRitualModalMode(mode)}
              onOpenQuickCapture={() => setQuickCaptureOpen(true)}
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

      <QuickCaptureModal open={quickCaptureOpen} onClose={() => setQuickCaptureOpen(false)} />

      <DailyRitualsModal mode={ritualModalMode} onClose={() => setRitualModalMode(null)} />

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
