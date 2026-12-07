import React, { useEffect, useRef } from 'react';
import type { RealmTheme } from '../types/system';
import abyssalImg from '../assets/images/realm_abyssal_dungeon_1796554637150.jpg';
import emberImg from '../assets/images/realm_ember_dungeon_1796554645138.jpg';
import voidImg from '../assets/images/realm_void_gate_1796554640318.jpg';

export const REALM_BACKDROPS: Record<
  RealmTheme,
  {
    src: string;
    scrim: string;
    ambientGlow: string;
    centerCoreGlow: string;
    particleMode: 'mana' | 'ember' | 'void';
  }
> = {
  abyssal: {
    src: abyssalImg,
    scrim:
      'radial-gradient(ellipse 80% 70% at 50% 35%, rgba(9, 13, 22, 0.72) 0%, rgba(9, 11, 16, 0.88) 70%, rgba(7, 9, 14, 0.96) 100%)',
    ambientGlow: 'rgba(56, 189, 248, 0.08)',
    centerCoreGlow: 'rgba(56, 189, 248, 0.12)',
    particleMode: 'mana',
  },
  ember: {
    src: emberImg,
    scrim:
      'radial-gradient(ellipse 80% 70% at 50% 35%, rgba(18, 11, 9, 0.74) 0%, rgba(11, 9, 10, 0.89) 70%, rgba(8, 7, 9, 0.96) 100%)',
    ambientGlow: 'rgba(251, 146, 60, 0.09)',
    centerCoreGlow: 'rgba(251, 146, 60, 0.13)',
    particleMode: 'ember',
  },
  void: {
    src: voidImg,
    scrim:
      'radial-gradient(ellipse 80% 70% at 50% 35%, rgba(12, 11, 24, 0.74) 0%, rgba(9, 10, 18, 0.89) 70%, rgba(7, 8, 14, 0.96) 100%)',
    ambientGlow: 'rgba(129, 140, 248, 0.09)',
    centerCoreGlow: 'rgba(129, 140, 248, 0.14)',
    particleMode: 'void',
  },
};

const REALM_ORDER: RealmTheme[] = ['abyssal', 'ember', 'void'];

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
  hue: 'cyan' | 'ice' | 'ember' | 'gold' | 'violet' | 'indigo';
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

    // Subtle, calm particle count for Linear-like elegance without visual clutter
    const count = width < 768 ? 18 : 30;
    const particles: Particle[] = Array.from({ length: count }, () => {
      const z = 0.25 + Math.random() * 0.75;
      let hue: Particle['hue'] = Math.random() > 0.35 ? 'cyan' : 'ice';
      if (config.particleMode === 'ember') {
        const r = Math.random();
        hue = r < 0.62 ? 'ember' : r < 0.9 ? 'gold' : 'ice';
      } else if (config.particleMode === 'void') {
        const r = Math.random();
        hue = r < 0.52 ? 'violet' : r < 0.82 ? 'indigo' : 'ice';
      }
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z,
        vx: (Math.random() - 0.5) * (0.12 + z * 0.18),
        vy: config.particleMode === 'ember' ? -(0.16 + z * 0.36) : -(0.1 + z * 0.26),
        radius: 0.7 + z * 1.4,
        alpha: 0.14 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        hue,
      };
    });

    const colorMap: Record<Particle['hue'], [string, string]> = {
      cyan: ['rgba(125, 211, 252, 0.75)', 'rgba(56, 189, 248, 0)'],
      ice: ['rgba(224, 242, 254, 0.7)', 'rgba(56, 189, 248, 0)'],
      ember: ['rgba(251, 146, 60, 0.75)', 'rgba(234, 88, 12, 0)'],
      gold: ['rgba(253, 224, 71, 0.65)', 'rgba(245, 158, 11, 0)'],
      violet: ['rgba(167, 139, 250, 0.75)', 'rgba(124, 58, 237, 0)'],
      indigo: ['rgba(129, 140, 248, 0.7)', 'rgba(79, 70, 229, 0)'],
    };

    let rafId = 0;
    let time = 0;

    const renderFrame = () => {
      time += 0.014;
      const p = pointerRef.current;
      p.curX += (p.targetX - p.curX) * 0.04;
      p.curY += (p.targetY - p.curY) * 0.04;

      if (bgLayerRef.current && !prefersReducedMotion) {
        const tx = -p.curX * 8;
        const ty = -p.curY * 6;
        bgLayerRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(1.04)`;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (!prefersReducedMotion) {
          pt.x += pt.vx + Math.sin(time * 0.6 + pt.phase) * 0.12 * pt.z;
          pt.y += pt.vy;
          if (pt.y < -16) {
            pt.y = height + 16;
            pt.x = Math.random() * width;
          }
          if (pt.x < -16) pt.x = width + 16;
          if (pt.x > width + 16) pt.x = -16;
        }

        const parallaxX = pt.x - p.curX * 14 * pt.z;
        const parallaxY = pt.y - p.curY * 10 * pt.z;
        const flicker = 0.7 + 0.3 * Math.sin(time * 1.8 + pt.phase);
        const r = pt.radius * (1.6 + pt.z);

        const [inner, outer] = colorMap[pt.hue];
        const grad = ctx.createRadialGradient(parallaxX, parallaxY, 0, parallaxX, parallaxY, r * 2.4);
        grad.addColorStop(0, inner);
        grad.addColorStop(0.4, inner.replace(/0\.\d+\)/, `${(pt.alpha * flicker * 0.45).toFixed(2)})`));
        grad.addColorStop(1, outer);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(parallaxX, parallaxY, r * 2.4, 0, Math.PI * 2);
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
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#090B10]"
      aria-hidden="true"
    >
      {/* Subtle atmospheric backdrop images with measured high-contrast scrim */}
      <div
        ref={bgLayerRef}
        className="absolute inset-0 will-change-transform"
        style={{ transform: 'scale(1.04)' }}
      >
        {REALM_ORDER.map((id) => {
          const isActive = id === realm;
          return (
            <img
              key={id}
              src={REALM_BACKDROPS[id].src}
              alt=""
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
                isActive ? 'opacity-35' : 'opacity-0'
              }`}
            />
          );
        })}
      </div>

      {/* Measured Atmospheric Scrim ensuring WCAG AA contrast across all panels */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: config.scrim }}
      />

      {/* Subtle top radial ambient light (Linear-style spatial horizon glow) */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          background: intenseCenterGlow
            ? `radial-gradient(ellipse 58% 45% at 50% 42%, ${config.centerCoreGlow} 0%, ${config.ambientGlow} 42%, transparent 72%)`
            : `radial-gradient(ellipse 68% 40% at 50% 0%, ${config.centerCoreGlow} 0%, ${config.ambientGlow} 48%, transparent 75%)`,
        }}
      />

      {/* Calm depth-sorted ambient particles */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-70" />
    </div>
  );
}
