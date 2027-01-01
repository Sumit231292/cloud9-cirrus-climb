/**
 * Original generative score and SFX, synthesized with the Web Audio API.
 * No samples, no third-party music.
 */
export class SkyAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private wind: AudioBufferSourceNode | null = null;
  private drone: OscillatorNode[] = [];
  private arpTimer: number | null = null;
  private step = 0;
  private altitude = 0;
  muted = false;
  private started = false;

  constructor(muted: boolean) {
    this.muted = muted;
  }

  async unlock(): Promise<void> {
    const ctx = this.ensure();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.03);
    }
  }

  setAltitude(altitude: number): void {
    this.altitude = altitude;
  }

  startMusic(): void {
    const ctx = this.ensure();
    if (this.started) return;
    this.started = true;
    this.startWind(ctx);
    this.startDrone(ctx);
    this.scheduleArp();
  }

  stopMusic(): void {
    if (this.arpTimer !== null) {
      window.clearTimeout(this.arpTimer);
      this.arpTimer = null;
    }
    for (const osc of this.drone) {
      try {
        osc.stop();
      } catch {
        /* already stopped */
      }
    }
    this.drone = [];
    try {
      this.wind?.stop();
    } catch {
      /* already stopped */
    }
    this.wind = null;
    this.started = false;
  }

  playUi(): void {
    this.blip(660, 0.06, "triangle", 0.08);
  }

  playHit(combo: number): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1174.66];
    const freq = scale[Math.min(scale.length - 1, Math.max(0, combo - 1) % scale.length)] ?? 660;
    this.blip(freq, 0.09, "triangle", 0.16);
    this.blip(freq * 2, 0.05, "sine", 0.06);
  }

  playMiss(): void {
    this.blip(140, 0.12, "sawtooth", 0.08);
  }

  playStorm(): void {
    this.noiseBurst(0.22, 0.18);
    this.blip(90, 0.2, "square", 0.07);
  }

  playLayer(): void {
    this.chord([392, 523.25, 659.25], 0.35);
  }

  playCountdown(n: number): void {
    this.blip(n === 0 ? 784 : 440 + n * 40, 0.12, "square", 0.1);
  }

  playEnd(high: boolean): void {
    if (high) this.chord([523.25, 659.25, 783.99, 1046.5], 0.7);
    else this.chord([349.23, 440, 523.25], 0.5);
  }

  playExpire(): void {
    this.blip(220, 0.05, "sine", 0.04);
  }

  private ensure(): AudioContext {
    if (!this.ctx) {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      const musicGain = ctx.createGain();
      const sfxGain = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.9;
      musicGain.gain.value = 0.28;
      sfxGain.gain.value = 0.7;
      musicGain.connect(master);
      sfxGain.connect(master);
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
      this.musicGain = musicGain;
      this.sfxGain = sfxGain;
    }
    return this.ctx;
  }

  private blip(freq: number, dur: number, type: OscillatorType, gain: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  private chord(freqs: number[], dur: number): void {
    for (const f of freqs) this.blip(f, dur, "triangle", 0.08);
  }

  private noiseBurst(dur: number, gain: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 480;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  private startWind(ctx: AudioContext): void {
    if (!this.musicGain) return;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
      data[i] = last;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 640;
    const g = ctx.createGain();
    g.gain.value = 0.35;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);
    src.start();
    this.wind = src;
  }

  private startDrone(ctx: AudioContext): void {
    if (!this.musicGain) return;
    const freqs = [110, 164.81, 196];
    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      g.gain.value = 0.045;
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start();
      this.drone.push(osc);
    }
  }

  private scheduleArp(): void {
    if (!this.ctx || !this.musicGain || !this.started) return;
    const t = Math.min(1, this.altitude / 9800);
    const interval = 280 - t * 90;
    const scale = [261.63, 329.63, 392.0, 493.88, 523.25, 659.25, 783.99];
    const freq = scale[this.step % scale.length] ?? 392;
    this.step += 1;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq * (this.step % 8 === 0 ? 0.5 : 1);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.07, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
    this.arpTimer = window.setTimeout(() => this.scheduleArp(), interval);
  }
}
