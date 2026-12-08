import React, { useEffect, useRef } from 'react';
import type { RealmTheme } from '../types/system';
import abyssalImg from '../assets/images/realm_abyssal_dungeon_1796554637150.jpg';
import emberImg from '../assets/images/realm_ember_dungeon_1796554645138.jpg';
import voidImg from '../assets/images/realm_void_gate_1796554640318.jpg';

export const REALM_BACKDROPS: Record<
  RealmTheme,
  {
    src: string;
    filter: string;
    scrim: string;
    ambientGlow: string;
    centerCoreGlow: string;
    accentHex: string;
    glowHex: string;
    particleMode: 'mana' | 'ember' | 'void';
  }
> = {
  /* Season 1 — Iconic Solo Leveling Holographic Electric Blue */
  abyssal: {
    src: abyssalImg,
    filter: 'brightness(0.56) contrast(1.18) saturate(1.18)',
    scrim:
      'radial-gradient(ellipse 84% 72% at 50% 34%, rgba(1, 9, 24, 0.54) 0%, rgba(1, 5, 14, 0.82) 66%, rgba(1, 3, 9, 0.96) 100%)',
    ambientGlow: 'rgba(0, 168, 255, 0.16)',
    centerCoreGlow: 'rgba(56, 225, 255, 0.24)',
    accentHex: '#00A8FF',
    glowHex: '#38E1FF',
    particleMode: 'mana',
  },
  /* Season 2 — Arise from the Shadow (Shadow Monarch Violet) */
  void: {
    src: voidImg,
    filter: 'hue-rotate(14deg) saturate(1.48) brightness(0.54) contrast(1.22)',
    scrim:
      'radial-gradient(ellipse 84% 72% at 50% 34%, rgba(12, 4, 28, 0.56) 0%, rgba(6, 2, 16, 0.84) 66%, rgba(3, 1, 9, 0.96) 100%)',
    ambientGlow: 'rgba(147, 51, 234, 0.18)',
    centerCoreGlow: 'rgba(192, 132, 252, 0.26)',
    accentHex: '#9333EA',
    glowHex: '#C084FC',
    particleMode: 'void',
  },
  /* Emergency Quest / Penalty Zone — Crimson Alert Red */
  ember: {
    src: emberImg,
    filter: 'hue-rotate(-24deg) saturate(1.52) brightness(0.54) contrast(1.24)',
    scrim:
      'radial-gradient(ellipse 84% 72% at 50% 34%, rgba(24, 3, 9, 0.58) 0%, rgba(13, 2, 6, 0.84) 66%, rgba(7, 1, 4, 0.96) 100%)',
    ambientGlow: 'rgba(255, 30, 60, 0.18)',
    centerCoreGlow: 'rgba(255, 77, 109, 0.26)',
    accentHex: '#FF1E3C',
    glowHex: '#FF4D6D',
    particleMode: 'ember',
  },
};

const REALM_ORDER: RealmTheme[] = ['abyssal', 'void', 'ember'];

interface WorldBackdropProps {
  realm: RealmTheme;
  intenseCenterGlow?: boolean;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  hue: 'cyan' | 'ice' | 'crimson' | 'rose' | 'violet' | 'monarch';
}

export function WorldBackdrop({ realm, intenseCenterGlow = false }: WorldBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgLayerRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ targetX: 0, targetY: 0, curX: 0, curY: 0 });
  const config = REALM_BACKDROPS[realm] ?? REALM_BACKDROPS.abyssal;

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const handlePointerMove = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      pointerRef.current.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const canvas = canvasRef.current;
    if (!canvas) {
      return () => window.removeEventListener('pointermove', handlePointerMove);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return () => window.removeEventListener('pointermove', handlePointerMove);
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = width < 768 ? 26 : 46;
    const particles: Particle[] = Array.from({ length: count }, () => {
      const z = 0.25 + Math.random() * 0.75;
      let hue: Particle['hue'] = Math.random() > 0.35 ? 'cyan' : 'ice';
      if (config.particleMode === 'ember') {
        const r = Math.random();
        hue = r < 0.64 ? 'crimson' : r < 0.9 ? 'rose' : 'ice';
      } else if (config.particleMode === 'void') {
        const r = Math.random();
        hue = r < 0.54 ? 'violet' : r < 0.86 ? 'monarch' : 'ice';
      }
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z,
        vx: (Math.random() - 0.5) * (0.14 + z * 0.22),
        vy: config.particleMode === 'ember' ? -(0.22 + z * 0.45) : -(0.12 + z * 0.3),
        radius: 0.75 + z * 1.55,
        alpha: 0.22 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        hue,
      };
    });

    const colorMap: Record<Particle['hue'], [string, string]> = {
      cyan: ['rgba(56, 225, 255, 0.90)', 'rgba(0, 168, 255, 0)'],
      ice: ['rgba(235, 249, 255, 0.84)', 'rgba(56, 225, 255, 0)'],
      crimson: ['rgba(255, 30, 60, 0.90)', 'rgba(185, 28, 28, 0)'],
      rose: ['rgba(255, 117, 143, 0.82)', 'rgba(255, 30, 60, 0)'],
      violet: ['rgba(192, 132, 252, 0.90)', 'rgba(147, 51, 234, 0)'],
      monarch: ['rgba(147, 51, 234, 0.88)', 'rgba(88, 28, 135, 0)'],
    };

    let rafId = 0;
    let time = 0;

    const renderFrame = () => {
      time += 0.015;
      const p = pointerRef.current;
      p.curX += (p.targetX - p.curX) * 0.04;
      p.curY += (p.targetY - p.curY) * 0.04;

      if (bgLayerRef.current && !prefersReducedMotion) {
        const tx = -p.curX * 10;
        const ty = -p.curY * 7;
        bgLayerRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(1.05)`;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (!prefersReducedMotion) {
          pt.x += pt.vx + Math.sin(time * 0.65 + pt.phase) * 0.14 * pt.z;
          pt.y += pt.vy;
          if (pt.y < -16) {
            pt.y = height + 16;
            pt.x = Math.random() * width;
          }
          if (pt.x < -16) pt.x = width + 16;
          if (pt.x > width + 16) pt.x = -16;
        }

        const parallaxX = pt.x - p.curX * 16 * pt.z;
        const parallaxY = pt.y - p.curY * 12 * pt.z;
        const flicker = 0.7 + 0.3 * Math.sin(time * 1.9 + pt.phase);
        const r = pt.radius * (1.7 + pt.z);

        const [inner, outer] = colorMap[pt.hue];
        const grad = ctx.createRadialGradient(parallaxX, parallaxY, 0, parallaxX, parallaxY, r * 2.6);
        grad.addColorStop(0, inner);
        grad.addColorStop(0.4, inner.replace(/0\.\d+\)/, `${(pt.alpha * flicker * 0.5).toFixed(2)})`));
        grad.addColorStop(1, outer);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(parallaxX, parallaxY, r * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [config.particleMode]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ backgroundColor: 'var(--sys-bg)' }}
      aria-hidden="true"
    >
      {/* Atmospheric Dungeon Backdrop with Solo Leveling Color Grading */}
      <div
        ref={bgLayerRef}
        className="absolute inset-0 will-change-transform"
        style={{ transform: 'scale(1.05)' }}
      >
        {REALM_ORDER.map((id) => {
          const isActive = id === realm;
          return (
            <img
              key={id}
              src={REALM_BACKDROPS[id].src}
              alt=""
              referrerPolicy="no-referrer"
              style={{ filter: REALM_BACKDROPS[id].filter }}
              className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
                isActive ? 'opacity-55' : 'opacity-0'
              }`}
            />
          );
        })}
      </div>

      {/* High-Contrast Dark Abyssal Scrim */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: config.scrim }}
      />

      {/* Subtle Holographic System Grid */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(var(--sys-glow-rgb), 0.7) 1px, transparent 1px), linear-gradient(to bottom, rgba(var(--sys-glow-rgb), 0.7) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse 80% 65% at 50% 25%, black 15%, transparent 82%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 65% at 50% 25%, black 15%, transparent 82%)',
        }}
      />

      {/* Luminous Ambient System Core Glow */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          background: intenseCenterGlow
            ? `radial-gradient(ellipse 62% 48% at 50% 42%, ${config.centerCoreGlow} 0%, ${config.ambientGlow} 44%, transparent 74%)`
            : `radial-gradient(ellipse 72% 44% at 50% 0%, ${config.centerCoreGlow} 0%, ${config.ambientGlow} 50%, transparent 76%)`,
        }}
      />

      {/* Floating Mana / Shadow / Emergency Particles */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-90" />
    </div>
  );
}
