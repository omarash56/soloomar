import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { ATTRIBUTE_META, getRankTier, getTitleById } from '../lib/progression';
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
  } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const current = celebrationQueue[0] ?? null;

  const incomingChallenge =
    current?.type === 'challenge_arrival' && current.challengeId
      ? todayChallengeLog.challenges.find((c) => c.id === current.challengeId) ?? null
      : null;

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

              {/* LEVEL UP NOTIFICATION — inspired by IMG_0524 & IMG_0526 */}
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

                  <button
                    type="button"
                    onClick={dismissCelebration}
                    className="w-full py-3 rounded-md sys-btn-primary font-extrabold text-sm cursor-pointer"
                  >
                    {copy.celebration.continueBtn}
                  </button>
                </div>
              )}

              {/* RANK UP NOTIFICATION — inspired by IMG_0526 (E -> SSS) */}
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

              {/* EARNED TITLE NOTIFICATION — inspired by IMG_0526 */}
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

              {/* RANDOM DAILY SYSTEM CHALLENGE ARRIVAL — inspired by IMG_0523 & IMG_0525 */}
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

                    {/* Authentic Solo Leveling [Yes] / [No] buttons matching IMG_0525 */}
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
