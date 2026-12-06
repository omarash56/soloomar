import React, { useRef } from 'react';

interface SystemHeaderBoxProps {
  title: string;
  subtitle?: string;
  compact?: boolean;
  showExclamation?: boolean;
}

/**
 * Authentic Solo Leveling boxed holographic header:
 * - showExclamation=true  -> [ (!) ] [ NOTIFICATION ] (matches IMG_0523)
 * - showExclamation=false -> [ STATUS ] (matches IMG_0527)
 */
export function SystemHeaderBox({
  title,
  subtitle,
  compact = false,
  showExclamation = true,
}: SystemHeaderBoxProps) {
  return (
    <div className={`flex items-stretch justify-center gap-2.5 ${compact ? '' : 'w-full'}`}>
      {showExclamation && (
        <div
          className={`border border-[#D8F5FF]/65 bg-[#030D1E]/60 flex items-center justify-center shrink-0 shadow-[0_0_16px_-4px_rgba(72,216,255,0.5)] ${
            compact ? 'w-9 h-9' : 'w-12 h-12'
          }`}
          aria-hidden="true"
        >
          <span
            className={`rounded-full border-2 border-[#E6FAFF] flex items-center justify-center font-mono font-extrabold text-[#FFFFFF] sys-text-glow ${
              compact ? 'w-5 h-5 text-xs' : 'w-7 h-7 text-base'
            }`}
          >
            !
          </span>
        </div>
      )}

      <div
        className={`border border-[#D8F5FF]/65 bg-[#030D1E]/60 flex flex-col items-center justify-center px-6 shadow-[0_0_18px_-4px_rgba(72,216,255,0.45)] ${
          compact ? 'h-9' : 'min-h-12 flex-1 max-w-sm'
        }`}
      >
        <span
          className={`font-extrabold tracking-[0.2em] text-[#F4FBFF] sys-text-glow whitespace-nowrap ${
            compact ? 'text-xs' : 'text-base md:text-lg'
          }`}
        >
          {title}
        </span>
        {subtitle && (
          <span className="text-[10px] font-mono tracking-[0.22em] text-[#9BE7FF]/85 mt-0.5 uppercase">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

/** Flared Solo Leveling Crystalline Energy Beam (Top / Bottom) matching IMG_0523 & IMG_0527 */
function CrystallineEnergyBeam({ position }: { position: 'top' | 'bottom' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative -mx-2.5 sm:-mx-4 h-3.5 flex items-center justify-center sys-beam-pulse ${
        position === 'top' ? 'mb-0.5' : 'mt-0.5'
      }`}
    >
      {/* Volumetric outer cobalt/cyan light halo */}
      <div
        className="absolute inset-x-2 top-1/2 -translate-y-1/2 h-6 rounded-full blur-md"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,115,255,0.08) 0%, rgba(28,176,255,0.68) 18%, rgba(164,242,255,0.82) 50%, rgba(28,176,255,0.68) 82%, rgba(0,115,255,0.08) 100%)',
        }}
      />

      {/* Precision SVG sculpted crystalline rail with flared wing tips and internal energy filaments */}
      <svg
        viewBox="0 0 1000 22"
        preserveAspectRatio="none"
        className="relative w-full h-full overflow-visible"
      >
        <defs>
          <linearGradient id={`beamCore-${position}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1D9BFF" stopOpacity="0.25" />
            <stop offset="8%" stopColor="#4FD7FF" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#F2FCFF" stopOpacity="1" />
            <stop offset="92%" stopColor="#4FD7FF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#1D9BFF" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id={`beamShell-${position}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0A4EB8" stopOpacity="0.35" />
            <stop offset="15%" stopColor="#1298FF" stopOpacity="0.88" />
            <stop offset="50%" stopColor="#72E5FF" stopOpacity="0.95" />
            <stop offset="85%" stopColor="#1298FF" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0A4EB8" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        {/* Sculpted outer crystal housing */}
        <polygon
          points="0,11 14,3 986,3 1000,11 986,19 14,19"
          fill={`url(#beamShell-${position})`}
          opacity="0.72"
        />
        {/* Beveled inner rail notches */}
        <polygon
          points="22,6 140,6 152,9 848,9 860,6 978,6 986,11 978,16 860,16 848,13 152,13 140,16 22,16 14,11"
          fill={`url(#beamCore-${position})`}
        />
        {/* Razor-bright white plasma filament */}
        <rect x="34" y="9.5" width="932" height="3" rx="1.5" fill="#FFFFFF" opacity="0.92" />
        {/* End-cap mechanical crystal brackets */}
        <path
          d="M16,2 L48,2 L54,5 M984,2 L952,2 L946,5 M16,20 L48,20 L54,17 M984,20 L952,20 L946,17"
          stroke="#BDF2FF"
          strokeWidth="1.2"
          fill="none"
          opacity="0.85"
        />
      </svg>
    </div>
  );
}

/** Intricate Arcane Filigree Glass Texture Overlay matching the subtle crystal-vein & lattice pattern in IMG_0523 & IMG_0527 */
function ArcaneGlassFiligree({ showTopCrest = false }: { showTopCrest?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 500"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
    >
      <defs>
        <linearGradient id="filigreeEdgeL" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#5BE2FF" stopOpacity="0.52" />
          <stop offset="28%" stopColor="#2EA8FF" stopOpacity="0.14" />
          <stop offset="50%" stopColor="#2EA8FF" stopOpacity="0.03" />
          <stop offset="72%" stopColor="#2EA8FF" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#5BE2FF" stopOpacity="0.52" />
        </linearGradient>
      </defs>

      {/* Subtle diagonal glass refraction facets */}
      <g stroke="url(#filigreeEdgeL)" strokeWidth="0.8" fill="none">
        <path d="M0,75 L150,0 M0,165 L220,35 M0,320 L135,215 M0,435 L175,310 M60,500 L210,395" />
        <path d="M800,75 L650,0 M800,165 L580,35 M800,320 L665,215 M800,435 L625,310 M740,500 L590,395" />
        {/* Delicate cracked-mana crystalline branching near outer glass margins (IMG_0523) */}
        <path
          d="M18,58 L62,102 L44,158 L92,195 M62,102 L112,86 M22,380 L76,338 L66,282 L118,255"
          stroke="#7FE8FF"
          strokeOpacity="0.28"
          strokeWidth="0.9"
        />
        <path
          d="M782,58 L738,102 L756,158 L708,195 M738,102 L688,86 M778,380 L724,338 L734,282 L682,255"
          stroke="#7FE8FF"
          strokeOpacity="0.28"
          strokeWidth="0.9"
        />
        {/* Faint geometric diamond lattice across center glass */}
        <path
          d="M180,0 L400,220 L620,0 M180,500 L400,280 L620,500"
          stroke="#6EDBFF"
          strokeOpacity="0.09"
          strokeWidth="0.7"
        />
      </g>

      {/* Optional Top Arcane Crest Emblem emerging behind STATUS (matching IMG_0527) */}
      {showTopCrest && (
        <g
          transform="translate(400, 14)"
          stroke="#9CEBFF"
          strokeWidth="1.2"
          fill="none"
          opacity="0.58"
        >
          <polygon points="0,-10 38,8 0,26 -38,8" fill="rgba(56,212,255,0.12)" />
          <path d="M-85,4 L-45,4 L-26,18 M85,4 L45,4 L26,18" />
          <path d="M-58,-4 L-22,10 L0,-2 L22,10 L58,-4" stroke="#E4FAFF" strokeOpacity="0.75" />
        </g>
      )}
    </svg>
  );
}

/** Sculpted Vertical Crystalline Side Pillars visible along left/right edges of IMG_0523 */
function CrystallineSidePillar({ side }: { side: 'left' | 'right' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-4 bottom-4 w-3.5 hidden sm:flex flex-col justify-between items-center ${
        side === 'left' ? 'left-1.5' : 'right-1.5'
      }`}
    >
      <div className="w-1.5 h-8 bg-gradient-to-b from-[#A8F0FF] to-[#1A96FF]/40 shadow-[0_0_12px_#38D4FF]" />
      <div className="flex-1 w-[2px] my-1.5 bg-gradient-to-b from-[#38D4FF]/65 via-[#9EEBFF]/85 to-[#38D4FF]/65 shadow-[0_0_14px_rgba(0,168,255,0.85)] relative">
        <span className="absolute top-1/3 -inset-x-[2px] h-10 bg-[#7CE8FF]/45 border-y border-[#E4FAFF]/80" />
        <span className="absolute bottom-1/3 -inset-x-[2px] h-6 bg-[#38D4FF]/35 border-y border-[#9CEBFF]/70" />
      </div>
      <div className="w-1.5 h-8 bg-gradient-to-t from-[#A8F0FF] to-[#1A96FF]/40 shadow-[0_0_12px_#38D4FF]" />
    </div>
  );
}

interface SystemWindowFrameProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  /** Enables subtle mouse-responsive 3D holographic perspective tilt */
  spatialTilt?: boolean;
  /** Adds the arcane crest seal along the top glass edge (IMG_0527 STATUS style) */
  showTopCrest?: boolean;
  /** Gentle levitation hover effect for awakening/notification windows */
  levitate?: boolean;
}

/**
 * Architectural Solo Leveling Holographic Projection Window
 * Reconstructs the physical glass depth, flared crystalline top/bottom energy beams,
 * vertical structural crystal pillars, etched arcane filigree veins, and floating
 * crisp hairline wireframe of IMG_0523 & IMG_0527.
 */
export function SystemWindowFrame({
  children,
  className = '',
  innerClassName = '',
  spatialTilt = false,
  showTopCrest = false,
  levitate = false,
}: SystemWindowFrameProps) {
  const planeRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!spatialTilt || !planeRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width; // 0..1
    const py = (e.clientY - rect.top) / rect.height; // 0..1
    const rotY = (px - 0.5) * 4.4; // subtle +-2.2 deg for realism without sacrificing sharpness
    const rotX = (0.5 - py) * 3.6;

    planeRef.current.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
    if (sheenRef.current) {
      sheenRef.current.style.background = `radial-gradient(circle 420px at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(155, 232, 255, 0.13), transparent 70%)`;
    }
  };

  const handlePointerLeave = () => {
    if (!spatialTilt || !planeRef.current) return;
    planeRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)';
    if (sheenRef.current) {
      sheenRef.current.style.background = 'transparent';
    }
  };

  return (
    <div
      className={`relative ${levitate ? 'sys-holo-float' : ''} ${className}`}
      style={{ perspective: '1400px' }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div
        ref={planeRef}
        className="relative transition-transform duration-300 ease-out will-change-transform"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Top Flared Crystalline Energy Beam */}
        <CrystallineEnergyBeam position="top" />

        {/* Main Translucent Holographic Smoked Glass Housing */}
        <div className="relative sys-holo-glass border-x border-[#38D4FF]/38 px-3.5 py-4 sm:px-8 sm:py-6 overflow-hidden">
          {/* Arcane Etched Glass Filigree & Mana Cracks */}
          <ArcaneGlassFiligree showTopCrest={showTopCrest} />

          {/* Interactive Specular Glass Sheen */}
          <div
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          />

          {/* Sculpted Vertical Crystalline Side Pillars */}
          <CrystallineSidePillar side="left" />
          <CrystallineSidePillar side="right" />

          {/* Floating Crisp 1px White-Cyan Inner Wireframe Box */}
          <div
            className={`relative sys-wireframe p-5 sm:p-7 ${innerClassName}`}
            style={{ transform: 'translateZ(14px)' }}
          >
            {/* Top-edge micro-notches like IMG_0523 */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-[2px] left-1/2 -translate-x-1/2 w-24 h-[3px] bg-[#E8FAFF]/85 shadow-[0_0_10px_#5CE1FF]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[2px] left-1/2 -translate-x-1/2 w-24 h-[3px] bg-[#A6EEFF]/70 shadow-[0_0_10px_#38D4FF]"
            />

            {/* Precision Corner Calibration Brackets */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-px -start-px w-4 h-4 border-t-2 border-s-2 border-[#E6FAFF] shadow-[0_0_8px_rgba(125,232,255,0.8)]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-px -end-px w-4 h-4 border-t-2 border-e-2 border-[#E6FAFF] shadow-[0_0_8px_rgba(125,232,255,0.8)]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-px -start-px w-4 h-4 border-b-2 border-s-2 border-[#E6FAFF] shadow-[0_0_8px_rgba(125,232,255,0.8)]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-px -end-px w-4 h-4 border-b-2 border-e-2 border-[#E6FAFF] shadow-[0_0_8px_rgba(125,232,255,0.8)]"
            />

            {children}
          </div>
        </div>

        {/* Bottom Flared Crystalline Energy Beam */}
        <CrystallineEnergyBeam position="bottom" />
      </div>
    </div>
  );
}
