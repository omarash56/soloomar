import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Crown, Eye, Ghost } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { ATTRIBUTE_META, getRankTier, getTitleById } from '../lib/progression';
import { ICONIC_SHADOW_NAMES, JOB_CLASSES } from '../lib/systemMechanics';
import { DAILY_SYSTEM_CHALLENGE_LIMIT } from '../lib/systemChallenges';
import { SystemHeaderBox, SystemWindowFrame } from './SystemFrame';

function TripleChevrons() {
  return (
    <div className="flex flex-col items-center -space-y-2.5 my-1 text-[#A6F0FF] sys-text-glow" aria-hidden="true">
      <ChevronDown className="w-5 h-5 opacity-60" />
      <ChevronDown className="w-5 h-5 opacity-85" />
      <ChevronDown className="w-5 h-5" />
    </div>
  );
}

export function CelebrationOverlay() {
  const {
    state,
    celebrationQueue,
    dismissCelebration,
    equipTitle,
    todayChallengeLog,
    respondToSystemChallenge,
    extractShadow,
  } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const current = celebrationQueue[0] ?? null;
  const [ariseName, setAriseName] = useState('');

  const incomingChallenge =
    current?.type === 'challenge_arrival' && current.challengeId
      ? todayChallengeLog.challenges.find((c) => c.id === current.challengeId) ?? null
      : null;

  const defaultShadowName = (() => {
    const used = new Set(state.shadows.map((s) => s.name.toLowerCase()));
    const pick =
      ICONIC_SHADOW_NAMES.find(
        (n) => !used.has(n.ar.toLowerCase()) && !used.has(n.en.toLowerCase())
      ) ?? ICONIC_SHADOW_NAMES[0];
    return lang === 'ar' ? pick.ar : pick.en;
  })();

  return (
    <AnimatePresence>
      {current && (
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[60] bg-[#01040B]/74 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-xl"
          >
            <SystemWindowFrame spatialTilt levitate innerClassName="text-center space-y-6">
              <SystemHeaderBox title={copy.celebration.notificationHeader} showExclamation />

              {/* LEVEL UP NOTIFICATION */}
              {current.type === 'level_up' && (
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    {Array.from({
                      length: Math.min(3, Math.max(1, current.levelsGained ?? 1)),
                    }).map((_, idx) => (
                      <p
                        key={idx}
                        className="text-2xl md:text-3xl font-extrabold italic tracking-wide text-[#E8FAFF] sys-text-glow"
                      >
                        {copy.celebration.levelUpBanner}
                      </p>
                    ))}
                    <p className="text-xs md:text-sm text-[#8CC2E8] pt-1">
                      {copy.celebration.levelUpSub}
                    </p>
                  </div>

                  {current.previousLevel !== undefined && current.newLevel !== undefined && (
                    <div className="flex flex-col items-center gap-2 max-w-xs mx-auto">
                      <div className="w-full py-2 px-4 border border-[#7CE6FF]/35 bg-[#030D20]/80 text-sm font-mono text-[#9CCAF0] tabular-nums">
                        [{copy.common.lvShort} {current.previousLevel}]
                      </div>
                      <TripleChevrons />
                      <div className="w-full py-2.5 px-4 border-2 border-[#A6F0FF]/80 bg-[#051B2E]/90 text-xl font-extrabold font-mono text-[#4ADE80] sys-text-glow-green tabular-nums">
                        [{copy.common.lvShort} {current.newLevel}]
                      </div>
                    </div>
                  )}

                  {(current.abilityPointsGained ?? 0) > 0 && (
                    <p className="text-xs font-mono font-bold text-[#FBBF24] tabular-nums">
                      {lang === 'ar'
                        ? `+${current.abilityPointsGained} نقاط قدرة حرة جاهزة للتوزيع في نافذة الحالة!`
                        : `+${current.abilityPointsGained} Available Ability Points ready to allocate in Status!`}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={dismissCelebration}
                    className="w-full py-3 rounded-md sys-btn-primary font-extrabold text-sm cursor-pointer"
                  >
                    {copy.celebration.continueBtn}
                  </button>
                </div>
              )}

              {/* RANK UP NOTIFICATION */}
              {current.type === 'rank_up' &&
                current.newRank &&
                (() => {
                  const newTier = getRankTier(current.newRank);
                  const oldTier = current.previousRank ? getRankTier(current.previousRank) : null;
                  return (
                    <div className="space-y-5">
                      <p className="text-base font-bold text-[#E6F7FF] sys-text-glow">
                        {copy.celebration.rankUpSub}
                      </p>

                      <div className="flex flex-col items-center gap-2 max-w-xs mx-auto">
                        {oldTier && (
                          <>
                            <div className="w-full py-2 px-4 border border-[#7CE6FF]/35 bg-[#030D20]/80 text-sm font-semibold text-[#9CCAF0]">
                              [{lang === 'ar' ? oldTier.labelAr : oldTier.labelEn}]
                            </div>
                            <TripleChevrons />
                          </>
                        )}

                        <div
                          className="w-full py-3.5 px-4 border-2 bg-[#04182C]/90 space-y-1"
                          style={{
                            borderColor: `${newTier.color}CC`,
                            boxShadow: `0 0 26px -4px ${newTier.glow}`,
                          }}
                        >
                          <div
                            className="text-4xl font-extrabold font-display tracking-wider"
                            style={{
                              color: newTier.color,
                              textShadow: `0 0 18px ${newTier.glow}`,
                            }}
                          >
                            [{newTier.rank}]
                          </div>
                          <div className="text-sm font-bold text-[#E8FAFF]">
                            {lang === 'ar' ? newTier.labelAr : newTier.labelEn}
                          </div>
                          <div className="text-xs font-mono text-[#9CCAF0] tabular-nums">
                            {copy.titles.fromLevel} {newTier.minLevel} – {newTier.maxLevel}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={dismissCelebration}
                        className="w-full py-3 rounded-md sys-btn-primary font-extrabold text-sm cursor-pointer"
                      >
                        {copy.celebration.continueBtn}
                      </button>
                    </div>
                  );
                })()}

              {/* EARNED TITLE NOTIFICATION */}
              {current.type === 'title_unlock' &&
                (current.customTitle || current.titleId) &&
                (() => {
                  const title =
                    current.customTitle ??
                    getTitleById(current.titleId ?? 'awakened', state.player.customTitles);
                  const titleLabel = lang === 'ar' ? title.nameAr : title.nameEn;
                  const titleDesc = lang === 'ar' ? title.descriptionAr : title.descriptionEn;
                  const alreadyEquipped = state.player.equippedTitleId === title.id;

                  return (
                    <div className="space-y-5">
                      <p className="text-sm md:text-base font-semibold text-[#D6F2FF]">
                        {copy.celebration.titleUnlockSub}
                      </p>

                      <div className="flex flex-col items-center gap-2 max-w-sm mx-auto">
                        {current.sourceQuestTitle && (
                          <>
                            <div className="w-full py-2 px-4 border border-[#7CE6FF]/35 bg-[#030D20]/80 text-xs md:text-sm text-[#9CCAF0] truncate">
                              [{current.sourceQuestTitle}]
                            </div>
                            <TripleChevrons />
                          </>
                        )}

                        <div className="w-full py-3 px-4 border-2 border-[#A6F0FF]/85 bg-[#041A2C]/90">
                          <span className="text-xl md:text-2xl font-extrabold text-[#4ADE80] sys-text-glow-green">
                            [{titleLabel}]
                          </span>
                        </div>
                      </div>

                      <p className="text-xs md:text-sm text-[#8CC2E8] leading-relaxed max-w-sm mx-auto">
                        {titleDesc}
                      </p>

                      <div className="flex items-center justify-center gap-3 pt-1 flex-wrap">
                        {!alreadyEquipped && (
                          <button
                            type="button"
                            onClick={() => {
                              equipTitle(title.id);
                              dismissCelebration();
                            }}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md sys-btn-primary font-extrabold text-xs md:text-sm cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            <span>{copy.celebration.titleEquipNow}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={dismissCelebration}
                          className="px-5 py-2.5 rounded-md border border-[#7CE6FF]/45 bg-[#04142E]/80 hover:bg-[#08224A] text-xs md:text-sm font-bold text-[#E6F6FF] transition-colors cursor-pointer"
                        >
                          {copy.celebration.continueBtn}
                        </button>
                      </div>
                    </div>
                  );
                })()}

              {/* HIDDEN QUEST DISCOVERED (#6) */}
              {current.type === 'hidden_quest' && (
                <div className="space-y-5">
                  <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#FBBF24]">
                    <Eye className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'اكتشاف مهمة سرية!' : 'HIDDEN QUEST COMPLETED!'}</span>
                  </div>
                  <div className="w-full py-3.5 px-4 border-2 border-[#FBBF24]/80 bg-[#1F1604]/85">
                    <p className="text-xl font-extrabold text-[#FDE68A]">
                      [{lang === 'ar' ? current.hiddenQuestNameAr : current.hiddenQuestNameEn}]
                    </p>
                  </div>
                  <p className="text-xs md:text-sm text-[#C6E8FF] leading-relaxed max-w-md mx-auto">
                    {lang === 'ar' ? current.hiddenQuestDescAr : current.hiddenQuestDescEn}
                  </p>
                  <p className="font-mono text-xs font-bold text-[#4ADE80] tabular-nums">
                    +{current.xpAwarded ?? 0} XP · +{current.goldAwarded ?? 0} G
                  </p>
                  <button
                    type="button"
                    onClick={dismissCelebration}
                    className="w-full py-3 rounded-md sys-btn-primary font-extrabold text-sm cursor-pointer"
                  >
                    {copy.celebration.continueBtn}
                  </button>
                </div>
              )}

              {/* JOB CHANGE COMPLETED (#5) */}
              {current.type === 'job_change' &&
                current.jobClass &&
                (() => {
                  const jDef = JOB_CLASSES[current.jobClass];
                  return (
                    <div className="space-y-5">
                      <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#C084FC]">
                        <Crown className="w-4 h-4" />
                        <span>
                          {lang === 'ar' ? 'تمت ترقية الوظيفة بنجاح!' : 'JOB ADVANCEMENT COMPLETE!'}
                        </span>
                      </div>
                      <div
                        className="w-full py-4 px-4 border-2 bg-[#140A29]/90 space-y-1"
                        style={{ borderColor: jDef.accentColor }}
                      >
                        <p className="text-2xl font-extrabold" style={{ color: jDef.accentColor }}>
                          [{lang === 'ar' ? jDef.nameAr : jDef.nameEn}]
                        </p>
                        <p className="text-xs font-mono text-[#4ADE80]">
                          {lang === 'ar' ? jDef.buffSummaryAr : jDef.buffSummaryEn}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={dismissCelebration}
                        className="w-full py-3 rounded-md sys-btn-primary font-extrabold text-sm cursor-pointer"
                      >
                        {copy.celebration.continueBtn}
                      </button>
                    </div>
                  );
                })()}

              {/* SHADOW EXTRACTION READY — "ARISE" (#7) */}
              {current.type === 'shadow_ready' && (
                <div className="space-y-5">
                  <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#C084FC]">
                    <Ghost className="w-4 h-4" />
                    <span>
                      {lang === 'ar'
                        ? 'استخراج الظل متاح — ARISE'
                        : 'SHADOW EXTRACTION AVAILABLE — ARISE'}
                    </span>
                  </div>
                  <p className="text-sm text-[#E9D5FF] leading-relaxed">
                    {lang === 'ar'
                      ? `بعد إتمامك «${current.sourceQuestTitle}»، يمكنك نطق «انهض» لاستخراج جندي ظل دائم ينضم لجيشك!`
                      : `After conquering "${current.sourceQuestTitle}", speak "ARISE" to extract a permanent Shadow Soldier into your army!`}
                  </p>
                  <div className="max-w-xs mx-auto space-y-2 text-start">
                    <label htmlFor="arise-quick-name" className="block text-xs text-[#C6E8FF]">
                      {lang === 'ar' ? 'اسم الظل' : 'Shadow Name'}
                    </label>
                    <input
                      id="arise-quick-name"
                      type="text"
                      maxLength={40}
                      value={ariseName}
                      onChange={(e) => setAriseName(e.target.value)}
                      placeholder={defaultShadowName}
                      className="w-full px-3.5 py-2.5 rounded-xs bg-[#030B1B] border border-[#C084FC]/60 text-sm text-white text-center focus:outline-none focus:border-[#C084FC]"
                    />
                  </div>
                  <div className="flex items-center justify-center gap-3 pt-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        extractShadow({
                          name: ariseName.trim() || defaultShadowName,
                          originTitle: current.sourceQuestTitle ?? 'Victory',
                          category: current.sourceCategory ?? 'discipline',
                          questId: current.sourceQuestId,
                        });
                        setAriseName('');
                        dismissCelebration();
                      }}
                      className="px-6 py-2.5 rounded-md bg-[#7C3AED] hover:bg-[#8B5CF6] text-white font-extrabold text-sm shadow-[0_0_24px_rgba(139,92,246,0.65)] cursor-pointer"
                    >
                      {lang === 'ar' ? 'انهض — ARISE' : 'ARISE'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAriseName('');
                        dismissCelebration();
                      }}
                      className="px-5 py-2.5 rounded-md border border-[#7CE6FF]/45 bg-[#04142E]/80 text-xs font-bold text-[#C6E8FF] hover:text-white cursor-pointer"
                    >
                      {lang === 'ar' ? 'لاحقًا' : 'Later'}
                    </button>
                  </div>
                </div>
              )}

              {/* RANDOM DAILY SYSTEM CHALLENGE ARRIVAL */}
              {current.type === 'challenge_arrival' &&
                (incomingChallenge ? (
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <p className="text-xs font-mono text-[#38D4FF] tabular-nums">
                        [{copy.systemChallenges.slotCounter}: {incomingChallenge.slotIndex}/
                        {DAILY_SYSTEM_CHALLENGE_LIMIT}]
                      </p>
                      <p className="text-sm text-[#9CCAF0]">{copy.systemChallenges.arrivalSub}</p>
                    </div>

                    <div className="p-4 border border-[#38D4FF]/45 bg-[#031026]/85 space-y-2.5 text-center">
                      <h3 className="text-lg md:text-xl font-extrabold text-[#E8FAFF] sys-text-glow leading-snug">
                        {lang === 'ar' ? incomingChallenge.titleAr : incomingChallenge.titleEn}
                      </h3>
                      <p className="text-xs md:text-sm text-[#9CCAF0] leading-relaxed">
                        {lang === 'ar'
                          ? incomingChallenge.descriptionAr
                          : incomingChallenge.descriptionEn}
                      </p>
                      <div className="pt-2 border-t border-[#143566] flex items-center justify-center gap-3 text-xs font-mono flex-wrap tabular-nums">
                        <span style={{ color: ATTRIBUTE_META[incomingChallenge.category].color }}>
                          {copy.attributes[incomingChallenge.category]}
                        </span>
                        <span aria-hidden="true" className="text-[#2D5B94]">
                          ·
                        </span>
                        <span className="text-[#38D4FF] font-bold">
                          +{incomingChallenge.xpReward} XP
                        </span>
                        <span aria-hidden="true" className="text-[#2D5B94]">
                          ·
                        </span>
                        <span className="text-[#4ADE80] font-semibold">
                          [{lang === 'ar' ? incomingChallenge.rewardTitleAr : incomingChallenge.rewardTitleEn}]
                        </span>
                      </div>
                    </div>

                    <p className="text-sm font-semibold text-[#D6F2FF]">
                      {copy.systemChallenges.acceptQuestion}
                    </p>

                    <div className="grid grid-cols-2 gap-4 max-w-xs mx-auto pt-1">
                      <button
                        type="button"
                        onClick={() => respondToSystemChallenge(incomingChallenge.id, true)}
                        className="py-2.5 px-4 rounded-sm bg-[#D8F3FF] hover:bg-white text-[#020A18] font-extrabold text-sm tracking-wide shadow-[0_0_20px_rgba(56,212,255,0.5)] transition-all cursor-pointer"
                      >
                        {copy.common.yes}
                      </button>
                      <button
                        type="button"
                        onClick={() => respondToSystemChallenge(incomingChallenge.id, false)}
                        className="py-2.5 px-4 rounded-sm border border-[#7CE6FF]/50 bg-[#041229]/75 hover:bg-[#08224A] text-[#C6E8FF] hover:text-white font-bold text-sm tracking-wide transition-colors cursor-pointer"
                      >
                        {copy.common.no}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={dismissCelebration}
                    className="w-full py-3 rounded-md sys-btn-primary font-extrabold text-sm cursor-pointer"
                  >
                    {copy.celebration.continueBtn}
                  </button>
                ))}
            </SystemWindowFrame>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
