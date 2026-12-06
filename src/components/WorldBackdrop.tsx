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
      'radial-gradient(ellipse 78% 68% at 50% 45%, rgba(2, 12, 28, 0.28) 0%, rgba(1, 6, 16, 0.68) 72%, rgba(1, 3, 9, 0.88) 100%)',
    ambientGlow: 'rgba(0, 178, 255, 0.2)',
    centerCoreGlow: 'rgba(0, 166, 255, 0.26)',
    particleMode: 'mana',
  },
  ember: {
    src: emberImg,
    scrim:
      'radial-gradient(ellipse 76% 66% at 50% 46%, rgba(22, 8, 4, 0.26) 0%, rgba(12, 5, 4, 0.66) 74%, rgba(4, 2, 3, 0.88) 100%)',
    ambientGlow: 'rgba(255, 118, 28, 0.24)',
    centerCoreGlow: 'rgba(255, 138, 46, 0.3)',
    particleMode: 'ember',
  },
  void: {
    src: voidImg,
    scrim:
      'radial-gradient(ellipse 80% 70% at 50% 50%, rgba(10, 6, 26, 0.24) 0%, rgba(5, 3, 18, 0.64) 76%, rgba(1, 1, 8, 0.88) 100%)',
    ambientGlow: 'rgba(130, 82, 255, 0.25)',
    centerCoreGlow: 'rgba(148, 102, 255, 0.3)',
    particleMode: 'void',
  },
};

const REALM_ORDER: RealmTheme[] = ['abyssal', 'ember', 'void'];

interface WorldBackdropProps {
  realm: RealmTheme;
  /** Stronger center hologram spill light for Awakening / Modal focus */
  intenseCenterGlow?: boolean;
}

interface Particle {
  x: number;
  y: number;
  z: number; // depth 0.25..1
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
      const nx = (e.clientX / window.innerWidth - 0.5) * 2; // -1..1
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      pointerRef.current.targetX = nx;
      pointerRef.current.targetY = ny;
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
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = width < 768 ? 36 : 62;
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
        vx: (Math.random() - 0.5) * (0.18 + z * 0.28),
        vy:
          config.particleMode === 'ember'
            ? -(0.24 + z * 0.62)
            : -(0.14 + z * 0.45),
        radius: 0.9 + z * 2.2,
        alpha: 0.22 + Math.random() * 0.58,
        phase: Math.random() * Math.PI * 2,
        hue,
      };
    });

    const colorMap: Record<Particle['hue'], [string, string]> = {
      cyan: ['rgba(125, 232, 255, 0.95)', 'rgba(0, 140, 255, 0)'],
      ice: ['rgba(232, 250, 255, 0.95)', 'rgba(72, 212, 255, 0)'],
      ember: ['rgba(255, 152, 56, 0.98)', 'rgba(255, 62, 12, 0)'],
      gold: ['rgba(255, 224, 132, 0.95)', 'rgba(255, 136, 28, 0)'],
      violet: ['rgba(196, 146, 255, 0.98)', 'rgba(116, 56, 255, 0)'],
      indigo: ['rgba(130, 168, 255, 0.95)', 'rgba(74, 88, 255, 0)'],
    };

    let rafId = 0;
    let time = 0;

    const renderFrame = () => {
      time += 0.016;

      // Smooth camera parallax interpolation
      const p = pointerRef.current;
      p.curX += (p.targetX - p.curX) * 0.045;
      p.curY += (p.targetY - p.curY) * 0.045;

      if (bgLayerRef.current && !prefersReducedMotion) {
        const tx = -p.curX * 14;
        const ty = -p.curY * 10;
        bgLayerRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(1.06)`;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (!prefersReducedMotion) {
          pt.x += pt.vx + Math.sin(time * 0.7 + pt.phase) * 0.18 * pt.z;
          pt.y += pt.vy;
          if (pt.y < -20) {
            pt.y = height + 20;
            pt.x = Math.random() * width;
          }
          if (pt.x < -20) pt.x = width + 20;
          if (pt.x > width + 20) pt.x = -20;
        }

        const parallaxX = pt.x - p.curX * 26 * pt.z;
        const parallaxY = pt.y - p.curY * 18 * pt.z;
        const flicker = 0.65 + 0.35 * Math.sin(time * 2.1 + pt.phase);
        const r = pt.radius * (1.8 + pt.z * 1.4);

        const [inner, outer] = colorMap[pt.hue];
        const grad = ctx.createRadialGradient(parallaxX, parallaxY, 0, parallaxX, parallaxY, r * 2.6);
        grad.addColorStop(0, inner);
        grad.addColorStop(0.35, inner.replace(/0\.9[58]\)/, `${(pt.alpha * flicker * 0.58).toFixed(2)})`));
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
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#01040B]"
      aria-hidden="true"
    >
      {/* Crossfading Photorealistic Otherworldly Dungeon Environments with spatial parallax */}
      <div
        ref={bgLayerRef}
        className="absolute inset-0 will-change-transform"
        style={{ transform: 'scale(1.06)' }}
      >
        {REALM_ORDER.map((id) => {
          const isActive = id === realm;
          return (
            <img
              key={id}
              src={REALM_BACKDROPS[id].src}
              alt=""
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover object-center saturate-[1.12] contrast-[1.06] transition-opacity duration-700 ${
                isActive ? 'opacity-85' : 'opacity-0'
              }`}
            />
          );
        })}
      </div>

      {/* Measured Atmospheric Depth Scrim & Vignette for crisp holographic legibility */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: config.scrim }}
      />

      {/* Volumetric Hologram Light Spill radiating into the dungeon air */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          background: intenseCenterGlow
            ? `radial-gradient(ellipse 62% 52% at 50% 48%, ${config.centerCoreGlow} 0%, ${config.ambientGlow} 42%, transparent 74%)`
            : `radial-gradient(ellipse 72% 52% at 52% 24%, ${config.centerCoreGlow} 0%, ${config.ambientGlow} 48%, transparent 78%)`,
        }}
      />

      {/* Living Depth-Sorted Mana, Ember & Void Particle Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-95" />

      {/* Subtle cinematic optical lens vignette */}
      <div
        className="absolute inset-0"
        style={{
          boxShadow: 'inset 0 0 140px 28px rgba(0, 3, 10, 0.72)',
        }}
      />
    </div>
  );
}
