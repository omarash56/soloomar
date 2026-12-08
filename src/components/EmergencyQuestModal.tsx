import React, { useState } from 'react';
import { AlertTriangle, Flame, X } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import type { AttributeKey } from '../types/system';

interface EmergencyQuestModalProps {
  open: boolean;
  onClose: () => void;
}

const DURATIONS = [15, 25, 45, 60];
const ATTR_KEYS: AttributeKey[] = ['academic', 'physical', 'skills', 'discipline', 'perception'];

export function EmergencyQuestModal({ open, onClose }: EmergencyQuestModalProps) {
  const { state, startEmergencyQuest } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AttributeKey>('discipline');
  const [durationMinutes, setDurationMinutes] = useState(25);

  if (!open) return null;

  const pendingQuests = state.quests.filter((q) => q.status === 'pending').slice(0, 4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    startEmergencyQuest({
      title,
      description,
      category,
      durationMinutes,
    });
    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#01050E]/82 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg sys-panel rounded-md p-6 space-y-5 border-[#FB7185]/55"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#FB7185]/25">
          <div className="flex items-center gap-2 text-base font-extrabold text-[#FECDD3]">
            <AlertTriangle className="w-5 h-5 text-[#FB7185]" />
            <span>
              {lang === 'ar'
                ? 'مهمة طوارئ موقوتة (Emergency Quest)'
                : 'Timed Emergency Quest'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.common.close}
            className="p-1.5 text-[#8CC2E8] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#C6E8FF] leading-relaxed">
          {lang === 'ar'
            ? 'اكسر التسويف فورًا: حدد مهمة عاجلة ومهلة زمنية. إتمامها قبل انتهاء العدّ التنازلي يمنحك خبرة مضاعفة (×2 XP) + صندوق حظ عشوائي!'
            : 'Shatter procrastination immediately: pick an urgent task and countdown. Finishing before time expires grants 2x XP + 1 Random Box!'}
        </p>

        {pendingQuests.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-[#8CC2E8]">
              {lang === 'ar' ? 'أو اختر من مهامك المعلّقة:' : 'Or pick from your pending missions:'}
            </p>
            <div className="flex items-center gap-1.5 flex-wrap">
              {pendingQuests.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setTitle(q.title);
                    setCategory(q.category);
                  }}
                  className="px-2.5 py-1.5 rounded-xs bg-[#071A38] hover:bg-[#102B57] border border-[#38D4FF]/30 text-xs text-[#D6F2FF] truncate max-w-[220px] cursor-pointer"
                >
                  {q.title}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="emg-title" className="block text-xs font-semibold text-[#D6F2FF]">
              {lang === 'ar' ? 'هدف الطوارئ الفوري' : 'Urgent Target'}
            </label>
            <input
              id="emg-title"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'مثال: إنهاء الواجب المؤجل الآن بلا هاتف'
                  : 'e.g. Finish overdue assignment right now without distractions'
              }
              className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#FB7185]/45 text-sm text-white placeholder-[#567AA5] focus:outline-none focus:border-[#FB7185]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="emg-cat" className="block text-xs font-semibold text-[#D6F2FF]">
                {lang === 'ar' ? 'الفئة' : 'Category'}
              </label>
              <select
                id="emg-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as AttributeKey)}
                className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white"
              >
                {ATTR_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {copy.attributes[k]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#D6F2FF]">
                {lang === 'ar' ? 'المهلة الزمنية' : 'Time Limit'}
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {DURATIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(mins)}
                    className={`py-2 rounded-xs text-xs font-mono font-bold border cursor-pointer tabular-nums ${
                      durationMinutes === mins
                        ? 'bg-[#4C0519] border-[#FB7185] text-white'
                        : 'bg-[#030B1B] border-[#18437C] text-[#8CC2E8]'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xs bg-[#1E0812] border border-[#FB7185]/35 flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-[#FECDD3]">
              {lang === 'ar' ? 'مكافأة النجاح قبل انتهاء الوقت:' : 'On-time Completion Reward:'}
            </span>
            <span className="text-[#4ADE80] font-bold">
              +{durationMinutes * 4} XP · +{Math.round(durationMinutes * 2.5)} G · +1 Box
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xs border border-[#1B4B8A] text-xs font-semibold text-[#C6E8FF] cursor-pointer"
            >
              {copy.common.cancel}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xs bg-[#E11D48] hover:bg-[#F43F5E] text-white text-xs font-extrabold cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إطلاق مهمة الطوارئ الآن' : 'Launch Emergency Quest'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
