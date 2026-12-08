import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  Coins,
  Crown,
  Flame,
  Ghost,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { ATTRIBUTE_META } from '../lib/progression';
import {
  formatRemainingTime,
  ICONIC_SHADOW_NAMES,
  isIsoActive,
  SHADOW_GRADES,
} from '../lib/systemMechanics';
import type { AttributeKey, ShadowSoldier } from '../types/system';

const ATTR_KEYS: AttributeKey[] = ['physical', 'discipline', 'skills', 'academic', 'perception'];

export function ShadowArmyView() {
  const {
    state,
    extractShadow,
    upgradeShadow,
    renameShadow,
    dismissShadow,
    activateSkill,
  } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [ariseOpen, setAriseOpen] = useState(false);
  const [shadowName, setShadowName] = useState(lang === 'ar' ? 'إيغريس' : 'Igris');
  const [originTitle, setOriginTitle] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<AttributeKey>('discipline');
  const [selectedQuestId, setSelectedQuestId] = useState<string | undefined>(undefined);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const eligibleQuests = useMemo(
    () =>
      state.quests.filter(
        (q) =>
          q.status === 'completed' &&
          !q.shadowExtracted &&
          (q.difficulty === 'boss' || q.difficulty === 'hard' || q.difficulty === 'medium')
      ),
    [state.quests]
  );

  const monarchsDomainActive = isIsoActive(state.activeBuffs.monarchsDomainUntil);
  const domainUnlocked = state.skills.unlockedActiveSkills.includes('monarchs_domain');
  const domainOnCd = isIsoActive(state.skills.cooldownUntil.monarchs_domain);

  const totalBaseBonus = useMemo(() => {
    const raw = state.shadows.reduce((acc, s) => acc + (SHADOW_GRADES[s.grade]?.xpBonusPercent ?? 2), 0);
    return Math.min(35, raw);
  }, [state.shadows]);

  const effectiveBonus = monarchsDomainActive ? totalBaseBonus * 2 : totalBaseBonus;

  const openCustomArise = () => {
    const usedNames = new Set(state.shadows.map((s) => s.name.toLowerCase()));
    const suggested =
      ICONIC_SHADOW_NAMES.find(
        (n) => !usedNames.has(n.ar.toLowerCase()) && !usedNames.has(n.en.toLowerCase())
      ) ?? ICONIC_SHADOW_NAMES[0];
    setShadowName(lang === 'ar' ? suggested.ar : suggested.en);
    setOriginTitle('');
    setSelectedCategory('discipline');
    setSelectedQuestId(undefined);
    setAriseOpen(true);
  };

  const openQuestArise = (questId: string, title: string, category: AttributeKey) => {
    const usedNames = new Set(state.shadows.map((s) => s.name.toLowerCase()));
    const suggested =
      ICONIC_SHADOW_NAMES.find(
        (n) => !usedNames.has(n.ar.toLowerCase()) && !usedNames.has(n.en.toLowerCase())
      ) ?? ICONIC_SHADOW_NAMES[0];
    setShadowName(lang === 'ar' ? suggested.ar : suggested.en);
    setOriginTitle(title);
    setSelectedCategory(category);
    setSelectedQuestId(questId);
    setAriseOpen(true);
  };

  const handleExtractSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shadowName.trim() || !originTitle.trim()) return;
    const created = extractShadow({
      name: shadowName,
      originTitle,
      category: selectedCategory,
      questId: selectedQuestId,
    });
    setAriseOpen(false);
    setFeedback(
      lang === 'ar'
        ? `«انهض!» — انضم [${created.name}] رسميًا إلى مخزن الظلال.`
        : `"ARISE!" — [${created.name}] has joined your Shadow Storage.`
    );
    window.setTimeout(() => setFeedback(null), 4500);
  };

  const handleUpgrade = (soldier: ShadowSoldier) => {
    const ok = upgradeShadow(soldier.id);
    if (ok) {
      setFeedback(
        lang === 'ar'
          ? `تمت ترقية الظل [${soldier.name}] بنجاح!`
          : `Shadow [${soldier.name}] promoted to the next grade!`
      );
      window.setTimeout(() => setFeedback(null), 4000);
    }
  };

  const handleTriggerDomain = () => {
    const res = activateSkill('monarchs_domain');
    setFeedback(lang === 'ar' ? res.messageAr : res.messageEn);
    window.setTimeout(() => setFeedback(null), 4500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-[#F4FBFF] sys-text-glow">
            {lang === 'ar' ? 'جيش الظلال — استخراج الظلال (ARISE)' : 'Shadow Army — ARISE'}
          </h2>
          <p className="text-sm text-[#8CC2E8] max-w-2xl leading-relaxed">
            {lang === 'ar'
              ? 'حوّل إنجازاتك الكبرى والعادات السيئة التي هزمتها إلى جنود ظل دائمين يمنحونك مضاعف خبرة حقيقيًا.'
              : 'Extract shadows from conquered Boss quests, major wins, or broken bad habits to earn permanent passive XP buffs.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openCustomArise}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xs bg-[#7C3AED] hover:bg-[#8B5CF6] text-white text-xs font-extrabold whitespace-nowrap shrink-0 self-start shadow-[0_0_24px_-4px_rgba(139,92,246,0.75)] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'ar' ? 'انهض — استخراج ظل جديد' : 'ARISE — Extract Shadow'}</span>
        </button>
      </div>

      {/* Army Summary HUD */}
      <section className="sys-panel rounded-xs p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-6 flex-wrap tabular-nums">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xs bg-[#1E103A] border border-[#A78BFA]/55 flex items-center justify-center shrink-0">
              <Ghost className="w-5 h-5 text-[#C084FC]" />
            </div>
            <div>
              <p className="text-xs text-[#9BC6E8]">
                {lang === 'ar' ? 'جنود الظل في المخزن' : 'Shadow Storage'}
              </p>
              <p className="text-2xl font-black font-mono text-[#F4FBFF]">
                {state.shadows.length}
              </p>
            </div>
          </div>

          <div className="w-px h-10 bg-[#9BE7FF]/20 hidden sm:block" aria-hidden="true" />

          <div>
            <p className="text-xs text-[#9BC6E8]">
              {lang === 'ar' ? 'باف الجيش النشط' : 'Active Army Buff'}
            </p>
            <p className="text-2xl font-black font-mono text-[#C084FC]">
              +{effectiveBonus}% XP
              {monarchsDomainActive && (
                <span className="text-xs font-sans font-bold text-[#4ADE80] ms-2">
                  ({lang === 'ar' ? 'نطاق العاهل ×2' : 'Domain 2x'} ·{' '}
                  {formatRemainingTime(state.activeBuffs.monarchsDomainUntil, lang)})
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {domainUnlocked && (
            <button
              type="button"
              disabled={domainOnCd || monarchsDomainActive || state.shadows.length === 0}
              onClick={handleTriggerDomain}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xs text-xs font-extrabold whitespace-nowrap transition-colors ${
                domainOnCd || monarchsDomainActive || state.shadows.length === 0
                  ? 'bg-[#081327] border border-[#233E68] text-[#6488B5] cursor-not-allowed'
                  : 'bg-[#2E1065] hover:bg-[#4C1D95] border border-[#C084FC]/60 text-[#F3E8FF] cursor-pointer'
              }`}
            >
              <Crown className="w-3.5 h-3.5 text-[#C084FC]" />
              <span>
                {monarchsDomainActive
                  ? lang === 'ar'
                    ? 'نطاق العاهل نشط الآن'
                    : 'Monarch’s Domain Active'
                  : domainOnCd
                    ? `${lang === 'ar' ? 'انتظار' : 'Cooldown'}: ${formatRemainingTime(state.skills.cooldownUntil.monarchs_domain, lang)}`
                    : lang === 'ar'
                      ? 'تفعيل نطاق العاهل (×2)'
                      : 'Unleash Monarch’s Domain (2x)'}
              </span>
            </button>
          )}
        </div>
      </section>

      {feedback && (
        <div className="p-4 rounded-xs bg-[#190D33] border border-[#C084FC]/55 text-sm font-semibold text-[#E9D5FF] flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-[#C084FC] shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* ARISE Extraction Form */}
      {ariseOpen && (
        <section className="sys-panel rounded-xs p-6 space-y-4 border-[#A78BFA]/55">
          <div className="flex items-center justify-between pb-3 border-b border-[#A78BFA]/25">
            <h3 className="text-base font-extrabold text-[#E9D5FF] flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#C084FC]" />
              <span>
                {lang === 'ar'
                  ? 'استخراج ظل جديد — انطق «انهض» (ARISE)'
                  : 'Shadow Extraction — Speak "ARISE"'}
              </span>
            </h3>
            <button
              type="button"
              onClick={() => setAriseOpen(false)}
              aria-label={copy.common.close}
              className="p-1 text-[#8CC2E8] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleExtractSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4 space-y-1.5">
                <label htmlFor="sh-name" className="block text-xs font-semibold text-[#D6F2FF]">
                  {lang === 'ar' ? 'اسم جندي الظل' : 'Shadow Soldier Name'}
                </label>
                <input
                  id="sh-name"
                  type="text"
                  required
                  maxLength={40}
                  value={shadowName}
                  onChange={(e) => setShadowName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#A78BFA]/45 text-sm text-white focus:outline-none focus:border-[#C084FC]"
                />
              </div>

              <div className="md:col-span-5 space-y-1.5">
                <label htmlFor="sh-origin" className="block text-xs font-semibold text-[#D6F2FF]">
                  {lang === 'ar'
                    ? 'الإنجاز أو العادة السيئة التي هزمتها'
                    : 'Conquered Boss Quest or Broken Bad Habit'}
                </label>
                <input
                  id="sh-origin"
                  type="text"
                  required
                  maxLength={120}
                  value={originTitle}
                  onChange={(e) => setOriginTitle(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'مثال: 7 أيام بدون سهر / إنهاء مشروع التخرج'
                      : 'e.g. 7 days zero doomscrolling / Shipped capstone project'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#C084FC]"
                />
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label htmlFor="sh-cat" className="block text-xs font-semibold text-[#D6F2FF]">
                  {lang === 'ar' ? 'فئة التعزيز' : 'Attribute Affinity'}
                </label>
                <select
                  id="sh-cat"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as AttributeKey)}
                  className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#1B4B8A] text-sm text-white focus:outline-none focus:border-[#C084FC]"
                >
                  {ATTR_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {copy.attributes[k]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Iconic Quick-Name Suggestions */}
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-[#8CC2E8]">
                {lang === 'ar' ? 'أسماء أيقونية:' : 'Iconic names:'}
              </span>
              {ICONIC_SHADOW_NAMES.map((preset) => {
                const label = lang === 'ar' ? preset.ar : preset.en;
                return (
                  <button
                    key={preset.en}
                    type="button"
                    onClick={() => setShadowName(label)}
                    className="px-2.5 py-1 rounded-xs bg-[#091732] hover:bg-[#1E103A] border border-[#A78BFA]/35 text-[#D8B4FE] transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAriseOpen(false)}
                className="px-4 py-2 rounded-xs border border-[#1B4B8A] text-xs font-semibold text-[#C6E8FF] hover:text-white cursor-pointer"
              >
                {copy.common.cancel}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xs bg-[#7C3AED] hover:bg-[#8B5CF6] text-white text-xs font-extrabold cursor-pointer"
              >
                {lang === 'ar' ? 'انهض — ARISE' : 'ARISE — Extract'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Completed Quests Ready for Shadow Extraction */}
      {eligibleQuests.length > 0 && (
        <section className="sys-panel rounded-xs p-5 space-y-3.5">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#9BE7FF]/20">
            <h3 className="text-sm font-extrabold text-[#E9D5FF]">
              {lang === 'ar'
                ? 'إنجازات مكتملة جاهزة لاستخراج الظل'
                : 'Completed Missions Ready for Shadow Extraction'}
            </h3>
            <span className="font-mono text-xs text-[#C084FC] tabular-nums">
              {eligibleQuests.length}
            </span>
          </div>
          <div className="divide-y divide-[#9BE7FF]/15">
            {eligibleQuests.slice(0, 5).map((q) => (
              <div
                key={q.id}
                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#F4FBFF] truncate">{q.title}</p>
                  <p className="text-xs text-[#8CC2E8]">
                    <span style={{ color: ATTRIBUTE_META[q.category].color }}>
                      {copy.attributes[q.category]}
                    </span>{' '}
                    · {copy.difficulties[q.difficulty]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openQuestArise(q.id, q.title, q.category)}
                  className="px-3.5 py-1.5 rounded-xs bg-[#2E1065] hover:bg-[#4C1D95] border border-[#C084FC]/55 text-xs font-extrabold text-[#F3E8FF] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {lang === 'ar' ? 'استخراج الظل (ARISE)' : 'Extract Shadow (ARISE)'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Shadow Soldiers Roster */}
      {state.shadows.length === 0 ? (
        <div className="sys-panel rounded-xs p-10 text-center space-y-4">
          <Ghost className="w-10 h-10 text-[#A78BFA]/70 mx-auto" />
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-base font-extrabold text-[#F4FBFF]">
              {lang === 'ar' ? 'مخزن الظلال فارغ حاليًا' : 'Shadow Storage is Empty'}
            </h3>
            <p className="text-sm text-[#8CC2E8] leading-relaxed">
              {lang === 'ar'
                ? 'أنهِ مهمة صعبة أو زعيمًا أو تغلب على عادة سيئة ثم اضغط «انهض» لتجنيد أول جندي ظل في جيشك.'
                : 'Defeat a Hard/Boss quest or overcome a tough habit, then click ARISE to recruit your first Shadow Soldier.'}
            </p>
          </div>
          <button
            type="button"
            onClick={openCustomArise}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xs bg-[#7C3AED] hover:bg-[#8B5CF6] text-white text-xs font-extrabold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'تجنيد أول جندي ظل' : 'Extract First Shadow'}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {state.shadows.map((soldier) => {
            const gDef = SHADOW_GRADES[soldier.grade];
            const attrColor = ATTRIBUTE_META[soldier.category]?.color ?? '#A78BFA';
            const canUpgrade =
              gDef.nextGrade !== null &&
              gDef.upgradeCostGold !== null &&
              state.player.gold >= gDef.upgradeCostGold;
            const isEditing = editingId === soldier.id;

            return (
              <div
                key={soldier.id}
                className="sys-panel rounded-xs p-5 flex flex-col justify-between gap-4"
                style={{ borderColor: `${gDef.color}55` }}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingName}
                            maxLength={40}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="w-full px-2.5 py-1 rounded-xs bg-[#030B1B] border border-[#C084FC] text-sm text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              renameShadow(soldier.id, editingName);
                              setEditingId(null);
                            }}
                            aria-label={copy.common.save}
                            className="p-1.5 text-[#4ADE80] hover:text-white cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <h3
                          className="text-lg font-extrabold truncate"
                          style={{ color: gDef.color }}
                        >
                          {soldier.name}
                        </h3>
                      )}
                      <div className="flex items-center gap-2 text-xs text-[#9CCAF0] mt-0.5 flex-wrap tabular-nums">
                        <span style={{ color: gDef.color }} className="font-semibold">
                          {lang === 'ar' ? gDef.labelAr : gDef.labelEn}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: attrColor }}>{copy.attributes[soldier.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-bold text-[#4ADE80]">
                          +{gDef.xpBonusPercent * (monarchsDomainActive ? 2 : 1)}% XP
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(soldier.id);
                          setEditingName(soldier.name);
                        }}
                        aria-label={copy.common.edit}
                        className="p-1.5 text-[#7EA8D6] hover:text-white cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissShadow(soldier.id)}
                        aria-label={copy.common.delete}
                        className="p-1.5 text-[#7EA8D6] hover:text-[#FB7185] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-[#8CC2E8] leading-relaxed">
                    {lang === 'ar' ? 'الأصل:' : 'Origin:'}{' '}
                    <span className="text-[#E8FAFF]">{soldier.originTitle}</span>
                  </p>
                </div>

                <div className="pt-3 border-t border-[#9BE7FF]/15">
                  {gDef.nextGrade && gDef.upgradeCostGold !== null ? (
                    <button
                      type="button"
                      disabled={!canUpgrade}
                      onClick={() => handleUpgrade(soldier)}
                      className={`w-full py-2 px-3 rounded-xs text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                        canUpgrade
                          ? 'bg-[#2E1065] hover:bg-[#4C1D95] border border-[#C084FC]/60 text-[#F3E8FF] cursor-pointer'
                          : 'bg-[#041022] border border-[#1B3E70] text-[#5B7FA8] cursor-not-allowed'
                      }`}
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar'
                          ? `ترقية إلى ${SHADOW_GRADES[gDef.nextGrade].labelAr}`
                          : `Promote to ${SHADOW_GRADES[gDef.nextGrade].labelEn}`}
                      </span>
                      <span className="font-mono text-[#FBBF24] inline-flex items-center gap-0.5 tabular-nums">
                        · {gDef.upgradeCostGold} <Coins className="w-3 h-3" />
                      </span>
                    </button>
                  ) : (
                    <p className="text-center text-xs font-extrabold text-[#4ADE80]">
                      {lang === 'ar' ? 'أعلى رتبة ظل — مارشال' : 'Max Shadow Grade — Marshal'}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
