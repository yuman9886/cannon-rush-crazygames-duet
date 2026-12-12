export type BgmTrack = 'none' | 'lobby' | 'battle' | 'boss';

// Lightweight procedural Web Audio synthesizer (zero external assets, crash-safe)
/** 'suspended' everywhere, plus iOS Safari's non-standard 'interrupted' state. */
function needsResume(c: AudioContext): boolean {
  const st = c.state as string;
  return st !== 'running' && st !== 'closed';
}

class SoundFX {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastAt: Record<string, number> = {};
  private feverStep = 0;

  // Procedural 0 KB BGM engine
  private bgmGain: GainNode | null = null;
  private bgmTrack: BgmTrack = 'none';
  private bgmDucked = false;
  private bgmHidden = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmNextTime = 0;

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m) {
      this.stopBgmScheduler();
      if (this.bgmGain && this.ctx) {
        try {
          this.bgmGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
        } catch {
          // ignore
        }
      }
    } else if (this.bgmTrack !== 'none' && !this.bgmHidden) {
      this.ensureCtx();
      this.updateBgmGain();
      this.startBgmScheduler();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Resume the AudioContext after the browser paused it (iOS Safari reports 'interrupted' after a call,
   * Siri or another app took the audio). Called on every touchend/click, as CrazyGames asks.
   */
  public resumeIfNeeded(): void {
    const c = this.ctx;
    if (!c || this.muted || this.bgmHidden || !needsResume(c)) return;
    c.resume()
      .then(() => {
        if (this.bgmTrack !== 'none') {
          this.bgmNextTime = c.currentTime + 0.05;
          this.updateBgmGain();
          this.startBgmScheduler();
        }
      })
      .catch(() => {});
  }

  public unlock(): void {
    if (this.muted) return;
    const c = this.ensureCtx();
    if (c && needsResume(c)) {
      c.resume().catch(() => {});
    }
    if (c && this.bgmTrack !== 'none' && !this.bgmHidden) {
      this.updateBgmGain();
      this.startBgmScheduler();
    }
  }

  public setBgmTrack(track: BgmTrack): void {
    if (this.bgmTrack === track) return;
    this.bgmTrack = track;
    this.bgmStep = 0;
    if (track === 'none') {
      this.stopBgmScheduler();
      if (this.bgmGain && this.ctx) {
        try {
          this.bgmGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
        } catch {
          // ignore
        }
      }
      return;
    }
    if (this.ctx && !this.muted && !this.bgmHidden) {
      this.bgmNextTime = this.ctx.currentTime + 0.04;
      this.updateBgmGain();
      this.startBgmScheduler();
    }
  }

  public setBgmDucked(ducked: boolean): void {
    if (this.bgmDucked === ducked) return;
    this.bgmDucked = ducked;
    this.updateBgmGain();
  }

  public setBgmPausedByVisibility(hidden: boolean): void {
    this.bgmHidden = hidden;
    if (hidden) {
      this.stopBgmScheduler();
      if (this.bgmGain && this.ctx) {
        try {
          this.bgmGain.gain.setValueAtTime(0, this.ctx.currentTime);
        } catch {
          // ignore
        }
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
      return;
    }
    if (!this.muted && this.ctx) {
      if (needsResume(this.ctx)) {
        this.ctx.resume().catch(() => {});
      }
      if (this.bgmTrack !== 'none') {
        this.bgmNextTime = this.ctx.currentTime + 0.05;
        this.updateBgmGain();
        this.startBgmScheduler();
      }
    }
  }

  private getTargetBgmGain(): number {
    if (this.muted || this.bgmHidden || this.bgmTrack === 'none') return 0;
    const base = this.bgmTrack === 'lobby' ? 0.032 : this.bgmTrack === 'boss' ? 0.048 : 0.042;
    return this.bgmDucked ? base * 0.5 : base;
  }

  private ensureBgmBus(c: AudioContext): GainNode | null {
    if (!this.bgmGain) {
      try {
        this.bgmGain = c.createGain();
        this.bgmGain.gain.setValueAtTime(this.getTargetBgmGain(), c.currentTime);
        this.bgmGain.connect(c.destination);
      } catch {
        return null;
      }
    }
    return this.bgmGain;
  }

  private updateBgmGain(): void {
    if (!this.ctx) return;
    const bus = this.ensureBgmBus(this.ctx);
    if (!bus) return;
    try {
      const now = this.ctx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(bus.gain.value, now);
      bus.gain.linearRampToValueAtTime(this.getTargetBgmGain(), now + 0.14);
    } catch {
      // ignore
    }
  }

  private stopBgmScheduler(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private startBgmScheduler(): void {
    if (this.muted || this.bgmHidden || this.bgmTrack === 'none' || !this.ctx || typeof window === 'undefined') return;
    this.ensureBgmBus(this.ctx);
    if (this.bgmNextTime < this.ctx.currentTime) {
      this.bgmNextTime = this.ctx.currentTime + 0.04;
    }
    if (this.bgmTimer !== null) return;
    this.bgmTimer = window.setInterval(() => this.tickBgmScheduler(), 35);
    this.tickBgmScheduler();
  }

  private tickBgmScheduler(): void {
    const c = this.ctx;
    if (!c || this.muted || this.bgmHidden || this.bgmTrack === 'none') {
      this.stopBgmScheduler();
      return;
    }
    if (needsResume(c)) return;
    const bus = this.ensureBgmBus(c);
    if (!bus) return;
    const bpm = this.bgmTrack === 'lobby' ? 92 : this.bgmTrack === 'boss' ? 136 : 124;
    const stepDur = 60 / bpm / 2; // 8th-note grid
    if (this.bgmNextTime < c.currentTime - 0.1) {
      this.bgmNextTime = c.currentTime + 0.03;
    }
    const horizon = c.currentTime + 0.14;
    while (this.bgmNextTime < horizon) {
      this.scheduleBgmStep(c, bus, this.bgmTrack, this.bgmStep, this.bgmNextTime, stepDur);
      this.bgmNextTime += stepDur;
      this.bgmStep++;
    }
  }

  private playBgmVoice(
    c: AudioContext,
    bus: GainNode,
    freq: number,
    t0: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    lpFreq?: number,
  ): void {
    if (freq <= 0) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.018, dur * 0.22));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      if (lpFreq) {
        const flt = c.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(lpFreq, t0);
        osc.connect(flt);
        flt.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(bus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // ignore
    }
  }

  private scheduleBgmStep(
    c: AudioContext,
    bus: GainNode,
    track: BgmTrack,
    step: number,
    t0: number,
    stepDur: number,
  ): void {
    if (track === 'lobby') {
      // 4 bars = 32 8th-note steps in D minor (Dm -> Bb -> C -> A7)
      const s = step % 32;
      const harp = [
        293.66, 349.23, 440.0, 587.33, 440.0, 349.23, 329.63, 440.0,
        233.08, 293.66, 349.23, 466.16, 349.23, 293.66, 349.23, 440.0,
        261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 392.0, 440.0,
        220.0, 277.18, 329.63, 440.0, 329.63, 293.66, 277.18, 329.63,
      ];
      this.playBgmVoice(c, bus, harp[s], t0, stepDur * 1.65, 'triangle', 0.85);
      if (s % 8 === 0) {
        const pad = [146.83, 116.54, 130.81, 110.0][Math.floor(s / 8)];
        this.playBgmVoice(c, bus, pad, t0, stepDur * 7.6, 'sine', 0.72);
      }
      return;
    }

    if (track === 'battle') {
      // 8 bars = 64 8th-note steps in D minor march
      const s = step % 64;
      const bar = Math.floor(s / 8);
      const bassRoots = [146.83, 146.83, 116.54, 130.81, 146.83, 174.61, 130.81, 110.0];
      const root = bassRoots[bar];
      const sub = s % 8;
      // Marching bass on 0, 2, 4, 6 with octave bounce
      if (sub % 2 === 0) {
        const f = sub === 2 || sub === 6 ? root * 1.5 : root;
        this.playBgmVoice(c, bus, f, t0, stepDur * 1.35, 'triangle', 0.88);
      }
      // Staccato brass motif (filtered sawtooth @ 1100Hz)
      const lead = [
        293.66, 0, 349.23, 0, 440.0, 0, 392.0, 349.23,
        440.0, 0, 0, 349.23, 329.63, 0, 293.66, 0,
        233.08, 0, 293.66, 0, 349.23, 0, 440.0, 349.23,
        392.0, 0, 329.63, 0, 261.63, 0, 329.63, 0,
        293.66, 0, 440.0, 0, 587.33, 0, 523.25, 440.0,
        523.25, 0, 440.0, 0, 349.23, 0, 440.0, 0,
        392.0, 0, 440.0, 0, 523.25, 0, 440.0, 392.0,
        329.63, 0, 277.18, 0, 220.0, 277.18, 329.63, 0,
      ];
      const lf = lead[s];
      if (lf > 0) {
        this.playBgmVoice(c, bus, lf, t0, stepDur * 0.85, 'sawtooth', 0.56, 1100);
      }
      return;
    }

    if (track === 'boss') {
      // 4 bars = 32 8th-note steps: urgent octave bass pulse + minor2nd / tritone tension
      const s = step % 32;
      const bar = Math.floor(s / 8);
      const pulseRoots = [73.42, 77.78, 73.42, 103.83]; // D2, Eb2 (b2), D2, Ab2 (tritone)
      const root = pulseRoots[bar];
      const freq = s % 2 === 0 ? root : root * 2;
      this.playBgmVoice(c, bus, freq, t0, stepDur * 0.82, 'sawtooth', 0.82, 780);
      const stab = [
        293.66, 0, 0, 311.13, 0, 0, 293.66, 0,
        311.13, 0, 0, 293.66, 0, 0, 277.18, 0,
        293.66, 0, 349.23, 0, 415.3, 0, 349.23, 0,
        415.3, 0, 392.0, 0, 311.13, 293.66, 277.18, 0,
      ];
      const sf = stab[s];
      if (sf > 0) {
        this.playBgmVoice(c, bus, sf, t0, stepDur * 0.9, 'sawtooth', 0.58, 1250);
      }
    }
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (needsResume(this.ctx) && !this.bgmHidden) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private canPlay(key: string, minGapMs: number): boolean {
    if (this.muted) return false;
    const now = performance.now ? performance.now() : Date.now();
    const prev = this.lastAt[key] ?? -1e9;
    if (now - prev < minGapMs) return false;
    this.lastAt[key] = now;
    return true;
  }

  private tone(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0,
  ): void {
    const c = this.ensureCtx();
    if (!c) return;
    try {
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), t0);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.012, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // ignore audio scheduling glitches
    }
  }

  public uiClick(): void {
    if (!this.canPlay('ui', 40)) return;
    this.tone(520, 680, 0.055, 'triangle', 0.08);
  }

  public fire(): void {
    if (!this.canPlay('fire', 110)) return;
    this.tone(210, 95, 0.075, 'triangle', 0.06);
  }

  public fireFever(): void {
    if (!this.canPlay('fireFever', 55)) return;
    const scale = [880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093];
    const freq = scale[this.feverStep % scale.length];
    this.feverStep++;
    this.tone(195, 72, 0.055, 'triangle', 0.095);
    this.tone(freq, freq * 1.18, 0.075, 'sine', 0.065);
    this.tone(freq * 1.5, freq * 1.5, 0.055, 'triangle', 0.04, 0.018);
  }

  public hit(): void {
    if (!this.canPlay('hit', 95)) return;
    this.tone(360 + Math.random() * 110, 180, 0.045, 'sine', 0.035);
  }

  public gate(): void {
    if (!this.canPlay('gate', 150)) return;
    this.tone(520, 780, 0.085, 'sine', 0.065);
  }

  public ropeBreak(): void {
    if (!this.canPlay('rope', 120)) return;
    this.tone(280, 560, 0.12, 'sawtooth', 0.08);
    this.tone(560, 880, 0.16, 'triangle', 0.09, 0.06);
  }

  public artillery(): void {
    if (!this.canPlay('artillery', 180)) return;
    this.tone(150, 52, 0.22, 'sawtooth', 0.11);
    this.tone(95, 42, 0.26, 'triangle', 0.1, 0.04);
  }

  public heroSpawn(): void {
    if (!this.canPlay('heroSpawn', 250)) return;
    this.tone(392, 392, 0.11, 'triangle', 0.1, 0);
    this.tone(523, 523, 0.12, 'triangle', 0.1, 0.09);
    this.tone(659, 784, 0.22, 'triangle', 0.11, 0.18);
  }

  public heroSwipe(): void {
    if (!this.canPlay('heroSwipe', 160)) return;
    this.tone(640, 210, 0.13, 'sawtooth', 0.075);
  }

  public bossWarn(): void {
    if (!this.canPlay('bossWarn', 400)) return;
    this.tone(140, 220, 0.26, 'sawtooth', 0.075, 0);
  }

  public behemothSlam(): void {
    if (!this.canPlay('behemothSlam', 250)) return;
    this.tone(110, 32, 0.38, 'triangle', 0.15, 0);
    this.tone(190, 55, 0.18, 'sawtooth', 0.09, 0.03);
  }

  public summonerCast(): void {
    if (!this.canPlay('summonerCast', 350)) return;
    this.tone(420, 680, 0.16, 'sine', 0.08, 0);
    this.tone(680, 340, 0.28, 'triangle', 0.08, 0.11);
  }

  public voidLand(): void {
    if (!this.canPlay('voidLand', 220)) return;
    this.tone(320, 95, 0.22, 'sawtooth', 0.1, 0);
    this.tone(780, 420, 0.16, 'sine', 0.07, 0.02);
  }

  public overlordWarn(): void {
    if (!this.canPlay('overlordWarn', 500)) return;
    this.tone(130, 92, 0.34, 'sawtooth', 0.13, 0);
    this.tone(195, 138, 0.34, 'triangle', 0.11, 0.04);
    this.tone(110, 74, 0.44, 'sawtooth', 0.14, 0.32);
    this.tone(260, 185, 0.38, 'sawtooth', 0.1, 0.34);
  }

  public bossKill(): void {
    if (!this.canPlay('bossKill', 250)) return;
    this.tone(330, 660, 0.14, 'triangle', 0.11, 0);
    this.tone(494, 988, 0.22, 'triangle', 0.11, 0.1);
  }

  public skillFreeze(): void {
    if (!this.canPlay('skFreeze', 200)) return;
    this.tone(980, 520, 0.18, 'sine', 0.1, 0);
    this.tone(1320, 880, 0.24, 'triangle', 0.09, 0.06);
  }

  public skillPoison(): void {
    if (!this.canPlay('skPoison', 200)) return;
    this.tone(240, 140, 0.16, 'triangle', 0.1, 0);
    this.tone(360, 210, 0.18, 'sine', 0.09, 0.08);
    this.tone(480, 290, 0.2, 'sine', 0.08, 0.16);
  }

  public skillSnipe(evolved = false): void {
    if (!this.canPlay('skillSnipe', 180)) return;
    this.tone(1800, 260, 0.14, 'sawtooth', 0.11, 0);
    this.tone(130, 42, 0.26, 'triangle', 0.14, 0.05);
    if (evolved) this.tone(2400, 880, 0.18, 'sine', 0.09, 0.02);
  }

  public skillMeteor(): void {
    if (!this.canPlay('skMeteor', 200)) return;
    this.tone(320, 68, 0.32, 'sawtooth', 0.13, 0);
    this.tone(180, 48, 0.36, 'triangle', 0.12, 0.08);
  }

  public cardOffer(): void {
    if (!this.canPlay('cardOffer', 220)) return;
    this.tone(440, 554, 0.11, 'triangle', 0.09, 0);
    this.tone(554, 659, 0.12, 'triangle', 0.09, 0.08);
    this.tone(659, 880, 0.18, 'sine', 0.1, 0.16);
  }

  public cardPick(): void {
    if (!this.canPlay('cardPick', 120)) return;
    this.tone(587, 784, 0.09, 'triangle', 0.1, 0);
    this.tone(880, 1175, 0.16, 'sine', 0.11, 0.07);
  }

  public win(): void {
    if (!this.canPlay('win', 400)) return;
    this.tone(523, 523, 0.12, 'triangle', 0.1, 0);
    this.tone(659, 659, 0.12, 'triangle', 0.1, 0.1);
    this.tone(784, 784, 0.14, 'triangle', 0.11, 0.2);
    this.tone(1046, 1046, 0.3, 'triangle', 0.12, 0.32);
  }

  public goblinLaugh(): void {
    if (!this.canPlay('goblinLaugh', 800)) return;
    const c = this.ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const delays = [0, 0.085, 0.165, 0.255, 0.35];
    const sweeps: ReadonlyArray<[number, number, number]> = [
      [520, 760, 480],
      [580, 860, 510],
      [640, 930, 540],
      [690, 990, 560],
      [760, 1140, 620],
    ];
    let noiseBuf: AudioBuffer | null = null;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * 0.028));
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let j = 0; j < len; j++) data[j] = Math.random() * 2 - 1;
    } catch {
      noiseBuf = null;
    }

    for (let i = 0; i < delays.length; i++) {
      const t0 = now + delays[i];
      const [fStart, fPeak, fEnd] = sweeps[i];
      const isLast = i === delays.length - 1;
      const dur = isLast ? 0.062 : 0.072;
      try {
        const osc = c.createOscillator();
        const f1 = c.createBiquadFilter();
        const f2 = c.createBiquadFilter();
        const g1 = c.createGain();
        const g2 = c.createGain();
        const master = c.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(fStart, t0);
        osc.frequency.exponentialRampToValueAtTime(fPeak, t0 + 0.028);
        osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);

        f1.type = 'bandpass';
        f1.frequency.setValueAtTime(880 + i * 42, t0);
        f1.Q.setValueAtTime(4.0, t0);

        f2.type = 'bandpass';
        f2.frequency.setValueAtTime(2250 + i * 100, t0);
        f2.Q.setValueAtTime(5.0, t0);

        g1.gain.setValueAtTime(0.85, t0);
        g2.gain.setValueAtTime(0.65, t0);

        master.gain.setValueAtTime(0.0001, t0);
        master.gain.linearRampToValueAtTime(0.115, t0 + 0.009);
        master.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

        osc.connect(f1);
        osc.connect(f2);
        f1.connect(g1);
        f2.connect(g2);
        g1.connect(master);
        g2.connect(master);
        master.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.015);

        if (noiseBuf) {
          const src = c.createBufferSource();
          src.buffer = noiseBuf;
          const nf = c.createBiquadFilter();
          nf.type = 'bandpass';
          nf.frequency.setValueAtTime(2800, t0);
          nf.Q.setValueAtTime(2.5, t0);
          const ng = c.createGain();
          ng.gain.setValueAtTime(0.0001, t0);
          ng.gain.linearRampToValueAtTime(0.035, t0 + 0.005);
          ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.025);
          src.connect(nf);
          nf.connect(ng);
          ng.connect(c.destination);
          src.start(t0);
          src.stop(t0 + 0.028);
        }
      } catch {
        // ignore audio errors
      }
    }
    this.tone(1975, 2637, 0.085, 'sine', 0.058, 0.43);
    this.tone(2637, 3520, 0.11, 'sine', 0.048, 0.49);
  }

  public goblinKill(): void {
    if (!this.canPlay('goblinKill', 300)) return;
    const notes = [587, 784, 1046, 1568];
    for (let i = 0; i < notes.length; i++) {
      const f = notes[i];
      const d = i * 0.065;
      const dur = i === notes.length - 1 ? 0.24 : 0.11;
      this.tone(f, f * 1.02, dur, 'triangle', 0.095, d);
      this.tone(f * 2, f * 2, dur * 0.85, 'sine', 0.045, d + 0.01);
    }
  }

  public synergyEvolve(): void {
    if (!this.canPlay('synergyEvolve', 300)) return;
    const notes = [523, 659, 784, 1046];
    for (let i = 0; i < notes.length; i++) {
      const f = notes[i];
      const d = i * 0.068;
      const dur = i === notes.length - 1 ? 0.34 : 0.14;
      this.tone(f, f * 1.015, dur, 'triangle', 0.095, d);
      this.tone(f * 2, f * 2, dur * 0.85, 'sine', 0.05, d + 0.01);
    }
  }

  public chainLightning(): void {
    if (!this.canPlay('chainLightning', 160)) return;
    this.tone(1450, 520, 0.11, 'sawtooth', 0.07, 0);
    this.tone(2200, 980, 0.09, 'triangle', 0.055, 0.025);
  }

  public bannerRally(): void {
    if (!this.canPlay('bannerRally', 280)) return;
    this.tone(440, 554, 0.18, 'triangle', 0.075, 0);
    this.tone(659, 880, 0.18, 'sine', 0.075, 0.04);
  }

  public gateSwap(): void {
    if (!this.canPlay('gateSwap', 300)) return;
    this.tone(520, 780, 0.09, 'sine', 0.065, 0);
    this.tone(780, 1040, 0.11, 'triangle', 0.065, 0.07);
  }

  public twinBossWarn(): void {
    if (!this.canPlay('twinBossWarn', 600)) return;
    this.tone(110, 82, 0.42, 'sawtooth', 0.12, 0);
    this.tone(165, 124, 0.42, 'triangle', 0.1, 0);
    this.tone(98, 73, 0.45, 'sawtooth', 0.13, 0.36);
    this.tone(147, 110, 0.45, 'triangle', 0.1, 0.36);
  }

  public thunderStrike(): void {
    if (!this.canPlay('thunderStrike', 260)) return;
    this.tone(95, 34, 0.36, 'triangle', 0.14, 0);
    this.tone(920, 180, 0.12, 'sawtooth', 0.095, 0);
  }

  public bomberFuseWarn(): void {
    if (!this.canPlay('bomberFuseWarn', 220)) return;
    this.tone(880, 1320, 0.09, 'square', 0.075, 0);
  }

  public lose(): void {
    if (!this.canPlay('lose', 400)) return;
    this.tone(330, 294, 0.16, 'sawtooth', 0.09, 0);
    this.tone(277, 220, 0.2, 'sawtooth', 0.09, 0.16);
    this.tone(196, 130, 0.34, 'triangle', 0.1, 0.34);
  }
}

export const sfx = new SoundFX();
