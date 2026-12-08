import React, { useRef } from 'react';

interface SystemHeaderBoxProps {
  title: string;
  subtitle?: string;
  compact?: boolean;
  showExclamation?: boolean;
}

/**
 * Iconic Solo Leveling THE SYSTEM holographic header bar:
 * Luminous cyan exclamation badge + sharp-framed glowing title box.
 */
export function SystemHeaderBox({
  title,
  subtitle,
  compact = false,
  showExclamation = true,
}: SystemHeaderBoxProps) {
  return (
    <div className={`flex items-center justify-center gap-2.5 ${compact ? '' : 'w-full'}`}>
      {showExclamation && (
        <div
          className={`rounded-xs border border-[#5CE1FF]/70 bg-[#05234D]/85 shadow-[0_0_18px_-3px_rgba(56,212,255,0.65)] flex items-center justify-center shrink-0 ${
            compact ? 'w-8 h-8' : 'w-10 h-10'
          }`}
          aria-hidden="true"
        >
          <span
            className={`font-mono font-extrabold text-[#9BE7FF] sys-text-glow ${
              compact ? 'text-xs' : 'text-sm'
            }`}
          >
            !
          </span>
        </div>
      )}

      <div
        className={`rounded-xs border border-[#9BE7FF]/45 bg-[#041A3D]/80 shadow-[inset_0_1px_0_rgba(198,244,255,0.2),0_0_22px_-6px_rgba(0,163,255,0.5)] flex flex-col items-center justify-center px-5 ${
          compact ? 'h-8' : 'min-h-10 py-1.5 flex-1 max-w-sm'
        }`}
      >
        <span
          className={`font-extrabold tracking-[0.14em] text-[#F4FBFF] sys-text-glow whitespace-nowrap ${
            compact ? 'text-xs' : 'text-sm md:text-base'
          }`}
        >
          {title}
        </span>
        {subtitle && (
          <span className="text-[10px] font-mono tracking-[0.18em] text-[#8CC2E8] mt-0.5 uppercase">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

interface SystemWindowFrameProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  spatialTilt?: boolean;
  showTopCrest?: boolean;
  levitate?: boolean;
}

/**
 * Original THE SYSTEM Hologram Window Frame
 * Deep abyssal blue glass, bright ice-cyan top/bottom filaments, and corner brackets.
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
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 2.4;
    const rotX = (0.5 - py) * 2.0;

    planeRef.current.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
    if (sheenRef.current) {
      sheenRef.current.style.background = `radial-gradient(circle 420px at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(92, 225, 255, 0.14), transparent 68%)`;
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
      style={{ perspective: '1600px' }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div
        ref={planeRef}
        className="relative transition-transform duration-300 ease-out will-change-transform"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div className="relative sys-holo-glass rounded-md overflow-hidden">
          {/* Bright Hologram Top Light Filament */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, transparent 4%, rgba(56,212,255,0.75) 30%, rgba(232,250,255,0.95) 50%, rgba(56,212,255,0.75) 70%, transparent 96%)',
            }}
          />

          {/* Top Hologram Glow Crest */}
          {showTopCrest && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-40 h-1.5 bg-gradient-to-r from-transparent via-[#5CE1FF]/70 to-transparent blur-[3px]"
            />
          )}

          {/* Interactive Specular Glass Sheen */}
          <div
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          />

          {/* Iconic Hologram Corner Brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 start-2 w-3 h-3 border-t-2 border-s-2 border-[#5CE1FF]/75"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 end-2 w-3 h-3 border-t-2 border-e-2 border-[#5CE1FF]/75"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 start-2 w-3 h-3 border-b-2 border-s-2 border-[#5CE1FF]/60"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 end-2 w-3 h-3 border-b-2 border-e-2 border-[#5CE1FF]/60"
          />

          {/* Inner Content Container */}
          <div className={`relative p-5 sm:p-7 ${innerClassName}`}>
            {children}
          </div>

          {/* Bottom Hologram Light Filament */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
            style={{
              background:
                'linear-gradient(90deg, transparent 8%, rgba(56,212,255,0.55) 50%, transparent 92%)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
