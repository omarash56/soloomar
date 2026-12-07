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
        <h2 className="text-2xl font-bold tracking-tight text-[#F1F5F9]">
          {copy.settings.title}
        </h2>
        <p className="text-sm text-[#94A3B8]">{copy.settings.subtitle}</p>
      </div>

      {/* Player Profile */}
      <section className="sys-panel rounded-xl p-6 space-y-5">
        <h3 className="text-sm font-semibold text-[#F1F5F9]">{copy.settings.profileCard}</h3>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="settings-name" className="block text-xs font-medium text-[#94A3B8]">
                {copy.settings.playerName}
              </label>
              <input
                id="settings-name"
                type="text"
                maxLength={40}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg sys-input text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-quota" className="block text-xs font-medium text-[#94A3B8]">
                {copy.settings.dailyQuota}
              </label>
              <input
                id="settings-quota"
                type="number"
                min={1}
                max={20}
                value={quotaInput}
                onChange={(e) => setQuotaInput(Number(e.target.value) || 3)}
                className="w-full px-3.5 py-2 rounded-lg sys-input text-sm font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-work-hours" className="block text-xs font-medium text-[#94A3B8]">
                {copy.notificationsSettings.workHoursLabel}
              </label>
              <input
                id="settings-work-hours"
                type="number"
                min={1}
                max={18}
                value={workHoursInput}
                onChange={(e) => setWorkHoursInput(Number(e.target.value) || 6)}
                className="w-full px-3.5 py-2 rounded-lg sys-input text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg sys-btn-primary text-xs font-semibold cursor-pointer"
            >
              {copy.common.save}
            </button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4ADE80]">
                <Check className="w-3.5 h-3.5" />
                {copy.settings.savedNote}
              </span>
            )}
          </div>
        </form>
      </section>

      {/* World Atmosphere Selector */}
      <section className="sys-panel rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#F1F5F9]">{copy.realms.label}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {(['abyssal', 'ember', 'void'] as RealmTheme[]).map((realmId) => {
            const active = player.realm === realmId;
            return (
              <button
                key={realmId}
                type="button"
                onClick={() => setRealm(realmId)}
                className={`group relative overflow-hidden rounded-lg border text-start transition-all cursor-pointer ${
                  active
                    ? 'border-[#38BDF8] ring-1 ring-[#38BDF8]/40'
                    : 'border-white/10 hover:border-white/25'
                }`}
              >
                <div className="aspect-video w-full overflow-hidden bg-[#090B10]">
                  <img
                    src={REALM_BACKDROPS[realmId].src}
                    alt={copy.realms[realmId]}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#090B10]/95 via-[#090B10]/30 to-transparent" />
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F1F5F9]">
                    {copy.realms[realmId]}
                  </span>
                  {active && <Check className="w-4 h-4 text-[#38BDF8] shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Preferences: Language, Sound & Random Daily System Challenges */}
      <section className="sys-panel rounded-xl p-6 divide-y divide-white/[0.07]">
        <div className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Globe className="w-4 h-4 text-[#38BDF8] shrink-0" />
            <span className="text-sm font-medium text-[#E2E8F0]">
              {copy.settings.languageLabel}
            </span>
          </div>
          <div className="inline-flex p-0.5 rounded-lg bg-[#0B0E15] border border-white/10 self-start">
            <button
              type="button"
              onClick={() => setLanguage('ar')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                lang === 'ar' ? 'bg-[#38BDF8]/20 text-[#38BDF8]' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              العربية
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                lang === 'en' ? 'bg-[#38BDF8]/20 text-[#38BDF8]' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              English
            </button>
          </div>
        </div>

        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {player.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#64748B] shrink-0" />
            )}
            <span className="text-sm font-medium text-[#E2E8F0]">{copy.settings.soundLabel}</span>
          </div>
          <button
            type="button"
            onClick={toggleSound}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors self-start cursor-pointer ${
              player.soundEnabled
                ? 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#7DD3FC]'
                : 'bg-[#0B0E15] border-white/10 text-[#94A3B8] hover:text-white'
            }`}
          >
            {player.soundEnabled ? copy.settings.soundOn : copy.settings.soundOff}
          </button>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BellRing
              className={`w-4 h-4 shrink-0 ${
                player.systemChallengesEnabled ? 'text-[#38BDF8]' : 'text-[#64748B]'
              }`}
            />
            <span className="text-sm font-medium text-[#E2E8F0]">
              {copy.settings.challengesLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={toggleSystemChallenges}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors self-start cursor-pointer whitespace-nowrap ${
              player.systemChallengesEnabled
                ? 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#7DD3FC]'
                : 'bg-[#0B0E15] border-white/10 text-[#94A3B8] hover:text-white'
            }`}
          >
            {player.systemChallengesEnabled
              ? copy.settings.challengesOn
              : copy.settings.challengesOff}
          </button>
        </div>
      </section>

      {/* Reminders, Notifications & Static PWA Install */}
      <section className="sys-panel rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#F1F5F9]">
            {copy.notificationsSettings.cardTitle}
          </h3>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8]">
            <HardDrive className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{copy.notificationsSettings.storageBadge}</span>
          </span>
        </div>

        <div className="divide-y divide-white/[0.07]">
          <div className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <Bell
                  className={`w-4 h-4 shrink-0 ${
                    player.notificationsEnabled ? 'text-[#38BDF8]' : 'text-[#64748B]'
                  }`}
                />
                <span className="text-sm font-medium text-[#E2E8F0]">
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
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors self-start cursor-pointer whitespace-nowrap ${
                player.notificationsEnabled
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#7DD3FC]'
                  : 'bg-[#0B0E15] border-white/10 text-[#94A3B8] hover:text-white'
              }`}
            >
              {player.notificationsEnabled
                ? copy.settings.challengesOn
                : copy.notificationsSettings.enableNotifBtn}
            </button>
          </div>

          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#38BDF8] shrink-0" />
              <span className="text-sm font-medium text-[#E2E8F0]">
                {copy.notificationsSettings.leadTimeLabel}
              </span>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-[#0B0E15] border border-white/10 self-start">
              {LEAD_TIME_OPTIONS.map((mins) => {
                const selected = player.reminderLeadMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => updatePlayerSettings({ reminderLeadMinutes: mins })}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#38BDF8]/20 text-[#38BDF8]'
                        : 'text-[#94A3B8] hover:text-white'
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
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-[#E2E8F0] transition-colors cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{copy.notificationsSettings.testAlarmBtn}</span>
            </button>
            <PWAInstallButton lang={lang} alwaysShowGuide />
          </div>
        </div>
      </section>

      {/* Local Backup Export / Import */}
      <section className="sys-panel rounded-xl p-6 space-y-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-[#F1F5F9]">{copy.settings.backupCard}</h3>
          <p className="text-xs text-[#94A3B8] leading-relaxed">{copy.settings.backupDesc}</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/35 text-xs font-semibold text-[#E0F2FE] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{copy.settings.exportBtn}</span>
          </button>

          {canShareFiles && (
            <button
              type="button"
              onClick={handleShareBackup}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-[#E2E8F0] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{copy.settings.shareBackupBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleCopyBackup(false)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedNotice ? (
              <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#94A3B8]" />
            )}
            <span>{copy.settings.copyBackupBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[#94A3B8]" />
            <span>{copy.settings.importBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPasteBox((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ClipboardPaste className="w-3.5 h-3.5 text-[#94A3B8]" />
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
              className="w-full px-3.5 py-2.5 rounded-lg sys-input text-xs font-mono resize-y"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleApplyPaste}
                disabled={!pasteText.trim()}
                className="px-4 py-2 rounded-lg sys-btn-primary disabled:opacity-50 text-xs font-semibold cursor-pointer"
              >
                {copy.settings.applyPasteBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPasteBox(false);
                  setPasteText('');
                }}
                className="px-4 py-2 rounded-lg border border-white/10 text-xs font-medium text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
              >
                {copy.common.cancel}
              </button>
            </div>
          </div>
        )}

        {importStatus && (
          <p
            className={`text-xs font-medium ${
              importStatus.ok ? 'text-[#4ADE80]' : 'text-[#FB7185]'
            }`}
          >
            {importStatus.msg}
          </p>
        )}
      </section>

      {/* Danger Zone */}
      <section className="sys-panel rounded-xl p-6 space-y-4 border-[#F43F5E]/30">
        <h3 className="text-sm font-semibold text-[#FDA4AF]">{copy.settings.dangerZone}</h3>
        {!confirmingReset ? (
          <button
            type="button"
            onClick={() => setConfirmingReset(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F43F5E]/10 hover:bg-[#F43F5E]/20 border border-[#F43F5E]/35 text-xs font-semibold text-[#FECDD3] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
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
              className="px-4 py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              {copy.settings.resetConfirm}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingReset(false)}
              className="px-4 py-2 rounded-lg border border-white/10 text-xs font-medium text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
            >
              {copy.common.cancel}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
