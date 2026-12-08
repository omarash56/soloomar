import type { AmbientTrackId } from '../types/system';

// 100% Offline Web Audio API Ambient Soundscape Engine for Focus Mode (#14)
class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: Array<{ stop: () => void }> = [];
  private currentTrack: AmbientTrackId = 'off';
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.ctx) {
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, kind: 'pink' | 'brown'): AudioBuffer {
    const seconds = 4;
    const sampleRate = ctx.sampleRate;
    const length = seconds * sampleRate;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (kind === 'brown') {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 2.8;
        }
      } else {
        // Paul Kellet pink noise filter
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;
        let b5 = 0;
        let b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
          b6 = white * 0.115926;
        }
      }
    }
    return buffer;
  }

  public stop(): void {
    const ctx = this.ctx;
    if (ctx && this.masterGain) {
      const now = ctx.currentTime;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
      } catch {
        // ignore
      }
    }
    const sources = this.activeSources;
    const nodes = this.activeNodes;
    this.activeSources = [];
    this.activeNodes = [];
    this.currentTrack = 'off';

    window.setTimeout(() => {
      for (const s of sources) {
        try {
          s.stop();
        } catch {
          // ignore
        }
      }
      for (const n of nodes) {
        try {
          n.disconnect();
        } catch {
          // ignore
        }
      }
    }, 220);
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain && this.currentTrack !== 'off') {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.volume * 0.45), now, 0.06);
    }
  }

  public play(track: AmbientTrackId, volume = this.volume): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (track === 'off') {
      this.stop();
      return;
    }
    if (track === this.currentTrack) {
      this.setVolume(this.volume);
      return;
    }

    // Stop previous nodes cleanly first
    for (const s of this.activeSources) {
      try {
        s.stop();
      } catch {
        // ignore
      }
    }
    for (const n of this.activeNodes) {
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeSources = [];
    this.activeNodes = [];

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.currentTrack = track;

    if (track === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink');
      src.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1150;
      bandpass.Q.value = 0.65;

      const lowshelf = ctx.createBiquadFilter();
      lowshelf.type = 'lowshelf';
      lowshelf.frequency.value = 320;
      lowshelf.gain.value = 4;

      // Gentle rain swell LFO
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(bandpass.frequency);

      src.connect(bandpass);
      bandpass.connect(lowshelf);
      lowshelf.connect(this.masterGain);

      src.start();
      lfo.start();
      this.activeSources.push(src, lfo);
      this.activeNodes.push(src, bandpass, lowshelf, lfo, lfoGain);
    } else if (track === 'brown') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown');
      src.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 420;
      lowpass.Q.value = 0.7;

      src.connect(lowpass);
      lowpass.connect(this.masterGain);

      src.start();
      this.activeSources.push(src);
      this.activeNodes.push(src, lowpass);
    } else if (track === 'dungeon') {
      // Deep atmospheric Abyssal Dungeon harmonic drone
      const freqs = [55, 82.41, 110, 164.81];
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      filter.Q.value = 1.2;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.08;
      lfoGain.gain.value = 95;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.activeSources.push(lfo);
      this.activeNodes.push(filter, lfo, lfoGain);

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        g.gain.value = idx === 0 ? 0.28 : 0.14 / (idx + 1);
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.activeSources.push(osc);
        this.activeNodes.push(osc, g);
      });

      filter.connect(this.masterGain);
    } else if (track === 'alpha') {
      // Gentle 10Hz Alpha Focus pad (warm 200Hz + 210Hz stereo/harmonic beat)
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const padGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      oscA.type = 'sine';
      oscB.type = 'sine';
      sub.type = 'sine';
      oscA.frequency.value = 200;
      oscB.frequency.value = 210;
      sub.frequency.value = 100;

      padGain.gain.value = 0.22;
      filter.type = 'lowpass';
      filter.frequency.value = 460;

      oscA.connect(padGain);
      oscB.connect(padGain);
      sub.connect(padGain);
      padGain.connect(filter);
      filter.connect(this.masterGain);

      oscA.start();
      oscB.start();
      sub.start();
      this.activeSources.push(oscA, oscB, sub);
      this.activeNodes.push(oscA, oscB, sub, padGain, filter);
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.volume * 0.45), now, 0.25);
  }
}

export const ambientAudio = new AmbientSoundEngine();
