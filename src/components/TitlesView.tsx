import React from 'react';
import { Award, Check, Lock, Sparkles } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { RANK_TIERS, TITLES } from '../lib/progression';

export function TitlesView() {
  const { state, equipTitle } = useSystem();
  const { player } = state;
  const lang = player.language;
  const copy = getCopy(lang);

  const earnedQuestTitles = player.customTitles ?? [];

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h2 className="text-2xl font-extrabold text-[#E8FAFF] sys-text-glow">{copy.titles.title}</h2>
        <p className="text-sm text-[#8CC2E8]">{copy.titles.subtitle}</p>
      </div>

      {/* Rank Ladder (E -> D -> C -> B -> A -> S -> SS -> SSS) */}
      <section className="space-y-4">
        <h3 className="text-lg font-extrabold text-[#E8FAFF]">{copy.titles.ranksSection}</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {RANK_TIERS.map((tier) => {
            const reached = player.level >= tier.minLevel;
            const isCurrent = player.rank === tier.rank;
            const isHighS = tier.rank === 'S' || tier.rank === 'SS' || tier.rank === 'SSS';
            return (
              <div
                key={tier.rank}
                className="sys-panel rounded-lg p-5 text-center space-y-2.5 transition-all"
                style={{
                  borderColor: isCurrent
                    ? tier.color
                    : reached
                      ? `${tier.color}66`
                      : isHighS
                        ? `${tier.color}30`
                        : undefined,
                  boxShadow: isCurrent ? `0 0 26px -6px ${tier.glow}` : undefined,
                  opacity: reached ? 1 : 0.62,
                }}
              >
                <div
                  className="text-3xl font-extrabold font-display tracking-wider"
                  style={{
                    color: reached ? tier.color : isHighS ? `${tier.color}AA` : '#6084AB',
                    textShadow: reached ? `0 0 16px ${tier.glow}` : undefined,
                  }}
                >
                  {tier.rank}
                </div>
                <p className="text-xs font-bold text-[#E8FAFF] leading-snug">
                  {lang === 'ar' ? tier.labelAr : tier.labelEn}
                </p>
                <p className="text-[11px] font-mono text-[#7EA8D6] tabular-nums">
                  {copy.titles.fromLevel} {tier.minLevel}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Earned Mission Mastery Titles */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-extrabold text-[#E8FAFF] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#4ADE80]" />
            <span>{copy.titles.earnedMissionsSection}</span>
          </h3>
          <span className="font-mono text-xs text-[#38D4FF] tabular-nums">
            {earnedQuestTitles.length}
          </span>
        </div>

        {earnedQuestTitles.length === 0 ? (
          <div className="sys-panel rounded-lg p-6 text-center text-sm text-[#8CC2E8]">
            {copy.titles.earnedMissionsEmpty}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {earnedQuestTitles.map((title) => {
              const equipped = player.equippedTitleId === title.id;
              const name = lang === 'ar' ? title.nameAr : title.nameEn;
              const desc = lang === 'ar' ? title.descriptionAr : title.descriptionEn;

              return (
                <div
                  key={title.id}
                  className="sys-panel rounded-lg p-5 flex flex-col justify-between gap-4 sys-panel-hover"
                  style={{
                    borderColor: equipped ? '#4ADE80' : `${title.accentColor}55`,
                  }}
                >
                  <div className="space-y-2">
                    <h4
                      className="text-base font-extrabold"
                      style={{ color: title.accentColor }}
                    >
                      [{name}]
                    </h4>
                    <p className="text-sm text-[#9CCAF0] leading-relaxed">{desc}</p>
                    {title.sourceQuestTitle && (
                      <p className="text-xs text-[#7EA8D6] truncate">
                        {copy.titles.fromQuest}: {title.sourceQuestTitle}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#143668] flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#4ADE80]">
                      {copy.titles.unlocked}
                    </span>
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => equipTitle(title.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors ${
                        equipped
                          ? 'bg-[#07213E] border border-[#38D4FF]/50 text-[#38D4FF] cursor-default'
                          : 'sys-btn-primary cursor-pointer'
                      }`}
                    >
                      {equipped && <Check className="w-3.5 h-3.5" />}
                      <span>{equipped ? copy.titles.equipped : copy.titles.equip}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Core Milestone System Titles */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-[#E8FAFF] flex items-center gap-2">
            <Award className="w-5 h-5 text-[#38D4FF]" />
            <span>{copy.titles.titlesSection}</span>
          </h3>
          <span className="font-mono text-xs text-[#7EA8D6] tabular-nums">
            {TITLES.filter((t) => player.unlockedTitleIds.includes(t.id)).length} / {TITLES.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {TITLES.map((title) => {
            const unlocked = player.unlockedTitleIds.includes(title.id);
            const equipped = player.equippedTitleId === title.id;
            const name = lang === 'ar' ? title.nameAr : title.nameEn;
            const desc = lang === 'ar' ? title.descriptionAr : title.descriptionEn;
            const req = lang === 'ar' ? title.requirementAr : title.requirementEn;

            return (
              <div
                key={title.id}
                className="sys-panel rounded-lg p-5 flex flex-col justify-between gap-4"
                style={{
                  borderColor: equipped ? title.accentColor : undefined,
                  opacity: unlocked ? 1 : 0.65,
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4
                      className="text-base font-extrabold"
                      style={{ color: unlocked ? title.accentColor : '#7EA8D6' }}
                    >
                      [{name}]
                    </h4>
                    {!unlocked && <Lock className="w-4 h-4 text-[#567AA5] shrink-0" />}
                  </div>
                  <p className="text-sm text-[#9CCAF0] leading-relaxed">{desc}</p>
                  <p className="text-xs text-[#7EA8D6] pt-1">{req}</p>
                </div>

                <div className="pt-3 border-t border-[#143668] flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#7EA8D6]">
                    {unlocked ? copy.titles.unlocked : copy.titles.locked}
                  </span>
                  {unlocked && (
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => equipTitle(title.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-bold transition-colors ${
                        equipped
                          ? 'bg-[#07213E] border border-[#38D4FF]/50 text-[#38D4FF] cursor-default'
                          : 'sys-btn-primary cursor-pointer'
                      }`}
                    >
                      {equipped && <Check className="w-3.5 h-3.5" />}
                      <span>{equipped ? copy.titles.equipped : copy.titles.equip}</span>
                    </button>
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
