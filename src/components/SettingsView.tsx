import React, { useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  ClipboardPaste,
  Clock,
  Copy,
  Download,
  Globe,
  HardDrive,
  RotateCcw,
  Share2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import type { RealmTheme } from '../types/system';
import { PWAInstallButton } from './PWAInstallButton';
import { TEST_ALARM_EVENT } from './ReminderEngine';
import { REALM_BACKDROPS } from './WorldBackdrop';

const LEAD_TIME_OPTIONS = [5, 10, 15, 30];

export function SettingsView() {
  const {
    state,
    setLanguage,
    setRealm,
    toggleSound,
    toggleSystemChallenges,
    updatePlayerSettings,
    exportStateJson,
    importStateJson,
    resetAllData,
  } = useSystem();
  const { player } = state;
  const lang = player.language;
  const copy = getCopy(lang);

  const [nameInput, setNameInput] = useState(player.name);
  const [quotaInput, setQuotaInput] = useState(player.dailyQuota);
  const [workHoursInput, setWorkHoursInput] = useState(player.dailyWorkHours);
  const [savedNotice, setSavedNotice] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );
  const [importStatus, setImportStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [confirmingReset, setConfirmingReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlayerSettings({
      name: nameInput,
      dailyQuota: quotaInput,
      dailyWorkHours: workHoursInput,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleToggleBrowserNotifications = async () => {
    if (player.notificationsEnabled) {
      updatePlayerSettings({ notificationsEnabled: false });
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      updatePlayerSettings({ notificationsEnabled: true });
      return;
    }

    if (Notification.permission === 'granted') {
      setNotifPermission('granted');
      updatePlayerSettings({ notificationsEnabled: true });
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
      updatePlayerSettings({ notificationsEnabled: result === 'granted' });
    } catch {
      updatePlayerSettings({ notificationsEnabled: true });
    }
  };

  const handleTestAlarm = () => {
    window.dispatchEvent(new Event(TEST_ALARM_EVENT));
  };

  const canShareFiles = (() => {
    if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function' || typeof File === 'undefined') {
      return false;
    }
    try {
      const probe = new File(['{}'], 'probe.json', { type: 'application/json' });
      return navigator.canShare({ files: [probe] });
    } catch {
      return false;
    }
  })();

  const handleExport = () => {
    const json = exportStateJson();
    const filename = `the-system-backup-${new Date().toISOString().slice(0, 10)}.json`;

    try {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.rel = 'noopener noreferrer';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      window.setTimeout(() => {
        if (link.parentNode) {
          link.parentNode.removeChild(link);
        }
      }, 200);
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);

      setImportStatus({ ok: true, msg: copy.settings.exportStarted });
    } catch {
      try {
        const dataLink = document.createElement('a');
        dataLink.href = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
        dataLink.download = filename;
        dataLink.style.display = 'none';
        document.body.appendChild(dataLink);
        dataLink.click();
        document.body.removeChild(dataLink);
        setImportStatus({ ok: true, msg: copy.settings.exportStarted });
      } catch {
        void handleCopyBackup(true);
      }
    }
  };

  const handleShareBackup = async () => {
    const json = exportStateJson();
    const filename = `the-system-backup-${new Date().toISOString().slice(0, 10)}.json`;
    try {
      const file = new File([json], filename, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: filename,
        });
        setImportStatus({ ok: true, msg: copy.settings.exportStarted });
        return;
      }
      handleExport();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      handleExport();
    }
  };

  const handleCopyBackup = async (asFallback = false) => {
    const json = exportStateJson();
    const successMsg = asFallback ? copy.settings.exportFallbackCopied : copy.settings.copiedNote;
    try {
      await navigator.clipboard.writeText(json);
      setCopiedNotice(true);
      setImportStatus({ ok: true, msg: successMsg });
      window.setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = json;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedNotice(true);
      setImportStatus({ ok: true, msg: successMsg });
      window.setTimeout(() => setCopiedNotice(false), 2500);
    }
  };

  const handleApplyPaste = () => {
    const success = importStateJson(pasteText.trim());
    setImportStatus({
      ok: success,
      msg: success ? copy.settings.importSuccess : copy.settings.importError,
    });
    if (success) {
      setPasteText('');
      setShowPasteBox(false);
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const success = importStateJson(content);
      setImportStatus({
        ok: success,
        msg: success ? copy.settings.importSuccess : copy.settings.importError,
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="space-y-1">
        <h2 className="text-2xl font-extrabold text-[#E8FAFF] sys-text-glow">
          {copy.settings.title}
        </h2>
        <p className="text-sm text-[#8CC2E8]">{copy.settings.subtitle}</p>
      </div>

      {/* Player Profile */}
      <section className="sys-panel rounded-lg p-6 space-y-5">
        <h3 className="text-base font-bold text-[#E8FAFF]">{copy.settings.profileCard}</h3>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="settings-name" className="block text-xs font-semibold text-[#C6E8FF]">
                {copy.settings.playerName}
              </label>
              <input
                id="settings-name"
                type="text"
                maxLength={40}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md sys-input text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-quota" className="block text-xs font-semibold text-[#C6E8FF]">
                {copy.settings.dailyQuota}
              </label>
              <input
                id="settings-quota"
                type="number"
                min={1}
                max={20}
                value={quotaInput}
                onChange={(e) => setQuotaInput(Number(e.target.value) || 3)}
                className="w-full px-3.5 py-2.5 rounded-md sys-input text-sm font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-work-hours" className="block text-xs font-semibold text-[#C6E8FF]">
                {copy.notificationsSettings.workHoursLabel}
              </label>
              <input
                id="settings-work-hours"
                type="number"
                min={1}
                max={18}
                value={workHoursInput}
                onChange={(e) => setWorkHoursInput(Number(e.target.value) || 6)}
                className="w-full px-3.5 py-2.5 rounded-md sys-input text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-md sys-btn-primary text-xs font-extrabold cursor-pointer"
            >
              {copy.common.save}
            </button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4ADE80]">
                <Check className="w-3.5 h-3.5" />
                {copy.settings.savedNote}
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Solo Leveling System Theme Selector */}
      <section className="sys-panel p-6 space-y-4">
        <h3 className="text-base font-bold text-[#F4FBFF] sys-text-glow-soft">{copy.realms.label}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {(['abyssal', 'void', 'ember'] as RealmTheme[]).map((realmId) => {
            const active = player.realm === realmId;
            const themeConfig = REALM_BACKDROPS[realmId];
            const seasonHint =
              realmId === 'abyssal'
                ? lang === 'ar'
                  ? 'الموسم 1 · الهولوغرام الأزرق'
                  : 'Season 1 · Hologram Blue'
                : realmId === 'void'
                  ? lang === 'ar'
                    ? 'الموسم 2 · هالة ملك الظلال'
                    : 'Season 2 · Shadow Monarch'
                  : lang === 'ar'
                    ? 'إنذار · مهام الطوارئ والعقوبة'
                    : 'Alert · Emergency & Penalty';
            return (
              <button
                key={realmId}
                type="button"
                onClick={() => setRealm(realmId)}
                style={{
                  borderColor: active ? themeConfig.glowHex : `${themeConfig.glowHex}44`,
                  boxShadow: active ? `0 0 24px -4px ${themeConfig.glowHex}99` : undefined,
                }}
                className="group relative overflow-hidden rounded-[2px] border text-start transition-all cursor-pointer"
              >
                <div className="aspect-video w-full overflow-hidden bg-[#01050D]">
                  <img
                    src={themeConfig.src}
                    alt={copy.realms[realmId]}
                    referrerPolicy="no-referrer"
                    style={{ filter: themeConfig.filter }}
                    className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#01040B]/95 via-[#01040B]/30 to-transparent" />
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${themeConfig.glowHex}, transparent)`,
                  }}
                />
                <div className="absolute bottom-2.5 inset-x-3 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#F4FBFF] sys-text-glow-soft truncate">
                      {copy.realms[realmId]}
                    </div>
                    <div
                      className="text-[10px] font-mono truncate mt-0.5"
                      style={{ color: themeConfig.glowHex }}
                    >
                      {seasonHint}
                    </div>
                  </div>
                  {active && (
                    <Check
                      className="w-4 h-4 shrink-0"
                      style={{ color: themeConfig.glowHex }}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Preferences: Language, Sound & Random Daily System Challenges */}
      <section className="sys-panel rounded-xs p-6 divide-y divide-[#9BE7FF]/20">
        <div className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Globe className="w-4 h-4 text-[#38D4FF] shrink-0" />
            <span className="text-sm font-semibold text-[#E8FAFF]">
              {copy.settings.languageLabel}
            </span>
          </div>
          <div className="inline-flex p-1 rounded-md bg-[#030B1B] border border-[#143668] self-start">
            <button
              type="button"
              onClick={() => setLanguage('ar')}
              className={`px-3.5 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                lang === 'ar' ? 'sys-btn-primary' : 'text-[#7EA8D6] hover:text-white'
              }`}
            >
              العربية
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3.5 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                lang === 'en' ? 'sys-btn-primary' : 'text-[#7EA8D6] hover:text-white'
              }`}
            >
              English
            </button>
          </div>
        </div>

        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {player.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#38D4FF] shrink-0" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#567AA5] shrink-0" />
            )}
            <span className="text-sm font-semibold text-[#E8FAFF]">{copy.settings.soundLabel}</span>
          </div>
          <button
            type="button"
            onClick={toggleSound}
            className={`px-4 py-2 rounded-md text-xs font-bold border transition-colors self-start cursor-pointer ${
              player.soundEnabled
                ? 'bg-[#00A3FF]/20 border-[#38D4FF] text-[#E8FAFF]'
                : 'bg-[#030B1B] border-[#18437C] text-[#7EA8D6]'
            }`}
          >
            {player.soundEnabled ? copy.settings.soundOn : copy.settings.soundOff}
          </button>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BellRing
              className={`w-4 h-4 shrink-0 ${
                player.systemChallengesEnabled ? 'text-[#38D4FF]' : 'text-[#567AA5]'
              }`}
            />
            <span className="text-sm font-semibold text-[#E8FAFF]">
              {copy.settings.challengesLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={toggleSystemChallenges}
            className={`px-4 py-2 rounded-md text-xs font-bold border transition-colors self-start cursor-pointer whitespace-nowrap ${
              player.systemChallengesEnabled
                ? 'bg-[#00A3FF]/20 border-[#38D4FF] text-[#E8FAFF]'
                : 'bg-[#030B1B] border-[#18437C] text-[#7EA8D6]'
            }`}
          >
            {player.systemChallengesEnabled
              ? copy.settings.challengesOn
              : copy.settings.challengesOff}
          </button>
        </div>
      </section>

      {/* Reminders, Notifications & Static PWA Install */}
      <section className="sys-panel rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#E8FAFF]">
            {copy.notificationsSettings.cardTitle}
          </h3>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#8CC2E8]">
            <HardDrive className="w-3.5 h-3.5 text-[#38D4FF]" />
            <span>{copy.notificationsSettings.storageBadge}</span>
          </span>
        </div>

        <div className="divide-y divide-[#9BE7FF]/20">
          <div className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <Bell
                  className={`w-4 h-4 shrink-0 ${
                    player.notificationsEnabled ? 'text-[#38D4FF]' : 'text-[#567AA5]'
                  }`}
                />
                <span className="text-sm font-semibold text-[#E8FAFF]">
                  {copy.notificationsSettings.browserNotifLabel}
                </span>
              </div>
              {notifPermission === 'denied' && (
                <p className="text-xs text-[#FB7185] ps-6">
                  {copy.notificationsSettings.notifDenied}
                </p>
              )}
              {player.notificationsEnabled && notifPermission === 'granted' && (
                <p className="text-xs text-[#4ADE80] ps-6">
                  {copy.notificationsSettings.notifGranted}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                void handleToggleBrowserNotifications();
              }}
              className={`px-4 py-2 rounded-md text-xs font-bold border transition-colors self-start cursor-pointer whitespace-nowrap ${
                player.notificationsEnabled
                  ? 'bg-[#00A3FF]/20 border-[#38D4FF] text-[#E8FAFF]'
                  : 'bg-[#030B1B] border-[#18437C] text-[#7EA8D6] hover:text-white'
              }`}
            >
              {player.notificationsEnabled
                ? copy.settings.challengesOn
                : copy.notificationsSettings.enableNotifBtn}
            </button>
          </div>

          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#38D4FF] shrink-0" />
              <span className="text-sm font-semibold text-[#E8FAFF]">
                {copy.notificationsSettings.leadTimeLabel}
              </span>
            </div>
            <div className="inline-flex p-1 rounded-md bg-[#030B1B] border border-[#143668] self-start">
              {LEAD_TIME_OPTIONS.map((mins) => {
                const selected = player.reminderLeadMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => updatePlayerSettings({ reminderLeadMinutes: mins })}
                    className={`px-2.5 py-1 rounded-sm text-xs font-mono tabular-nums font-bold transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#00A3FF]/25 text-[#E8FAFF] border border-[#38D4FF]/60'
                        : 'text-[#7EA8D6] hover:text-white border border-transparent'
                    }`}
                  >
                    {mins} {copy.common.minutes}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleTestAlarm}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xs bg-[#051B3B] hover:bg-[#082957] border border-[#2B78C9] text-xs font-semibold text-[#E8FAFF] transition-colors cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5 text-[#38D4FF]" />
              <span>{copy.notificationsSettings.testAlarmBtn}</span>
            </button>
            <PWAInstallButton lang={lang} alwaysShowGuide />
          </div>
        </div>
      </section>

      {/* Local Backup Export / Import */}
      <section className="sys-panel rounded-lg p-6 space-y-4">
        <h3 className="text-base font-bold text-[#E8FAFF]">{copy.settings.backupCard}</h3>
        <p className="text-sm text-[#8CC2E8] leading-relaxed">{copy.settings.backupDesc}</p>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xs bg-[#051B3B] hover:bg-[#082957] border border-[#2B78C9] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#38D4FF]" />
            <span>{copy.settings.exportBtn}</span>
          </button>

          {canShareFiles && (
            <button
              type="button"
              onClick={handleShareBackup}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xs border border-[#2B78C9]/80 bg-[#041530]/80 hover:bg-[#082957] text-xs font-semibold text-[#D6F2FF] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-4 h-4 text-[#5CE1FF]" />
              <span>{copy.settings.shareBackupBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleCopyBackup(false)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xs border border-[#1B4B8A] hover:bg-[#071D3F] text-xs font-semibold text-[#C6E8FF] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedNotice ? (
              <Check className="w-4 h-4 text-[#4ADE80]" />
            ) : (
              <Copy className="w-4 h-4 text-[#38D4FF]" />
            )}
            <span>{copy.settings.copyBackupBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#1B4B8A] hover:bg-[#071D3F] text-xs font-semibold text-[#C6E8FF] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>{copy.settings.importBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPasteBox((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#1B4B8A] hover:bg-[#071D3F] text-xs font-semibold text-[#C6E8FF] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ClipboardPaste className="w-4 h-4" />
            <span>{copy.settings.pasteToggleBtn}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {showPasteBox && (
          <div className="space-y-3 pt-2">
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={copy.settings.pastePlaceholder}
              className="w-full px-3.5 py-2.5 rounded-md sys-input text-xs font-mono resize-y"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleApplyPaste}
                disabled={!pasteText.trim()}
                className="px-4 py-2 rounded-md sys-btn-primary disabled:opacity-50 text-xs font-extrabold cursor-pointer"
              >
                {copy.settings.applyPasteBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPasteBox(false);
                  setPasteText('');
                }}
                className="px-4 py-2 rounded-md border border-[#1B4B8A] text-xs font-semibold text-[#C6E8FF] hover:text-white transition-colors cursor-pointer"
              >
                {copy.common.cancel}
              </button>
            </div>
          </div>
        )}

        {importStatus && (
          <p
            className={`text-xs font-semibold ${
              importStatus.ok ? 'text-[#4ADE80]' : 'text-[#FB7185]'
            }`}
          >
            {importStatus.msg}
          </p>
        )}
      </section>

      {/* Danger Zone */}
      <section className="sys-panel rounded-lg p-6 space-y-4 border-[#F43F5E]/35">
        <h3 className="text-base font-bold text-[#FDA4AF]">{copy.settings.dangerZone}</h3>
        {!confirmingReset ? (
          <button
            type="button"
            onClick={() => setConfirmingReset(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#2A101B] hover:bg-[#3A1625] border border-[#F43F5E]/45 text-xs font-bold text-[#FECDD3] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{copy.settings.resetBtn}</span>
          </button>
        ) : (
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setConfirmingReset(false);
                resetAllData();
              }}
              className="px-4 py-2.5 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white transition-colors cursor-pointer"
            >
              {copy.settings.resetConfirm}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingReset(false)}
              className="px-4 py-2.5 rounded-md border border-[#1B4B8A] text-xs font-semibold text-[#C6E8FF] hover:text-white transition-colors cursor-pointer"
            >
              {copy.common.cancel}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
