// Cinematic Solo Leveling holographic Web Audio API synthesizer (no external assets required)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playResonantTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume = 0.06,
  type: OscillatorType = 'sine',
  slideToFreq?: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideToFreq) {
    osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + Math.min(0.03, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

export function playSystemSound(
  kind: 'awaken' | 'pass' | 'level_up' | 'focus_done' | 'fail' | 'notify' | 'select',
  enabled: boolean
) {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (kind === 'select') {
      // Crisp crystalline hologram glass chime
      playResonantTone(ctx, 1180, 0, 0.08, 0.03, 'sine', 1420);
      playResonantTone(ctx, 2360, 0.01, 0.06, 0.015, 'triangle');
    } else if (kind === 'awaken') {
      // Deep dimensional gate hum + crystalline holographic activation chord
      playResonantTone(ctx, 82.41, 0, 0.9, 0.08, 'sine', 65.41);
      playResonantTone(ctx, 440, 0.02, 0.35, 0.055, 'triangle');
      playResonantTone(ctx, 659.25, 0.12, 0.45, 0.06, 'sine');
      playResonantTone(ctx, 880, 0.22, 0.55, 0.05, 'sine');
      playResonantTone(ctx, 1318.5, 0.28, 0.65, 0.035, 'triangle');
    } else if (kind === 'pass') {
      playResonantTone(ctx, 523.25, 0, 0.18, 0.055, 'sine');
      playResonantTone(ctx, 659.25, 0.08, 0.24, 0.06, 'sine');
      playResonantTone(ctx, 1046.5, 0.16, 0.36, 0.05, 'triangle');
    } else if (kind === 'level_up') {
      // Iconic sub-bass surge + ascending holographic harmonic chime
      playResonantTone(ctx, 98.0, 0, 1.0, 0.085, 'sine', 130.81);
      playResonantTone(ctx, 392.0, 0, 0.22, 0.065, 'triangle');
      playResonantTone(ctx, 523.25, 0.1, 0.24, 0.07, 'triangle');
      playResonantTone(ctx, 659.25, 0.2, 0.28, 0.07, 'sine');
      playResonantTone(ctx, 783.99, 0.32, 0.45, 0.08, 'sine');
      playResonantTone(ctx, 1046.5, 0.44, 0.72, 0.065, 'sine');
      playResonantTone(ctx, 1567.98, 0.5, 0.78, 0.035, 'triangle');
    } else if (kind === 'focus_done') {
      playResonantTone(ctx, 587.33, 0, 0.26, 0.06, 'sine');
      playResonantTone(ctx, 880.0, 0.15, 0.44, 0.065, 'sine');
      playResonantTone(ctx, 1174.66, 0.24, 0.5, 0.035, 'triangle');
    } else if (kind === 'notify') {
      // Sharp Solo Leveling [!] Notification hologram materialize chime
      playResonantTone(ctx, 110, 0, 0.35, 0.05, 'sine');
      playResonantTone(ctx, 880, 0, 0.14, 0.055, 'sine');
      playResonantTone(ctx, 1318.5, 0.08, 0.32, 0.06, 'triangle');
      playResonantTone(ctx, 1760, 0.14, 0.36, 0.03, 'sine');
    } else if (kind === 'fail') {
      playResonantTone(ctx, 293.66, 0, 0.2, 0.055, 'sawtooth', 246.94);
      playResonantTone(ctx, 220.0, 0.14, 0.28, 0.045, 'sawtooth', 185.0);
    }
  } catch {
    // Ignore Web Audio errors when autoplay is blocked
  }
}
