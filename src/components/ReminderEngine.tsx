import React, { useEffect, useRef, useState } from 'react';
import { BellRing, Clock, X } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { getLocalDateKey } from '../lib/progression';
import { playSystemSound } from '../lib/sound';
import type { Quest } from '../types/system';

interface ActiveReminder {
  id: string;
  title: string;
  scheduledTime: string;
  minutesAway: number;
  quest?: Quest;
}

export const TEST_ALARM_EVENT = 'the-system-test-alarm';

function parseMinutesOfDay(hhmm: string): number | null {
  const parts = hhmm.split(':').map(Number);
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return null;
  return parts[0] * 60 + parts[1];
}

export function ReminderEngine({ onStartTrial }: { onStartTrial: (quest: Quest) => void }) {
  const { state } = useSystem();
  const { player, quests } = state;
  const lang = player.language;
  const copy = getCopy(lang);

  const [activeReminder, setActiveReminder] = useState<ActiveReminder | null>(null);
  const firedKeysRef = useRef<Set<string>>(new Set());
  const snoozedUntilRef = useRef<Record<string, number>>({});

  // Allow Settings "Test Alarm" button to trigger a live audio + visual + browser notification check
  useEffect(() => {
    const onTestAlarm = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const title =
        lang === 'ar'
          ? 'تنبيه تجريبي — النظام جاهز لتذكيرك بمواعيدك!'
          : 'Test Alarm — THE SYSTEM is ready to remind you!';

      playSystemSound('notify', player.soundEnabled);
      setActiveReminder({
        id: `test-${Date.now()}`,
        title,
        scheduledTime: `${hh}:${mm}`,
        minutesAway: 0,
      });

      if (
        player.notificationsEnabled &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(copy.quickCapture.alarmHeader, {
            body: title,
            icon: '/pwa-192x192.png',
          });
        } catch {
          // Ignore notification errors in restricted contexts
        }
      }
    };

    window.addEventListener(TEST_ALARM_EVENT, onTestAlarm);
    return () => window.removeEventListener(TEST_ALARM_EVENT, onTestAlarm);
  }, [lang, player.soundEnabled, player.notificationsEnabled, copy.quickCapture.alarmHeader]);

  // Background watcher checking today's scheduled quests every 20 seconds
  useEffect(() => {
    if (!player.awakened || player.reminderLeadMinutes <= 0) return;

    const checkSchedule = () => {
      const now = new Date();
      const todayKey = getLocalDateKey(now);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();

      for (const q of quests) {
        if (q.status !== 'pending' || q.scheduledDate !== todayKey || !q.scheduledTime) continue;
        const targetMinutes = parseMinutesOfDay(q.scheduledTime);
        if (targetMinutes === null) continue;

        const diff = targetMinutes - nowMinutes;
        const fireKey = `${todayKey}:${q.id}:${q.scheduledTime}`;
        const snoozeUntil = snoozedUntilRef.current[fireKey] ?? 0;

        if (Date.now() < snoozeUntil) continue;
        if (firedKeysRef.current.has(fireKey)) continue;

        if (diff >= -1 && diff <= player.reminderLeadMinutes) {
          firedKeysRef.current.add(fireKey);
          playSystemSound('notify', player.soundEnabled);

          setActiveReminder({
            id: fireKey,
            title: q.title,
            scheduledTime: q.scheduledTime,
            minutesAway: Math.max(0, diff),
            quest: q,
          });

          if (
            player.notificationsEnabled &&
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            try {
              const bodyText =
                diff <= 0
                  ? `${q.title} (${q.scheduledTime})`
                  : `${q.title} — ${copy.quickCapture.alarmInMinutes} ${diff} ${copy.common.minutes} (${q.scheduledTime})`;
              new Notification(copy.quickCapture.alarmHeader, {
                body: bodyText,
                icon: '/pwa-192x192.png',
              });
            } catch {
              // Ignore browser notification restrictions
            }
          }
          break;
        }
      }
    };

    checkSchedule();
    const timer = window.setInterval(checkSchedule, 20_000);
    return () => window.clearInterval(timer);
  }, [
    player.awakened,
    player.reminderLeadMinutes,
    player.soundEnabled,
    player.notificationsEnabled,
    quests,
    copy.quickCapture.alarmHeader,
    copy.quickCapture.alarmInMinutes,
    copy.common.minutes,
  ]);

  if (!activeReminder) return null;

  const handleSnooze = () => {
    const key = activeReminder.id;
    firedKeysRef.current.delete(key);
    snoozedUntilRef.current[key] = Date.now() + 5 * 60 * 1000;
    setActiveReminder(null);
  };

  return (
    <div
      className="fixed bottom-4 end-4 z-50 w-[min(380px,calc(100vw-2rem))] sys-panel rounded-xs p-4 border-[#5CE1FF]/70 shadow-[0_0_32px_-4px_rgba(56,212,255,0.65)] space-y-3"
      role="alert"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#5CE1FF]">
          <BellRing className="w-4 h-4 shrink-0" />
          <span>{copy.quickCapture.alarmHeader}</span>
        </div>
        <button
          type="button"
          onClick={() => setActiveReminder(null)}
          aria-label={copy.common.close}
          className="p-1 text-[#8AB3D8] hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-1">
        <p className="text-sm font-extrabold text-[#F4FBFF] leading-snug">
          {activeReminder.title}
        </p>
        <p className="text-xs font-mono text-[#9BC6E8] flex items-center gap-2 tabular-nums">
          <Clock className="w-3.5 h-3.5 text-[#5CE1FF]" />
          <span>{activeReminder.scheduledTime}</span>
          <span aria-hidden="true">·</span>
          <span>
            {activeReminder.minutesAway === 0
              ? copy.quickCapture.alarmNow
              : `${copy.quickCapture.alarmInMinutes} ${activeReminder.minutesAway} ${copy.common.minutes}`}
          </span>
        </p>
      </div>

      <div className="flex items-center gap-2 pt-1 flex-wrap">
        {activeReminder.quest && (
          <button
            type="button"
            onClick={() => {
              const q = activeReminder.quest;
              setActiveReminder(null);
              if (q) onStartTrial(q);
            }}
            className="px-3 py-1.5 rounded-xs sys-btn-primary text-xs font-extrabold cursor-pointer whitespace-nowrap"
          >
            {copy.common.verifyAndComplete}
          </button>
        )}
        <button
          type="button"
          onClick={handleSnooze}
          className="px-3 py-1.5 rounded-xs border border-[#9BE7FF]/35 text-xs font-semibold text-[#C6E8FF] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          {copy.quickCapture.snoozeBtn}
        </button>
        <button
          type="button"
          onClick={() => setActiveReminder(null)}
          className="px-3 py-1.5 rounded-xs text-xs font-semibold text-[#7EA8D6] hover:text-white cursor-pointer whitespace-nowrap"
        >
          {copy.quickCapture.dismissBtn}
        </button>
      </div>
    </div>
  );
}
