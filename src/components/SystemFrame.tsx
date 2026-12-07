import React, { useRef } from 'react';

interface SystemHeaderBoxProps {
  title: string;
  subtitle?: string;
  compact?: boolean;
  showExclamation?: boolean;
}

/**
 * Refined architectural THE SYSTEM header bar:
 * Clean hairline geometry with subtle Linear-grade specular edge instead of loud neon clutter.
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
          className={`rounded-md border border-[#38BDF8]/35 bg-[#38BDF8]/10 flex items-center justify-center shrink-0 ${
            compact ? 'w-8 h-8' : 'w-10 h-10'
          }`}
          aria-hidden="true"
        >
          <span
            className={`font-mono font-bold text-[#7DD3FC] ${
              compact ? 'text-xs' : 'text-sm'
            }`}
          >
            !
          </span>
        </div>
      )}

      <div
        className={`rounded-md border border-white/12 bg-white/[0.03] flex flex-col items-center justify-center px-5 ${
          compact ? 'h-8' : 'min-h-10 py-1.5 flex-1 max-w-sm'
        }`}
      >
        <span
          className={`font-bold tracking-[0.14em] text-[#F8FAFC] whitespace-nowrap ${
            compact ? 'text-xs' : 'text-sm md:text-base'
          }`}
        >
          {title}
        </span>
        {subtitle && (
          <span className="text-[10px] font-mono tracking-[0.18em] text-[#94A3B8] mt-0.5 uppercase">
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
 * Precision Architectural Glass Window (Solo Leveling identity refined with Linear craft)
 * Crisp 1px hairlines, subtle top light filament, restrained interactive specular sheen.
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
    const rotY = (px - 0.5) * 2.2;
    const rotX = (0.5 - py) * 1.8;

    planeRef.current.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
    if (sheenRef.current) {
      sheenRef.current.style.background = `radial-gradient(circle 380px at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(56, 189, 248, 0.08), transparent 68%)`;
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
        <div className="relative sys-holo-glass rounded-xl overflow-hidden">
          {/* Ultra-crisp top hairline accent filament */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px"
            style={{
              background:
                'linear-gradient(90deg, transparent 5%, rgba(56,189,248,0.55) 35%, rgba(224,242,254,0.85) 50%, rgba(56,189,248,0.55) 65%, transparent 95%)',
            }}
          />

          {/* Subtle top diamond emblem when showTopCrest is enabled */}
          {showTopCrest && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-32 h-1 bg-gradient-to-r from-transparent via-[#38BDF8]/45 to-transparent blur-[2px]"
            />
          )}

          {/* Interactive Specular Glass Sheen */}
          <div
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          />

          {/* Subtle Precision Corner Micro-Ticks */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 start-2 w-2.5 h-2.5 border-t border-s border-[#38BDF8]/45 rounded-tl-xs"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 end-2 w-2.5 h-2.5 border-t border-e border-[#38BDF8]/45 rounded-tr-xs"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 start-2 w-2.5 h-2.5 border-b border-s border-[#38BDF8]/35 rounded-bl-xs"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 end-2 w-2.5 h-2.5 border-b border-e border-[#38BDF8]/35 rounded-br-xs"
          />

          {/* Inner Content Container */}
          <div className={`relative p-5 sm:p-7 ${innerClassName}`}>
            {children}
          </div>

          {/* Subtle bottom hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
            style={{
              background:
                'linear-gradient(90deg, transparent 10%, rgba(56,189,248,0.28) 50%, transparent 90%)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
