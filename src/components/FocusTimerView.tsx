import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { ambientAudio } from '../lib/ambientAudio';
import { getCopy } from '../lib/i18n';
import { ATTRIBUTE_META } from '../lib/progression';
import type { AmbientTrackId, AttributeKey } from '../types/system';

const PRESETS = [15, 25, 45, 60];

const AMBIENT_TRACKS: Array<{
  id: AmbientTrackId;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
}> = [
  { id: 'off', labelAr: 'صامت', labelEn: 'Off', descAr: 'بدون صوت', descEn: 'Muted' },
  { id: 'rain', labelAr: 'مطر هادئ', labelEn: 'Soft Rain', descAr: 'هطول متزن', descEn: 'Gentle rain' },
  { id: 'brown', labelAr: 'ضوضاء بنية', labelEn: 'Brown Noise', descAr: 'عزل عميق', descEn: 'Deep focus' },
  { id: 'dungeon', labelAr: 'همس الزنزانة', labelEn: 'Dungeon Drone', descAr: 'أجواء النظام', descEn: 'Dark ambient' },
  { id: 'alpha', labelAr: 'موجات ألفا', labelEn: 'Alpha Focus', descAr: 'نغمة 10Hz', descEn: '10Hz pad' },
];

export function FocusTimerView() {
  const { state, completeFocusSession } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const pendingQuests = useMemo(
    () => state.quests.filter((q) => q.status === 'pending'),
    [state.quests]
  );

  const [selectedQuestId, setSelectedQuestId] = useState<string>('');
  const [category, setCategory] = useState<AttributeKey>('academic');
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [banner, setBanner] = useState<string | null>(null);

  // #14 Offline Ambient Soundscapes
  const [ambientTrack, setAmbientTrack] = useState<AmbientTrackId>('off');
  const [ambientVolume, setAmbientVolume] = useState<number>(45);
  const [ambientPlaying, setAmbientPlaying] = useState<boolean>(false);

  const completionHandledRef = useRef(false);

  // Stop ambient sound cleanly when leaving Focus view
  useEffect(() => {
    return () => {
      ambientAudio.stop();
    };
  }, []);

  const handleSelectTrack = (track: AmbientTrackId) => {
    setAmbientTrack(track);
    if (track === 'off') {
      ambientAudio.stop();
      setAmbientPlaying(false);
    } else {
      ambientAudio.play(track, ambientVolume / 100);
      setAmbientPlaying(true);
    }
  };

  const handleVolumeChange = (val: number) => {
    setAmbientVolume(val);
    ambientAudio.setVolume(val / 100);
  };

  const totalSeconds = durationMinutes * 60;
  const elapsedSeconds = totalSeconds - secondsLeft;
  const progressRatio = totalSeconds > 0 ? Math.min(1, Math.max(0, elapsedSeconds / totalSeconds)) : 0;

  const handleQuestSelect = (questId: string) => {
    setSelectedQuestId(questId);
    const match = pendingQuests.find((q) => q.id === questId);
    if (match) {
      setCategory(match.category);
      if (!isRunning && !hasStarted) {
        const clamped = Math.max(5, Math.min(120, match.durationMinutes || 25));
        setDurationMinutes(clamped);
        setSecondsLeft(clamped * 60);
      }
    }
  };

  const handlePresetClick = (mins: number) => {
    if (isRunning) return;
    setDurationMinutes(mins);
    setSecondsLeft(mins * 60);
    setHasStarted(false);
    setBanner(null);
  };

  const finalizeSession = (actualMinutes: number) => {
    const mins = Math.max(1, actualMinutes);
    const linked = pendingQuests.find((q) => q.id === selectedQuestId);
    const earned = completeFocusSession({
      durationMinutes: mins,
      category,
      questId: linked?.id,
      questTitle: linked?.title,
    });
    setIsRunning(false);
    setHasStarted(false);
    setSecondsLeft(durationMinutes * 60);
    ambientAudio.stop();
    setAmbientPlaying(false);
    setBanner(`${copy.focus.completedBanner} (+${earned} XP)`);
  };

  useEffect(() => {
    if (!isRunning) return;
    completionHandledRef.current = false;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!completionHandledRef.current) {
            completionHandledRef.current = true;
            finalizeSession(durationMinutes);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, durationMinutes, category, selectedQuestId]);

  const handleStartPause = () => {
    setBanner(null);
    if (isRunning) {
      setIsRunning(false);
      if (ambientPlaying) {
        ambientAudio.stop();
        setAmbientPlaying(false);
      }
    } else {
      setHasStarted(true);
      setIsRunning(true);
      if (ambientTrack !== 'off') {
        ambientAudio.play(ambientTrack, ambientVolume / 100);
        setAmbientPlaying(true);
      }
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setHasStarted(false);
    setSecondsLeft(durationMinutes * 60);
    setBanner(null);
    ambientAudio.stop();
    setAmbientPlaying(false);
  };

  const handleFinishEarly = () => {
    const completedMins = Math.max(1, Math.round(elapsedSeconds / 60));
    finalizeSession(completedMins);
  };

  const minutesDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secondsDisplay = String(secondsLeft % 60).padStart(2, '0');

  // SVG Ring geometry
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);
  const attrColor = ATTRIBUTE_META[category].color;

  const attrKeys: AttributeKey[] = ['academic', 'physical', 'skills', 'discipline', 'perception'];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-extrabold text-[#E8FAFF] sys-text-glow">
          {copy.focus.title}
        </h2>
        <p className="text-sm text-[#8CC2E8]">{copy.focus.subtitle}</p>
      </div>

      {banner && (
        <div className="p-4 rounded-md bg-[#041F1B] border border-[#4ADE80]/45 flex items-center gap-3 text-sm text-[#86EFAC]">
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
          <span>{banner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Timer Ring Panel */}
        <section className="lg:col-span-7 sys-panel rounded-lg p-6 md:p-8 flex flex-col items-center space-y-7">
          {/* Circular Countdown */}
          <div className="relative w-64 h-64 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="#0B2246"
                strokeWidth="10"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke={attrColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-semibold" style={{ color: attrColor }}>
                {copy.attributes[category]}
              </span>
              <span className="text-5xl font-extrabold font-mono text-[#E8FAFF] sys-text-glow tracking-tight mt-1 tabular-nums">
                {minutesDisplay}:{secondsDisplay}
              </span>
              <span className="text-xs font-mono text-[#7EA8D6] mt-2 tabular-nums">
                {copy.focus.sessionReward}: +{durationMinutes * 2} XP
              </span>
            </div>
          </div>

          {/* Presets */}
          <div className="flex items-center gap-2 flex-wrap justify-center">
            {PRESETS.map((mins) => (
              <button
                key={mins}
                type="button"
                disabled={isRunning}
                onClick={() => handlePresetClick(mins)}
                className={`px-3.5 py-2 rounded-md text-xs font-mono font-bold border transition-colors cursor-pointer disabled:opacity-45 tabular-nums whitespace-nowrap ${
                  durationMinutes === mins
                    ? 'border-[#38D4FF] bg-[#00A3FF]/20 text-white'
                    : 'border-[#18437C] bg-[#030B1B] text-[#7EA8D6] hover:text-white'
                }`}
              >
                {mins} {copy.common.minutes}
              </button>
            ))}
          </div>

          {/* Primary Controls */}
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <button
              type="button"
              onClick={handleStartPause}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-md sys-btn-primary font-extrabold text-sm cursor-pointer whitespace-nowrap"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>
                {isRunning
                  ? copy.focus.pause
                  : hasStarted
                    ? copy.focus.resume
                    : copy.focus.start}
              </span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-md border border-[#1B4B8A] text-[#C6E8FF] hover:text-white hover:bg-[#071D3F] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{copy.focus.reset}</span>
            </button>

            {hasStarted && elapsedSeconds >= 60 && (
              <button
                type="button"
                onClick={handleFinishEarly}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-md bg-[#041F1B] border border-[#4ADE80]/50 text-[#4ADE80] hover:bg-[#08332C] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{copy.focus.finishEarly}</span>
              </button>
            )}
          </div>

          {/* #14 Offline Ambient Focus Soundscapes */}
          <div className="w-full pt-5 border-t border-[#9BE7FF]/20 space-y-3.5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-bold text-[#E8FAFF]">
                <Headphones className="w-4 h-4 text-[#38D4FF]" />
                <span>
                  {lang === 'ar'
                    ? 'الأصوات المحيطية للتركيز (تعمل دون إنترنت)'
                    : 'Ambient Focus Soundscapes (Offline)'}
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#8CC2E8] tabular-nums">
                {ambientPlaying
                  ? lang === 'ar'
                    ? 'قيد التشغيل'
                    : 'Playing'
                  : lang === 'ar'
                    ? 'متوقف'
                    : 'Silent'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {AMBIENT_TRACKS.map((tr) => {
                const selected = ambientTrack === tr.id;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => handleSelectTrack(tr.id)}
                    className={`p-2.5 rounded-md border text-start transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#38D4FF] bg-[#00A3FF]/20 text-[#F4FBFF]'
                        : 'border-[#18437C] bg-[#030B1B] text-[#8CC2E8] hover:text-white hover:border-[#38D4FF]/50'
                    }`}
                  >
                    <p className="text-xs font-bold truncate">
                      {lang === 'ar' ? tr.labelAr : tr.labelEn}
                    </p>
                    <p className="text-[10px] text-[#6FA0CC] truncate mt-0.5">
                      {lang === 'ar' ? tr.descAr : tr.descEn}
                    </p>
                  </button>
                );
              })}
            </div>

            {ambientTrack !== 'off' && (
              <div className="flex items-center gap-3 pt-1">
                {ambientVolume === 0 ? (
                  <VolumeX className="w-4 h-4 text-[#6FA0CC] shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#38D4FF] shrink-0" />
                )}
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={ambientVolume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label={lang === 'ar' ? 'مستوى الصوت المحيطي' : 'Ambient volume'}
                  className="flex-1 accent-[#38D4FF] cursor-pointer"
                />
                <span className="font-mono text-xs text-[#C6E8FF] w-10 text-end tabular-nums">
                  {ambientVolume}%
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Configuration + Recent History */}
        <div className="lg:col-span-5 space-y-6">
          <section className="sys-panel rounded-lg p-6 space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="focus-quest" className="block text-xs font-semibold text-[#C6E8FF]">
                {copy.focus.selectQuest}
              </label>
              <select
                id="focus-quest"
                value={selectedQuestId}
                disabled={isRunning}
                onChange={(e) => handleQuestSelect(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md bg-[#030B1B] border border-[#1B4B8A] text-sm text-white focus:outline-none focus:border-[#38D4FF] disabled:opacity-60"
              >
                <option value="">{copy.focus.noQuestLinked}</option>
                {pendingQuests.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#C6E8FF]">
                {copy.focus.selectCategory}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {attrKeys.map((key) => {
                  const selected = category === key;
                  const c = ATTRIBUTE_META[key].color;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={isRunning}
                      onClick={() => setCategory(key)}
                      className="py-2 px-3 rounded-md text-xs font-bold border transition-colors cursor-pointer disabled:opacity-60"
                      style={{
                        borderColor: selected ? c : '#18437C',
                        backgroundColor: selected ? `${c}1F` : '#030B1B',
                        color: selected ? '#FFFFFF' : '#7EA8D6',
                      }}
                    >
                      {copy.attributes[key]}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="sys-panel rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#E8FAFF] flex items-center gap-2">
                <Timer className="w-4 h-4 text-[#38D4FF]" />
                <span>{copy.focus.recentSessions}</span>
              </h3>
              <span className="text-xs font-mono text-[#7EA8D6] tabular-nums">
                {state.focusSessions.length}
              </span>
            </div>

            {state.focusSessions.length === 0 ? (
              <p className="text-sm text-[#8CC2E8] py-3">{copy.focus.noSessions}</p>
            ) : (
              <div className="divide-y divide-[#12305E] max-h-72 overflow-y-auto">
                {state.focusSessions.slice(0, 10).map((session) => (
                  <div
                    key={session.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#E8FAFF] truncate">
                        {session.questTitle || copy.focus.noQuestLinked}
                      </p>
                      <p className="text-xs text-[#7EA8D6] tabular-nums">
                        <span style={{ color: ATTRIBUTE_META[session.category].color }}>
                          {copy.attributes[session.category]}
                        </span>{' '}
                        · {session.durationMinutes} {copy.common.minutes} · {session.dateKey}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#4ADE80] whitespace-nowrap shrink-0 tabular-nums">
                      +{session.xpEarned} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
