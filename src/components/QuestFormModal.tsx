import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { ATTRIBUTE_META, DIFFICULTY_XP, getLocalDateKey } from '../lib/progression';
import type { AttributeKey, DifficultyKey, PriorityKey, Quest } from '../types/system';
import { SystemWindowFrame } from './SystemFrame';

interface QuestFormModalProps {
  open: boolean;
  editingQuest?: Quest | null;
  defaultDate?: string;
  onClose: () => void;
}

export function QuestFormModal({ open, editingQuest, defaultDate, onClose }: QuestFormModalProps) {
  const { state, addQuest, updateQuest } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AttributeKey>('academic');
  const [difficulty, setDifficulty] = useState<DifficultyKey>('medium');
  const [xpReward, setXpReward] = useState<number>(DIFFICULTY_XP.medium);
  const [priority, setPriority] = useState<PriorityKey>('medium');
  const [scheduledDate, setScheduledDate] = useState<string>(defaultDate || getLocalDateKey());
  const [scheduledTime, setScheduledTime] = useState<string>('');
  const [durationMinutes, setDurationMinutes] = useState<number>(30);

  useEffect(() => {
    if (!open) return;
    if (editingQuest) {
      setTitle(editingQuest.title);
      setDescription(editingQuest.description);
      setCategory(editingQuest.category);
      setDifficulty(editingQuest.difficulty);
      setXpReward(editingQuest.xpReward);
      setPriority(editingQuest.priority);
      setScheduledDate(editingQuest.scheduledDate);
      setScheduledTime(editingQuest.scheduledTime ?? '');
      setDurationMinutes(editingQuest.durationMinutes);
    } else {
      setTitle('');
      setDescription('');
      setCategory('academic');
      setDifficulty('medium');
      setXpReward(DIFFICULTY_XP.medium);
      setPriority('medium');
      setScheduledDate(defaultDate || getLocalDateKey());
      setScheduledTime('');
      setDurationMinutes(30);
    }
  }, [open, editingQuest, defaultDate]);

  if (!open) return null;

  const handleDifficultyChange = (next: DifficultyKey) => {
    setDifficulty(next);
    setXpReward(DIFFICULTY_XP[next]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      difficulty,
      xpReward,
      priority,
      scheduledDate: scheduledDate || getLocalDateKey(),
      scheduledTime: scheduledTime || undefined,
      durationMinutes,
    };

    if (editingQuest) {
      updateQuest(editingQuest.id, payload);
    } else {
      addQuest(payload);
    }
    onClose();
  };

  const attrKeys: AttributeKey[] = ['academic', 'physical', 'skills', 'discipline', 'perception'];
  const diffKeys: DifficultyKey[] = ['easy', 'medium', 'hard', 'boss'];
  const prioKeys: PriorityKey[] = ['low', 'medium', 'high'];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#01040A]/85 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto">
        <SystemWindowFrame innerClassName="space-y-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#143668]">
            <h3 className="text-lg font-extrabold text-[#E8FAFF] sys-text-glow">
              {editingQuest ? copy.missions.editModalTitle : copy.missions.createModalTitle}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.common.close}
              className="p-2 rounded-md text-[#7EA8D6] hover:text-white hover:bg-[#072042] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Title */}
            <div className="space-y-1.5">
              <label htmlFor="quest-title" className="block text-sm font-semibold text-[#C6E8FF]">
                {copy.missions.fieldTitle}
              </label>
              <input
                id="quest-title"
                type="text"
                required
                autoFocus
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={copy.missions.fieldTitlePlaceholder}
                className="w-full px-4 py-2.5 rounded-md bg-[#030B1B] border border-[#1B4B8A] text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#38D4FF]"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label htmlFor="quest-desc" className="block text-sm font-semibold text-[#C6E8FF]">
                {copy.missions.fieldDesc}
              </label>
              <textarea
                id="quest-desc"
                rows={2}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={copy.missions.fieldDescPlaceholder}
                className="w-full px-4 py-2.5 rounded-md bg-[#030B1B] border border-[#1B4B8A] text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#38D4FF] resize-none"
              />
            </div>

            {/* Category */}
            <div className="space-y-2">
              <span className="block text-sm font-semibold text-[#C6E8FF]">
                {copy.missions.fieldCategory}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {attrKeys.map((key) => {
                  const selected = category === key;
                  const color = ATTRIBUTE_META[key].color;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCategory(key)}
                      className="py-2.5 px-3 rounded-md text-xs font-bold border transition-colors cursor-pointer"
                      style={{
                        borderColor: selected ? color : '#18437C',
                        backgroundColor: selected ? `${color}1F` : '#030B1B',
                        color: selected ? '#FFFFFF' : '#7EA8D6',
                      }}
                    >
                      {copy.attributes[key]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty & Custom XP */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              <div className="sm:col-span-8 space-y-2">
                <span className="block text-sm font-semibold text-[#C6E8FF]">
                  {copy.missions.fieldDifficulty}
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {diffKeys.map((diff) => {
                    const selected = difficulty === diff;
                    return (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => handleDifficultyChange(diff)}
                        className={`py-2 px-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#38D4FF] bg-[#00A3FF]/20 text-white'
                            : 'border-[#18437C] bg-[#030B1B] text-[#7EA8D6] hover:text-white'
                        }`}
                      >
                        <div>{copy.difficulties[diff]}</div>
                        <div className="font-mono text-[11px] opacity-80 mt-0.5 tabular-nums">
                          +{DIFFICULTY_XP[diff]}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <label htmlFor="quest-xp" className="block text-sm font-semibold text-[#C6E8FF]">
                  {copy.missions.fieldCustomXp}
                </label>
                <input
                  id="quest-xp"
                  type="number"
                  min={10}
                  max={1000}
                  step={5}
                  value={xpReward}
                  onChange={(e) => setXpReward(Number(e.target.value) || 10)}
                  className="w-full px-3.5 py-2.5 rounded-md bg-[#030B1B] border border-[#1B4B8A] text-white font-mono tabular-nums focus:outline-none focus:border-[#38D4FF]"
                />
              </div>
            </div>

            {/* Priority + Schedule */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="quest-priority" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.missions.fieldPriority}
                </label>
                <select
                  id="quest-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityKey)}
                  className="w-full px-3 py-2.5 rounded-md bg-[#030B1B] border border-[#1B4B8A] text-sm text-white focus:outline-none focus:border-[#38D4FF]"
                >
                  {prioKeys.map((p) => (
                    <option key={p} value={p}>
                      {copy.priorities[p]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="quest-date" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.missions.fieldDate}
                </label>
                <input
                  id="quest-date"
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md bg-[#030B1B] border border-[#1B4B8A] text-sm text-white font-mono focus:outline-none focus:border-[#38D4FF]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="quest-time" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.missions.fieldTime}
                </label>
                <input
                  id="quest-time"
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md bg-[#030B1B] border border-[#1B4B8A] text-sm text-white font-mono focus:outline-none focus:border-[#38D4FF]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="quest-duration" className="block text-xs font-semibold text-[#C6E8FF]">
                {copy.missions.fieldDuration}
              </label>
              <input
                id="quest-duration"
                type="number"
                min={5}
                max={300}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 30)}
                className="w-36 px-3.5 py-2 rounded-md bg-[#030B1B] border border-[#1B4B8A] text-sm text-white font-mono tabular-nums focus:outline-none focus:border-[#38D4FF]"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#143668]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-md border border-[#1B4B8A] text-sm font-semibold text-[#C6E8FF] hover:text-white hover:bg-[#071D3F] transition-colors cursor-pointer"
              >
                {copy.common.cancel}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-md sys-btn-primary text-sm font-extrabold cursor-pointer"
              >
                {copy.common.save}
              </button>
            </div>
          </form>
        </SystemWindowFrame>
      </div>
    </div>
  );
}
