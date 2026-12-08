import React, { useMemo, useState } from 'react';
import {
  Box,
  CheckCircle2,
  Coins,
  Coffee,
  FlaskConical,
  Gamepad2,
  Gem,
  Gift,
  History,
  Package,
  Pencil,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import {
  formatRemainingTime,
  isIsoActive,
  SYSTEM_SHOP_ITEMS,
} from '../lib/systemMechanics';
import type { InventoryItemId, RandomBoxOutcome, RealWorldReward } from '../types/system';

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

const SYSTEM_ITEM_ICON: Record<
  InventoryItemId,
  React.ComponentType<{ className?: string; style?: React.CSSProperties }>
> = {
  random_box: Box,
  blessed_box: Gift,
  xp_potion: FlaskConical,
  gold_elixir: Coins,
  status_recovery: ShieldCheck,
  rune_stone: Gem,
};

export function RewardShopView() {
  const {
    state,
    addReward,
    updateReward,
    deleteReward,
    redeemReward,
    buySystemItem,
    useInventoryItem,
  } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [activeTab, setActiveTab] = useState<'system' | 'realworld'>('system');
  const [filterCat, setFilterCat] = useState<'all' | RealWorldReward['category']>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [costGold, setCostGold] = useState(150);
  const [category, setCategory] = useState<RealWorldReward['category']>('leisure');
  const [notice, setNotice] = useState<{
    text: string;
    tone: 'ok' | 'loot' | 'warn';
    outcome?: RandomBoxOutcome;
  } | null>(null);

  const filteredRewards = useMemo(() => {
    if (filterCat === 'all') return state.rewards;
    return state.rewards.filter((r) => r.category === filterCat);
  }, [state.rewards, filterCat]);

  const totalInventoryItems = useMemo(
    () => Object.values(state.inventory).reduce((sum, n) => sum + (n || 0), 0),
    [state.inventory]
  );

  const unopenedBoxes = (state.inventory.random_box ?? 0) + (state.inventory.blessed_box ?? 0);

  const xpPotionActive = isIsoActive(state.activeBuffs.xpBoostUntil);
  const goldElixirActive = isIsoActive(state.activeBuffs.goldBoostUntil);
  const monarchsActive = isIsoActive(state.activeBuffs.monarchsDomainUntil);

  const showNotice = (text: string, tone: 'ok' | 'loot' | 'warn', outcome?: RandomBoxOutcome) => {
    setNotice({ text, tone, outcome });
  };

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
      showNotice(`${reward.title} — ${copy.shop.redeemedToast}`, 'ok');
    }
  };

  const handleBuySystemItem = (itemId: InventoryItemId) => {
    const def = SYSTEM_SHOP_ITEMS.find((i) => i.id === itemId);
    if (!def) return;
    const ok = buySystemItem(itemId);
    if (ok) {
      showNotice(
        lang === 'ar'
          ? `تم شراء [${def.nameAr}] وإضافته إلى المخزون.`
          : `Purchased [${def.nameEn}] and stored in Inventory.`,
        'ok'
      );
    } else {
      showNotice(
        lang === 'ar' ? 'رصيد الذهب غير كافٍ للشراء.' : 'Not enough Gold for this item.',
        'warn'
      );
    }
  };

  const handleUseItem = (itemId: InventoryItemId) => {
    const res = useInventoryItem(itemId);
    if (res.ok) {
      showNotice(
        lang === 'ar' ? res.messageAr : res.messageEn,
        res.outcome ? 'loot' : 'ok',
        res.outcome
      );
    } else {
      showNotice(lang === 'ar' ? res.messageAr : res.messageEn, 'warn');
    }
  };

  const getUseActionLabel = (itemId: InventoryItemId): string => {
    if (itemId === 'random_box' || itemId === 'blessed_box') {
      return lang === 'ar' ? 'فتح الصندوق' : 'Open Box';
    }
    if (itemId === 'rune_stone') {
      return lang === 'ar' ? 'تحطيم الحجر' : 'Shatter Rune';
    }
    return lang === 'ar' ? 'استخدام الآن' : 'Use Now';
  };

  return (
    <div className="space-y-6">
      {/* Header + Segmented Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-[#F4FBFF] sys-text-glow">
            {lang === 'ar' ? 'متجر النظام والمخزون' : 'System Shop & Inventory'}
          </h2>
          <p className="text-sm text-[#8CC2E8] max-w-2xl leading-relaxed">
            {lang === 'ar'
              ? 'اشترِ الجرعات، الصناديق العشوائية، وأحجار الرون — أو استبدل ذهبك بمكافآت العالم الواقعي.'
              : 'Purchase potions, Random Boxes, and Rune Stones — or redeem Gold for real-world rewards.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <div className="inline-flex items-center p-1 rounded-md bg-[#041430] border border-[#1B4B8A]">
            <button
              type="button"
              onClick={() => setActiveTab('system')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'system'
                  ? 'bg-[#00A3FF]/25 text-[#F4FBFF] border border-[#38D4FF]/50'
                  : 'text-[#8CC2E8] hover:text-white border border-transparent'
              }`}
            >
              <Package className="w-3.5 h-3.5 text-[#38D4FF]" />
              <span>
                {lang === 'ar' ? 'متجر النظام والمخزون' : 'System & Inventory'}
                {unopenedBoxes > 0 ? ` (${unopenedBoxes})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('realworld')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'realworld'
                  ? 'bg-[#00A3FF]/25 text-[#F4FBFF] border border-[#38D4FF]/50'
                  : 'text-[#8CC2E8] hover:text-white border border-transparent'
              }`}
            >
              <Store className="w-3.5 h-3.5 text-[#FBBF24]" />
              <span>{lang === 'ar' ? 'مكافآت الواقع' : 'Real-World Rewards'}</span>
            </button>
          </div>

          {activeTab === 'realworld' && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xs sys-btn-primary text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.shop.addRewardBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Gold Balance & Active Buffs HUD */}
      <section className="sys-panel rounded-xs p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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

        <div className="space-y-1.5 text-xs text-[#8AB3D8] lg:text-end">
          <div className="flex items-center lg:justify-end gap-2 flex-wrap font-mono tabular-nums">
            <span>
              {lang === 'ar' ? 'المخزون:' : 'Inventory:'}{' '}
              <strong className="text-[#F4FBFF]">{totalInventoryItems}</strong>
            </span>
            {xpPotionActive && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#38D4FF] font-semibold">
                  XP +50% ({formatRemainingTime(state.activeBuffs.xpBoostUntil, lang)})
                </span>
              </>
            )}
            {goldElixirActive && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#FBBF24] font-semibold">
                  Gold +50% ({formatRemainingTime(state.activeBuffs.goldBoostUntil, lang)})
                </span>
              </>
            )}
            {monarchsActive && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#A78BFA] font-semibold">
                  {lang === 'ar' ? 'نطاق الملك 2x' : "Monarch's Domain 2x"} (
                  {formatRemainingTime(state.activeBuffs.monarchsDomainUntil, lang)})
                </span>
              </>
            )}
          </div>
          <p className="max-w-md leading-relaxed">{copy.shop.earnHint}</p>
        </div>
      </section>

      {/* Loot Reveal / Action Notice Banner */}
      {notice && (
        <div
          className={`p-4 rounded-xs border flex items-start justify-between gap-3 text-sm ${
            notice.tone === 'loot'
              ? 'bg-[#120E28] border-[#A78BFA]/70 text-[#E9D5FF] shadow-[0_0_24px_-6px_rgba(167,139,250,0.6)]'
              : notice.tone === 'warn'
                ? 'bg-[#280D16] border-[#FB7185]/60 text-[#FECDD3]'
                : 'bg-[#041F1B] border-[#4ADE80]/55 text-[#86EFAC]'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {notice.tone === 'loot' ? (
              <Sparkles className="w-5 h-5 text-[#FBBF24] shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              {notice.outcome && (
                <p className="text-xs font-mono uppercase tracking-widest text-[#FBBF24]">
                  {lang === 'ar' ? '[ تم فتح الصندوق بنجاح ]' : '[ SYSTEM LOOT ACQUIRED ]'}
                </p>
              )}
              <p className="font-semibold">{notice.text}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label={copy.common.close}
            className="p-1 opacity-75 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: SYSTEM SHOP & INVENTORY (#4) */}
      {activeTab === 'system' ? (
        <div className="space-y-6">
          {/* Player Inventory Grid */}
          <section className="sys-panel rounded-xs p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#9BE7FF]/20">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#38D4FF]" />
                <h3 className="text-base font-extrabold text-[#F4FBFF]">
                  {lang === 'ar' ? 'مخزون اللاعب [ INVENTORY ]' : 'Player Inventory'}
                </h3>
              </div>
              <span className="font-mono text-xs text-[#8CC2E8] tabular-nums">
                {lang === 'ar' ? `إجمالي العناصر: ${totalInventoryItems}` : `Total: ${totalInventoryItems}`}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SYSTEM_SHOP_ITEMS.map((item) => {
                const Icon = SYSTEM_ITEM_ICON[item.id];
                const qty = state.inventory[item.id] ?? 0;

                return (
                  <div
                    key={item.id}
                    className="rounded-xs p-4 bg-[#030D20]/85 border flex flex-col justify-between gap-3.5 transition-colors"
                    style={{
                      borderColor: qty > 0 ? `${item.accentColor}66` : 'rgba(155,231,255,0.16)',
                      opacity: qty > 0 ? 1 : 0.68,
                    }}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" style={{ color: item.accentColor }} />
                          <h4 className="text-sm font-extrabold text-[#F4FBFF] truncate">
                            {lang === 'ar' ? item.nameAr : item.nameEn}
                          </h4>
                        </div>
                        <span
                          className="font-mono text-sm font-black tabular-nums shrink-0"
                          style={{ color: qty > 0 ? item.accentColor : '#6FA0CC' }}
                        >
                          ×{qty}
                        </span>
                      </div>
                      <p className="text-xs text-[#8CC2E8] leading-relaxed">
                        {lang === 'ar' ? item.descAr : item.descEn}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={qty <= 0}
                      onClick={() => handleUseItem(item.id)}
                      className={`w-full py-2 px-3 rounded-xs text-xs font-extrabold transition-all whitespace-nowrap ${
                        qty > 0
                          ? 'sys-btn-primary cursor-pointer'
                          : 'bg-[#041022] border border-[#1B3E70] text-[#5B7FA8] cursor-not-allowed'
                      }`}
                    >
                      {qty > 0
                        ? getUseActionLabel(item.id)
                        : lang === 'ar'
                          ? 'غير متوفر بالمخزون'
                          : 'Out of Stock'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* System Store Catalog */}
          <section className="sys-panel rounded-xs p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#9BE7FF]/20">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FBBF24]" />
                <h3 className="text-base font-extrabold text-[#F4FBFF]">
                  {lang === 'ar' ? 'متجر النظام [ SYSTEM STORE ]' : 'System Store'}
                </h3>
              </div>
              <span className="text-xs text-[#8CC2E8]">
                {lang === 'ar'
                  ? 'صناديق حظ وجرعات وأحجار رون'
                  : 'Boxes, Boost Potions & Rune Stones'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {SYSTEM_SHOP_ITEMS.map((item) => {
                const Icon = SYSTEM_ITEM_ICON[item.id];
                const canAfford = state.player.gold >= item.costGold;
                const owned = state.inventory[item.id] ?? 0;

                return (
                  <div
                    key={item.id}
                    className="rounded-xs p-5 bg-[#04122B]/80 border border-[#1B4B8A] hover:border-[#38D4FF]/60 transition-colors flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" style={{ color: item.accentColor }} />
                          <h4 className="text-sm font-extrabold text-[#F4FBFF] truncate">
                            {lang === 'ar' ? item.nameAr : item.nameEn}
                          </h4>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#FBBF24] tabular-nums shrink-0">
                          {item.costGold} {copy.shop.goldUnit}
                        </span>
                      </div>
                      <p className="text-xs text-[#9BC6E8] leading-relaxed">
                        {lang === 'ar' ? item.descAr : item.descEn}
                      </p>
                      <p className="text-[11px] font-mono text-[#6FA0CC] tabular-nums">
                        {lang === 'ar' ? `في مخزونك: ${owned}` : `Owned: ${owned}`}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleBuySystemItem(item.id)}
                      className={`w-full py-2.5 px-4 rounded-xs text-xs font-extrabold transition-all whitespace-nowrap ${
                        canAfford
                          ? 'bg-[#FBBF24] hover:bg-[#F59E0B] text-[#0A0802] shadow-[0_0_20px_-4px_rgba(251,191,36,0.55)] cursor-pointer'
                          : 'bg-[#041022] border border-[#1B3E70] text-[#5B7FA8] cursor-not-allowed'
                      }`}
                    >
                      {canAfford
                        ? `${lang === 'ar' ? 'شراء' : 'Buy'} (${item.costGold} ${copy.shop.goldUnit})`
                        : `${copy.shop.notEnoughGold} (${item.costGold - state.player.gold} ${copy.shop.goldUnit})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        /* TAB 2: REAL-WORLD REWARDS */
        <div className="space-y-6">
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
      )}
    </div>
  );
}
