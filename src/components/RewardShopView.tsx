import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Coffee,
  Gamepad2,
  Gift,
  History,
  Pencil,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import type { RealWorldReward } from '../types/system';

const REWARD_CATEGORIES: Array<RealWorldReward['category']> = [
  'leisure',
  'treat',
  'rest',
  'purchase',
];

const CATEGORY_ICON: Record<
  RealWorldReward['category'],
  React.ComponentType<{ className?: string }>
> = {
  leisure: Gamepad2,
  treat: Coffee,
  rest: Sparkles,
  purchase: ShoppingBag,
};

export function RewardShopView() {
  const { state, addReward, updateReward, deleteReward, redeemReward } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [filterCat, setFilterCat] = useState<'all' | RealWorldReward['category']>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [costGold, setCostGold] = useState(150);
  const [category, setCategory] = useState<RealWorldReward['category']>('leisure');
  const [redeemedToast, setRedeemedToast] = useState<string | null>(null);

  const filteredRewards = useMemo(() => {
    if (filterCat === 'all') return state.rewards;
    return state.rewards.filter((r) => r.category === filterCat);
  }, [state.rewards, filterCat]);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCostGold(150);
    setCategory('leisure');
    setFormOpen(true);
  };

  const openEdit = (reward: RealWorldReward) => {
    setEditingId(reward.id);
    setTitle(reward.title);
    setDescription(reward.description);
    setCostGold(reward.costGold);
    setCategory(reward.category);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingId) {
      updateReward(editingId, { title, description, costGold, category });
    } else {
      addReward({ title, description, costGold, category });
    }
    setFormOpen(false);
    setEditingId(null);
  };

  const handleRedeem = (reward: RealWorldReward) => {
    const ok = redeemReward(reward.id);
    if (ok) {
      setRedeemedToast(`${reward.title} — ${copy.shop.redeemedToast}`);
      window.setTimeout(() => setRedeemedToast(null), 4500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Gold Balance Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-[#F4FBFF] sys-text-glow">
            {copy.shop.title}
          </h2>
          <p className="text-sm text-[#8CC2E8] max-w-2xl leading-relaxed">
            {copy.shop.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xs sys-btn-primary text-xs font-extrabold whitespace-nowrap shrink-0 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{copy.shop.addRewardBtn}</span>
        </button>
      </div>

      {/* Gold Balance HUD */}
      <section className="sys-panel rounded-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xs bg-[#261D09] border border-[#FBBF24]/55 flex items-center justify-center shrink-0">
            <Coins className="w-6 h-6 text-[#FBBF24]" />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#9BC6E8]">{copy.shop.balanceLabel}</p>
            <p className="text-3xl font-black font-mono text-[#FBBF24] tabular-nums">
              {state.player.gold}{' '}
              <span className="text-sm font-sans font-bold text-[#FDE68A]">
                {copy.shop.goldUnit}
              </span>
            </p>
          </div>
        </div>
        <p className="text-xs text-[#8AB3D8] max-w-md leading-relaxed">{copy.shop.earnHint}</p>
      </section>

      {redeemedToast && (
        <div className="p-4 rounded-xs bg-[#041F1B] border border-[#4ADE80]/55 text-sm font-semibold text-[#86EFAC] flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
          <span>{redeemedToast}</span>
        </div>
      )}

      {/* Create / Edit Reward Inline Panel */}
      {formOpen && (
        <section className="sys-panel rounded-xs p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#F4FBFF]">{copy.shop.addRewardBtn}</h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label={copy.common.close}
              className="p-1.5 text-[#8AB3D8] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-6 space-y-1.5">
                <label htmlFor="rew-title" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.shop.fieldTitle}
                </label>
                <input
                  id="rew-title"
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={copy.shop.fieldTitlePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#5CE1FF]"
                />
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label htmlFor="rew-cost" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.shop.fieldCost}
                </label>
                <input
                  id="rew-cost"
                  type="number"
                  min={10}
                  max={100000}
                  step={10}
                  value={costGold}
                  onChange={(e) => setCostGold(Number(e.target.value) || 50)}
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm font-mono text-[#FBBF24] tabular-nums focus:outline-none focus:border-[#5CE1FF]"
                />
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label htmlFor="rew-cat" className="block text-xs font-semibold text-[#C6E8FF]">
                  {copy.shop.fieldCategory}
                </label>
                <select
                  id="rew-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as RealWorldReward['category'])}
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white focus:outline-none focus:border-[#5CE1FF]"
                >
                  {REWARD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {copy.shop.categories[c]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="rew-desc" className="block text-xs font-semibold text-[#C6E8FF]">
                {copy.shop.fieldDesc}
              </label>
              <input
                id="rew-desc"
                type="text"
                maxLength={220}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={copy.shop.fieldDescPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#5CE1FF]"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-xs border border-[#1B4B8A] text-xs font-semibold text-[#C6E8FF] hover:text-white cursor-pointer"
              >
                {copy.common.cancel}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xs sys-btn-primary text-xs font-extrabold cursor-pointer"
              >
                {copy.common.save}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Interactive Category Filter Bar */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => setFilterCat('all')}
          className={`px-3.5 py-2 rounded-xs text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
            filterCat === 'all'
              ? 'bg-[#00A8FF]/20 border-[#5CE1FF] text-white'
              : 'bg-[#030B1B]/70 border-[#9BE7FF]/20 text-[#8AB3D8] hover:text-white'
          }`}
        >
          {copy.common.all}
        </button>
        {REWARD_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilterCat(c)}
            className={`px-3.5 py-2 rounded-xs text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
              filterCat === c
                ? 'bg-[#00A8FF]/20 border-[#5CE1FF] text-white'
                : 'bg-[#030B1B]/70 border-[#9BE7FF]/20 text-[#8AB3D8] hover:text-white'
            }`}
          >
            {copy.shop.categories[c]}
          </button>
        ))}
      </div>

      {/* Rewards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredRewards.map((reward) => {
          const Icon = CATEGORY_ICON[reward.category] ?? Gift;
          const canAfford = state.player.gold >= reward.costGold;

          return (
            <div
              key={reward.id}
              className="sys-panel sys-panel-hover rounded-xs p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 text-[#FBBF24] shrink-0" />
                    <h3 className="text-base font-extrabold text-[#F4FBFF] truncate">
                      {reward.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(reward)}
                      aria-label={copy.common.edit}
                      className="p-1.5 text-[#7EA8D6] hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteReward(reward.id)}
                      aria-label={copy.common.delete}
                      className="p-1.5 text-[#7EA8D6] hover:text-[#FB7185] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {reward.description && (
                  <p className="text-xs text-[#9BC6E8] leading-relaxed">{reward.description}</p>
                )}

                <div className="flex items-center gap-2 text-xs text-[#8AB3D8] tabular-nums">
                  <span>{copy.shop.categories[reward.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-bold text-[#FBBF24]">
                    {reward.costGold} {copy.shop.goldUnit}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={!canAfford}
                onClick={() => handleRedeem(reward)}
                className={`w-full py-2.5 px-4 rounded-xs text-xs font-extrabold transition-all whitespace-nowrap ${
                  canAfford
                    ? 'bg-[#FBBF24] hover:bg-[#F59E0B] text-[#0A0802] shadow-[0_0_20px_-4px_rgba(251,191,36,0.65)] cursor-pointer'
                    : 'bg-[#041022] border border-[#1B3E70] text-[#5B7FA8] cursor-not-allowed'
                }`}
              >
                {canAfford
                  ? `${copy.shop.redeemBtn} (${reward.costGold} ${copy.shop.goldUnit})`
                  : `${copy.shop.notEnoughGold} (${reward.costGold - state.player.gold} ${copy.shop.goldUnit})`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Redemption History */}
      <section className="sys-panel rounded-xs p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#9BE7FF]/20">
          <h3 className="text-base font-extrabold text-[#F4FBFF] flex items-center gap-2">
            <History className="w-4 h-4 text-[#5CE1FF]" />
            <span>{copy.shop.historyTitle}</span>
          </h3>
          <span className="font-mono text-xs text-[#7EA8D6] tabular-nums">
            {state.rewardHistory.length}
          </span>
        </div>

        {state.rewardHistory.length === 0 ? (
          <p className="text-sm text-[#8AB3D8] py-3">{copy.shop.historyEmpty}</p>
        ) : (
          <div className="divide-y divide-[#9BE7FF]/15">
            {state.rewardHistory.slice(0, 15).map((entry) => (
              <div
                key={entry.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-sm tabular-nums"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#E8FAFF] truncate">{entry.rewardTitle}</p>
                  <p className="text-xs text-[#7EA8D6] font-mono">
                    {new Date(entry.redeemedAt).toLocaleDateString(
                      lang === 'ar' ? 'ar-EG' : 'en-US',
                      { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
                    )}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[#FBBF24] whitespace-nowrap shrink-0">
                  -{entry.costGold} {copy.shop.goldUnit}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
