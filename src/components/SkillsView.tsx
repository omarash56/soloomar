import React, { useState } from 'react';
import {
  CheckCircle2,
  EyeOff,
  Gem,
  HelpCircle,
  Lock,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import {
  computePassiveSkillLevel,
  formatRemainingTime,
  HIDDEN_QUESTS,
  isIsoActive,
  SKILL_DEFS,
} from '../lib/systemMechanics';
import type { SkillId } from '../types/system';

export function SkillsView() {
  const { state, shatterRuneStone, activateSkill } = useSystem();
  const lang = state.player.language;

  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const runeCount = state.inventory.rune_stone ?? 0;
  const activeSkills = SKILL_DEFS.filter((s) => s.kind === 'active');
  const passiveSkills = SKILL_DEFS.filter((s) => s.kind === 'passive');

  const showFeedback = (ok: boolean, text: string) => {
    setBanner({ ok, text });
    window.setTimeout(() => setBanner(null), 5000);
  };

  const handleShatter = (targetId?: SkillId) => {
    const res = shatterRuneStone(targetId);
    showFeedback(res.ok, lang === 'ar' ? res.messageAr : res.messageEn);
  };

  const handleActivate = (skillId: SkillId) => {
    const res = activateSkill(skillId);
    showFeedback(res.ok, lang === 'ar' ? res.messageAr : res.messageEn);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-[#F4FBFF] sys-text-glow">
            {lang === 'ar' ? 'المهارات، أحجار الرون والمهام السرية' : 'Skills, Rune Stones & Hidden Quests'}
          </h2>
          <p className="text-sm text-[#8CC2E8] max-w-2xl leading-relaxed">
            {lang === 'ar'
              ? 'تتطور مهاراتك الكامنة تلقائيًا مع التزامك، وحطّم أحجار الرون لفتح المهارات النشطة الخاصة بالنظام.'
              : 'Passive skills level up from real execution. Shatter Rune Stones to unlock Active System Skills and uncover Hidden Quests.'}
          </p>
        </div>

        {/* Rune Stone Chamber Action */}
        <div className="flex items-center gap-3 shrink-0 self-start">
          <div className="px-3.5 py-2 rounded-xs bg-[#061836] border border-[#60A5FA]/45 text-xs font-mono text-[#93C5FD] tabular-nums">
            {lang === 'ar' ? 'أحجار الرون:' : 'Rune Stones:'}{' '}
            <strong className="text-white text-sm">{runeCount}</strong>
          </div>
          <button
            type="button"
            disabled={runeCount <= 0}
            onClick={() => handleShatter()}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xs text-xs font-extrabold whitespace-nowrap transition-colors ${
              runeCount > 0
                ? 'sys-btn-primary cursor-pointer'
                : 'bg-[#041022] border border-[#1B3E70] text-[#5B7FA8] cursor-not-allowed'
            }`}
          >
            <Gem className="w-4 h-4" />
            <span>{lang === 'ar' ? 'تحطيم حجر رون عشوائي' : 'Shatter Rune Stone'}</span>
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`p-4 rounded-xs border text-sm font-semibold flex items-center gap-2.5 ${
            banner.ok
              ? 'bg-[#041F1B] border-[#4ADE80]/55 text-[#86EFAC]'
              : 'bg-[#2B0C14] border-[#FB7185]/55 text-[#FECDD3]'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{banner.text}</span>
        </div>
      )}

      {/* Active Skills Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#F4FBFF] flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#38D4FF]" />
            <span>{lang === 'ar' ? 'المهارات النشطة (Active Skills)' : 'Active Skills'}</span>
          </h3>
          <span className="font-mono text-xs text-[#7EA8D6] tabular-nums">
            {state.skills.unlockedActiveSkills.length} / {activeSkills.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeSkills.map((skill) => {
            const unlocked = state.skills.unlockedActiveSkills.includes(skill.id);
            const cdIso = state.skills.cooldownUntil[skill.id];
            const onCooldown = isIsoActive(cdIso);
            const remaining = formatRemainingTime(cdIso, lang);

            return (
              <div
                key={skill.id}
                className="sys-panel rounded-xs p-5 flex flex-col justify-between gap-4"
                style={{
                  borderColor: unlocked ? `${skill.accentColor}55` : undefined,
                  opacity: unlocked ? 1 : 0.8,
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4
                      className="text-base font-extrabold"
                      style={{ color: unlocked ? skill.accentColor : '#8CC2E8' }}
                    >
                      {lang === 'ar' ? skill.nameAr : skill.nameEn}
                    </h4>
                    {!unlocked && <Lock className="w-4 h-4 text-[#567AA5] shrink-0" />}
                  </div>
                  <p className="text-xs text-[#C6E8FF] leading-relaxed">
                    {lang === 'ar' ? skill.descAr : skill.descEn}
                  </p>
                  <p className="text-xs font-mono text-[#7EA8D6] tabular-nums">
                    {lang === 'ar' ? skill.effectPerLevelAr : skill.effectPerLevelEn}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#9BE7FF]/15 flex items-center justify-between gap-3">
                  {unlocked ? (
                    <button
                      type="button"
                      disabled={onCooldown}
                      onClick={() => handleActivate(skill.id)}
                      className={`w-full py-2.5 px-4 rounded-xs text-xs font-extrabold whitespace-nowrap transition-colors ${
                        onCooldown
                          ? 'bg-[#041022] border border-[#1B3E70] text-[#6488B5] cursor-not-allowed'
                          : 'sys-btn-primary cursor-pointer'
                      }`}
                    >
                      {onCooldown
                        ? `${lang === 'ar' ? 'فترة انتظار:' : 'Cooldown:'} ${remaining}`
                        : lang === 'ar'
                          ? 'تفعيل المهارة الآن'
                          : 'Activate Skill'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={runeCount <= 0}
                      onClick={() => handleShatter(skill.id)}
                      className={`w-full py-2.5 px-4 rounded-xs text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                        runeCount > 0
                          ? 'bg-[#09214A] hover:bg-[#103674] border border-[#60A5FA]/55 text-[#DBEAFE] cursor-pointer'
                          : 'bg-[#041022] border border-[#1B3E70] text-[#5B7FA8] cursor-not-allowed'
                      }`}
                    >
                      <Gem className="w-3.5 h-3.5" />
                      <span>
                        {runeCount > 0
                          ? lang === 'ar'
                            ? 'فتح هذه المهارة بحجر رون (1)'
                            : 'Unlock with Rune Stone (1)'
                          : lang === 'ar'
                            ? 'يتطلب حجر رون واحد'
                            : 'Requires 1 Rune Stone'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Passive Skills Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#F4FBFF]">
            {lang === 'ar' ? 'المهارات الكامنة (Passive Skills)' : 'Passive Skills'}
          </h3>
          <span className="text-xs text-[#8CC2E8]">
            {lang === 'ar' ? 'تتطور تلقائيًا مع التزامك' : 'Auto-levels with consistency'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {passiveSkills.map((skill) => {
            const level = computePassiveSkillLevel(skill.id, state);
            const pct = Math.min(100, Math.round((level / 10) * 100));

            return (
              <div
                key={skill.id}
                className="sys-panel rounded-xs p-5 space-y-3"
                style={{ borderColor: `${skill.accentColor}40` }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-extrabold text-[#F4FBFF]">
                    {lang === 'ar' ? skill.nameAr : skill.nameEn}
                  </h4>
                  <span
                    className="font-mono text-sm font-extrabold tabular-nums"
                    style={{ color: skill.accentColor }}
                  >
                    Lv. {level} / 10
                  </span>
                </div>

                <p className="text-xs text-[#9CCAF0] leading-relaxed">
                  {lang === 'ar' ? skill.descAr : skill.descEn}
                </p>

                <div className="h-1.5 w-full rounded-full bg-[#072149]/80 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: skill.accentColor }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <span className="font-mono text-[#4ADE80] tabular-nums">
                    {lang === 'ar' ? skill.effectPerLevelAr : skill.effectPerLevelEn}
                  </span>
                  {level < 10 && runeCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleShatter(skill.id)}
                      className="text-xs font-bold text-[#60A5FA] hover:text-white underline-offset-4 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {lang === 'ar' ? 'ترقية (+1) بحجر رون' : 'Upgrade (+1) w/ Rune'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* #6 Hidden Quests Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#F4FBFF] flex items-center gap-2">
            <EyeOff className="w-5 h-5 text-[#FBBF24]" />
            <span>{lang === 'ar' ? 'المهام السرية (Hidden Quests)' : 'Hidden Quests'}</span>
          </h3>
          <span className="font-mono text-xs text-[#FBBF24] tabular-nums">
            {state.unlockedHiddenQuestIds.length} / {HIDDEN_QUESTS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {HIDDEN_QUESTS.map((hq) => {
            const discovered = state.unlockedHiddenQuestIds.includes(hq.id);
            return (
              <div
                key={hq.id}
                className="sys-panel rounded-xs p-5 space-y-2.5"
                style={{
                  borderColor: discovered ? 'rgba(251, 191, 36, 0.55)' : undefined,
                  opacity: discovered ? 1 : 0.72,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h4
                    className={`text-sm font-extrabold ${
                      discovered ? 'text-[#FDE68A]' : 'text-[#7EA8D6] font-mono'
                    }`}
                  >
                    {discovered
                      ? lang === 'ar'
                        ? hq.nameAr
                        : hq.nameEn
                      : '[ ??? ]'}
                  </h4>
                  {discovered ? (
                    <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
                  ) : (
                    <HelpCircle className="w-4 h-4 text-[#567AA5] shrink-0" />
                  )}
                </div>

                <p className="text-xs text-[#9CCAF0] leading-relaxed">
                  {discovered
                    ? lang === 'ar'
                      ? hq.descAr
                      : hq.descEn
                    : lang === 'ar'
                      ? `تلميح: ${hq.hintAr}`
                      : `Hint: ${hq.hintEn}`}
                </p>

                <div className="pt-2 border-t border-[#9BE7FF]/12 flex items-center gap-2 text-xs font-mono text-[#7EA8D6] tabular-nums">
                  <span className="text-[#38D4FF]">+{hq.xpReward} XP</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#FBBF24]">+{hq.goldReward} G</span>
                  {hq.grantsBlessedBox && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#4ADE80]">
                        {lang === 'ar' ? '+ صندوق مبارك' : '+ Blessed Box'}
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
