import React, { useRef } from 'react';

interface SystemHeaderBoxProps {
  title: string;
  subtitle?: string;
  compact?: boolean;
  showExclamation?: boolean;
}

/**
 * Authentic Solo Leveling THE SYSTEM holographic header bar:
 * Luminous geometric exclamation badge + sharp-framed double-rail glowing title box.
 * Fully reactive to System Blue (S1), Shadow Monarch Violet (S2), and Emergency Red.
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
          className={`relative flex items-center justify-center shrink-0 ${
            compact ? 'w-8 h-8' : 'w-10 h-10'
          }`}
          style={{
            background: 'rgba(var(--sys-accent-rgb), 0.16)',
            border: '1px solid rgba(var(--sys-glow-rgb), 0.78)',
            boxShadow:
              'inset 0 0 12px rgba(var(--sys-glow-rgb), 0.25), 0 0 20px -2px rgba(var(--sys-glow-rgb), 0.72)',
            clipPath:
              'polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px)',
          }}
          aria-hidden="true"
        >
          <span
            className={`font-mono font-black sys-text-glow leading-none ${
              compact ? 'text-xs' : 'text-base'
            }`}
          >
            !
          </span>
        </div>
      )}

      <div
        className={`relative flex flex-col items-center justify-center px-6 ${
          compact ? 'h-8' : 'min-h-10 py-1.5 flex-1 max-w-md'
        }`}
        style={{
          background:
            'linear-gradient(180deg, rgba(var(--sys-accent-rgb), 0.16) 0%, rgba(var(--sys-accent-rgb), 0.05) 100%)',
          border: '1px solid rgba(var(--sys-glow-rgb), 0.56)',
          boxShadow:
            'inset 0 1px 0 rgba(var(--sys-core-rgb), 0.28), inset 0 -1px 0 rgba(var(--sys-glow-rgb), 0.22), 0 0 26px -4px rgba(var(--sys-accent-rgb), 0.58)',
        }}
      >
        {/* Top & Bottom luminous micro-filaments inside title box */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(var(--sys-core-rgb), 0.92), transparent)',
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 bottom-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(var(--sys-glow-rgb), 0.7), transparent)',
          }}
        />

        <span
          className={`font-extrabold tracking-[0.16em] sys-text-glow whitespace-nowrap ${
            compact ? 'text-xs' : 'text-sm md:text-base'
          }`}
        >
          {title}
        </span>
        {subtitle && (
          <span className="text-[10px] font-mono tracking-[0.2em] sys-muted-text mt-0.5 uppercase">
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
 * Authentic Solo Leveling A-1 Pictures Hologram Window Frame:
 * - Sharp architectural HUD geometry (zero soft rounded corners)
 * - Dual glowing top & bottom horizontal energy bars with white-hot core filaments
 * - Inner double hairline frame + sharp glowing L-bracket corner markers
 * - Subtle hologram scanlines & reactive specular glass sheen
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
      sheenRef.current.style.background = `radial-gradient(circle 420px at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(var(--sys-glow-rgb), 0.14), transparent 68%)`;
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
      className={`relative sys-holo-unfold ${levitate ? 'sys-holo-float' : ''} ${className}`}
      style={{ perspective: '1600px' }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div
        ref={planeRef}
        className="relative transition-transform duration-300 ease-out will-change-transform"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Top Floating Energy Bar (Iconic Anime System Rail) */}
        <div
          aria-hidden="true"
          className="pointer-events-none flex items-center justify-center gap-2 mb-1.5 px-2"
        >
          <span
            className="h-[2px] w-6 shrink-0"
            style={{
              background: 'rgba(var(--sys-glow-rgb), 0.72)',
              boxShadow: '0 0 10px rgba(var(--sys-glow-rgb), 0.85)',
            }}
          />
          <span
            className="h-[2px] flex-1"
            style={{
              background:
                'linear-gradient(90deg, rgba(var(--sys-glow-rgb), 0.18) 0%, rgba(var(--sys-glow-rgb), 0.82) 25%, rgba(var(--sys-core-rgb), 1) 50%, rgba(var(--sys-glow-rgb), 0.82) 75%, rgba(var(--sys-glow-rgb), 0.18) 100%)',
              boxShadow:
                '0 0 14px rgba(var(--sys-glow-rgb), 0.85), 0 0 4px rgba(var(--sys-core-rgb), 0.9)',
            }}
          />
          <span
            className="h-[2px] w-6 shrink-0"
            style={{
              background: 'rgba(var(--sys-glow-rgb), 0.72)',
              boxShadow: '0 0 10px rgba(var(--sys-glow-rgb), 0.85)',
            }}
          />
        </div>

        {/* Main Translucent Hologram Glass Body */}
        <div className="relative sys-holo-glass overflow-hidden">
          {/* Bright Top Light Filament */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, transparent 2%, rgba(var(--sys-glow-rgb), 0.85) 28%, rgba(var(--sys-core-rgb), 0.98) 50%, rgba(var(--sys-glow-rgb), 0.85) 72%, transparent 98%)',
              boxShadow: '0 0 12px rgba(var(--sys-glow-rgb), 0.75)',
            }}
          />

          {/* Top Hologram Glow Crest */}
          {showTopCrest && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-48 h-2 blur-[4px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent, rgba(var(--sys-glow-rgb), 0.75), transparent)',
              }}
            />
          )}

          {/* Inner Double Hairline Frame (Signature Solo Leveling Inset Line) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[6px]"
            style={{
              border: '1px solid rgba(var(--sys-glow-rgb), 0.16)',
            }}
          />

          {/* Interactive Specular Glass Sheen */}
          <div
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          />

          {/* Iconic Glowing L-Bracket Corner Markers */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 start-1.5 w-3.5 h-3.5 border-t-2 border-s-2"
            style={{
              borderColor: 'rgba(var(--sys-core-rgb), 0.88)',
              filter: 'drop-shadow(0 0 6px rgba(var(--sys-glow-rgb), 0.85))',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 end-1.5 w-3.5 h-3.5 border-t-2 border-e-2"
            style={{
              borderColor: 'rgba(var(--sys-core-rgb), 0.88)',
              filter: 'drop-shadow(0 0 6px rgba(var(--sys-glow-rgb), 0.85))',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 start-1.5 w-3.5 h-3.5 border-b-2 border-s-2"
            style={{
              borderColor: 'rgba(var(--sys-core-rgb), 0.78)',
              filter: 'drop-shadow(0 0 6px rgba(var(--sys-glow-rgb), 0.75))',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 end-1.5 w-3.5 h-3.5 border-b-2 border-e-2"
            style={{
              borderColor: 'rgba(var(--sys-core-rgb), 0.78)',
              filter: 'drop-shadow(0 0 6px rgba(var(--sys-glow-rgb), 0.75))',
            }}
          />

          {/* Inner Content Container */}
          <div className={`relative p-5 sm:p-7 ${innerClassName}`}>
            {children}
          </div>

          {/* Bottom Hologram Light Filament */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, transparent 4%, rgba(var(--sys-glow-rgb), 0.78) 32%, rgba(var(--sys-core-rgb), 0.92) 50%, rgba(var(--sys-glow-rgb), 0.78) 68%, transparent 96%)',
            }}
          />
        </div>

        {/* Bottom Floating Energy Bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none flex items-center justify-center gap-2 mt-1.5 px-4"
        >
          <span
            className="h-[1.5px] w-4 shrink-0"
            style={{
              background: 'rgba(var(--sys-glow-rgb), 0.65)',
              boxShadow: '0 0 8px rgba(var(--sys-glow-rgb), 0.75)',
            }}
          />
          <span
            className="h-[1.5px] flex-1"
            style={{
              background:
                'linear-gradient(90deg, rgba(var(--sys-glow-rgb), 0.14) 0%, rgba(var(--sys-glow-rgb), 0.75) 30%, rgba(var(--sys-core-rgb), 0.95) 50%, rgba(var(--sys-glow-rgb), 0.75) 70%, rgba(var(--sys-glow-rgb), 0.14) 100%)',
              boxShadow: '0 0 12px rgba(var(--sys-glow-rgb), 0.72)',
            }}
          />
          <span
            className="h-[1.5px] w-4 shrink-0"
            style={{
              background: 'rgba(var(--sys-glow-rgb), 0.65)',
              boxShadow: '0 0 8px rgba(var(--sys-glow-rgb), 0.75)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
