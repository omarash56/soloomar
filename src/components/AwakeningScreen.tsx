import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Globe } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { SystemHeaderBox, SystemWindowFrame } from './SystemFrame';
import { WorldBackdrop } from './WorldBackdrop';

export function AwakeningScreen() {
  const { state, awakenPlayer, setLanguage } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);
  const [name, setName] = useState('');
  const [includeStarters, setIncludeStarters] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    awakenPlayer(name, includeStarters);
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center px-4 py-14 relative isolate overflow-hidden">
      {/* Authentic Solo Leveling System Awakening Backdrop */}
      <WorldBackdrop realm={state.player.realm} intenseCenterGlow />

      {/* Discreet Floating Top Language Switch */}
      <div className="fixed top-5 inset-x-0 max-w-5xl mx-auto px-5 flex items-center justify-end z-20">
        <button
          type="button"
          onClick={() => setLanguage(lang === 'ar' ? 'en' : 'ar')}
          className="inline-flex items-center gap-2 px-3.5 py-2 sys-chrome-btn text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 sys-accent-icon" />
          <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
        </button>
      </div>

      {/* Main Floating Solo Leveling NOTIFICATION Hologram Window */}
      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl z-10"
      >
        <SystemWindowFrame spatialTilt levitate showTopCrest innerClassName="space-y-8 py-7 sm:py-9">
          <SystemHeaderBox
            title={copy.awakening.badge}
            subtitle={lang === 'ar' ? copy.awakening.badgeSub : undefined}
            showExclamation
          />

          {/* Centered Luminous System Message */}
          <div className="text-center space-y-3 px-2">
            <h1 className="text-xl sm:text-2xl md:text-[26px] font-semibold text-[#F4FBFF] sys-text-glow-soft tracking-wide leading-relaxed text-balance">
              <span>{copy.awakening.headingBefore}</span>
              <span className="font-black italic text-white sys-text-glow">
                {copy.awakening.headingPlayer}
              </span>
              <span>{copy.awakening.headingAfter}</span>
            </h1>
            <p className="text-xs sm:text-sm sys-muted-text leading-relaxed max-w-md mx-auto">
              {copy.awakening.subtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 max-w-md mx-auto">
            {/* Player Name Input — Strictly "اسم اللاعب" / "Player Name" with ZERO examples */}
            <div className="space-y-2">
              <label
                htmlFor="player-name-input"
                className="block text-xs font-bold tracking-wider sys-muted-text"
              >
                {copy.awakening.nameLabel}
              </label>
              <input
                id="player-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={copy.awakening.namePlaceholder}
                maxLength={40}
                autoFocus
                autoComplete="off"
                className="w-full px-4 py-3.5 sys-input text-base font-semibold tracking-wide"
              />
            </div>

            <label className="flex items-start gap-3 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={includeStarters}
                onChange={(e) => setIncludeStarters(e.target.checked)}
                className="mt-1 h-4 w-4 rounded-[2px] border border-[var(--sys-glow)] bg-[var(--sys-input-bg)] accent-[var(--sys-glow)]"
              />
              <span className="text-xs sm:text-sm sys-muted-text leading-relaxed">
                {copy.awakening.starterToggle}
              </span>
            </label>

            <button
              type="submit"
              className="w-full py-3.5 px-6 sys-btn-primary font-extrabold text-sm sm:text-base tracking-wide inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <span>{copy.awakening.accept}</span>
              {lang === 'ar' ? (
                <ArrowLeft className="w-4 h-4" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
            </button>
          </form>

          <div className="pt-4 border-t sys-rail-border text-center">
            <p className="text-[11px] sm:text-xs font-mono sys-muted-text tabular-nums leading-relaxed">
              {copy.awakening.curveNote}
            </p>
          </div>
        </SystemWindowFrame>
      </motion.div>
    </div>
  );
}
