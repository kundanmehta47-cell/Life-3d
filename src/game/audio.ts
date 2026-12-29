import { type RadioStationId } from './types';

/**
 * Rich procedural Web Audio engine for Suncoast Vice:
 * - Multi-oscillator RPM-curved engine rumble + turbo boost hiss
 * - Live tire drift screech noise scaled to slip speed
 * - Subtle coastal ocean surf ambience swelling continuously
 * - Punchy layered foley (door slam, jump/land, ocean splash, metal hood hit, dynamic crash, crisp melee combo)
 * - 3 fuller procedural radio stations (Sunset FM, Palm Lo-Fi, Coastal Bass)
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // Dual-layer engine rumble
  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  // Live tire drift screech loop
  private screechFilter: BiquadFilterNode | null = null;
  private screechGain: GainNode | null = null;

  // Coastal ocean surf ambience loop
  private surfFilter: BiquadFilterNode | null = null;
  private surfGain: GainNode | null = null;

  // Police siren wail loop
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private noiseSources: AudioBufferSourceNode[] = [];
  private muted = false;
  private radioStation: RadioStationId = 'off';
  private radioTimer: number | null = null;
  private radioStep = 0;

  unlock() {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      // Master compressor for punchy, distortion-free mix
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.48;
      this.masterGain.connect(comp);

      // Shared 2-second white noise buffer for surf, screech, gunfire, crashes & whooshes
      const len = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const nd = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;

      // Dual-oscillator layered engine growl
      this.engineOscA = this.ctx.createOscillator();
      this.engineOscA.type = 'sawtooth';
      this.engineOscB = this.ctx.createOscillator();
      this.engineOscB.type = 'triangle';
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 210;
      this.engineFilter.Q.value = 2.2;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOscA.connect(this.engineFilter);
      this.engineOscB.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);
      this.engineOscA.start();
      this.engineOscB.start();

      // Live tire drift screech loop
      const screechSrc = this.ctx.createBufferSource();
      screechSrc.buffer = this.noiseBuffer;
      screechSrc.loop = true;
      this.screechFilter = this.ctx.createBiquadFilter();
      this.screechFilter.type = 'bandpass';
      this.screechFilter.frequency.value = 1550;
      this.screechFilter.Q.value = 8.5;
      this.screechGain = this.ctx.createGain();
      this.screechGain.gain.value = 0;
      screechSrc.connect(this.screechFilter);
      this.screechFilter.connect(this.screechGain);
      this.screechGain.connect(this.masterGain);
      screechSrc.start();
      this.noiseSources.push(screechSrc);

      // Gentle ambient coastal surf / ocean breeze
      const surfSrc = this.ctx.createBufferSource();
      surfSrc.buffer = this.noiseBuffer;
      surfSrc.loop = true;
      this.surfFilter = this.ctx.createBiquadFilter();
      this.surfFilter.type = 'lowpass';
      this.surfFilter.frequency.value = 280;
      this.surfGain = this.ctx.createGain();
      this.surfGain.gain.value = 0.025;
      surfSrc.connect(this.surfFilter);
      this.surfFilter.connect(this.surfGain);
      this.surfGain.connect(this.masterGain);
      surfSrc.start();
      this.noiseSources.push(surfSrc);

      // Two-tone coastal police siren loop
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenOsc.type = 'sawtooth';
      const sirenFilter = this.ctx.createBiquadFilter();
      sirenFilter.type = 'bandpass';
      sirenFilter.frequency.value = 920;
      sirenFilter.Q.value = 1.8;
      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.value = 0;
      this.sirenOsc.connect(sirenFilter);
      sirenFilter.connect(this.sirenGain);
      this.sirenGain.connect(this.masterGain);
      this.sirenOsc.start();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.syncRadioLoop();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.48, this.ctx.currentTime, 0.04);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setRadioStation(station: RadioStationId) {
    this.radioStation = station;
    this.radioStep = 0;
    this.syncRadioLoop();
  }

  getRadioStation(): RadioStationId {
    return this.radioStation;
  }

  private syncRadioLoop() {
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
    if (this.radioStation === 'off' || !this.ctx) return;

    const intervalMs = this.radioStation === 'bass' ? 235 : this.radioStation === 'sunset' ? 265 : 320;
    this.radioTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const step = this.radioStep++;

      if (this.radioStation === 'sunset') {
        // Warm 80s synthwave arpeggio + sub bass + crisp hat
        const notes = [220, 261.63, 329.63, 392, 440, 392, 329.63, 246.94];
        const freq = notes[step % notes.length];
        this.playTone(freq, 'sawtooth', 0.21, 0.052, 1050, t);
        if (step % 2 === 1) this.playHat(t, 0.028);
        if (step % 4 === 0) {
          this.playKick(t, 0.11);
          this.playTone(freq * 0.25, 'sawtooth', 0.34, 0.075, 280, t);
        }
        if (step % 8 === 4) this.playSnare(t, 0.045);
      } else if (this.radioStation === 'lofi') {
        // Lush coastal Rhodes chord pad + gentle shaker + lead pluck
        const chords = [
          [261.63, 329.63, 392, 493.88],
          [220, 261.63, 329.63, 392],
          [174.61, 220, 261.63, 329.63],
          [196, 246.94, 293.66, 392],
        ];
        if (step % 4 === 0) {
          const ch = chords[Math.floor(step / 4) % chords.length];
          ch.forEach((f) => this.playTone(f, 'triangle', 0.85, 0.028, 1000, t));
          this.playKick(t, 0.065);
        }
        if (step % 2 === 1) this.playHat(t, 0.018);
        if (step % 4 === 2) this.playSnare(t, 0.028);
        if (step % 2 === 0) {
          const lead = [523.25, 659.25, 587.33, 493.88, 440, 523.25];
          this.playTone(lead[(step / 2) % lead.length], 'sine', 0.24, 0.026, 1500, t);
        }
      } else if (this.radioStation === 'bass') {
        // Punchy night-drive club groove
        const bassNotes = [55, 55, 65.41, 73.42, 55, 55, 82.41, 73.42];
        if (step % 2 === 0) this.playKick(t, 0.14);
        if (step % 2 === 1) this.playHat(t, 0.042);
        if (step % 4 === 2) this.playSnare(t, 0.06);
        this.playTone(bassNotes[step % bassNotes.length], 'sawtooth', 0.2, 0.095, 520, t);
      }
    }, intervalMs);
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    dur: number,
    vol: number,
    cutoff: number,
    when: number,
  ) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(cutoff, when);
    gain.gain.setValueAtTime(vol, when);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + dur);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  private playNoiseBurst(dur: number, vol: number, freq: number, type: BiquadFilterType, Q = 1.2, when?: number) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = when ?? this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.setValueAtTime(freq, now);
    filt.Q.setValueAtTime(Q, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.1, dur + 0.02);
  }

  private playKick(when: number, vol: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(155, when);
    osc.frequency.exponentialRampToValueAtTime(38, when + 0.14);
    gain.gain.setValueAtTime(vol, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.17);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + 0.18);
  }

  private playSnare(when: number, vol: number) {
    this.playNoiseBurst(0.11, vol, 1800, 'highpass', 1.0, when);
    this.playTone(190, 'triangle', 0.07, vol * 0.65, 650, when);
  }

  private playHat(when: number, vol: number) {
    this.playNoiseBurst(0.045, vol, 7200, 'highpass', 1.4, when);
  }

  updateLoops(
    inVehicle: boolean,
    speedRatio: number,
    sirenLevel: number,
    timeSec: number,
    driftRatio = 0,
    isBoosting = false,
    oceanProximity = 0.5,
  ) {
    if (
      !this.ctx ||
      !this.engineOscA ||
      !this.engineOscB ||
      !this.engineFilter ||
      !this.engineGain ||
      !this.sirenOsc ||
      !this.sirenGain ||
      !this.screechGain ||
      !this.screechFilter ||
      !this.surfGain ||
      !this.surfFilter
    ) {
      return;
    }

    const now = this.ctx.currentTime;

    // Realistic automatic 4-gear RPM curve
    if (inVehicle) {
      const clamped = Math.max(0, Math.min(1.25, speedRatio));
      const gearMod = clamped < 0.28 ? clamped / 0.28 : clamped < 0.56 ? (clamped - 0.28) / 0.28 : clamped < 0.85 ? (clamped - 0.56) / 0.29 : (clamped - 0.85) / 0.4;
      const baseFreq = 46 + gearMod * 64 + clamped * 54 + (isBoosting ? 24 : 0);
      this.engineOscA.frequency.setTargetAtTime(baseFreq, now, 0.06);
      this.engineOscB.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(220 + gearMod * 420 + clamped * 280 + (isBoosting ? 420 : 0), now, 0.08);
      this.engineGain.gain.setTargetAtTime(0.09 + clamped * 0.075 + (isBoosting ? 0.04 : 0), now, 0.07);
    } else {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
    }

    // Tire drift squeal
    const sq = inVehicle ? Math.max(0, Math.min(1, driftRatio)) : 0;
    this.screechFilter.frequency.setTargetAtTime(1380 + sq * 520, now, 0.05);
    this.screechGain.gain.setTargetAtTime(sq * 0.14, now, 0.05);

    // Coastal surf swells continuously in stereo space
    const waveSwell = 0.5 + 0.5 * Math.sin(timeSec * 0.52);
    const surfVol = (0.015 + oceanProximity * 0.035) * (0.65 + waveSwell * 0.55);
    this.surfFilter.frequency.setTargetAtTime(210 + waveSwell * 260, now, 0.25);
    this.surfGain.gain.setTargetAtTime(inVehicle ? surfVol * 0.4 : surfVol, now, 0.2);

    // Two-tone pulsing police siren
    if (sirenLevel > 0.02) {
      const wail = 620 + Math.sin(timeSec * 5.6) * 240;
      this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.04);
      this.sirenGain.gain.setTargetAtTime(0.06 * Math.min(1, sirenLevel), now, 0.08);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.1);
    }
  }

  silenceLoops() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.engineGain?.gain.setTargetAtTime(0, now, 0.04);
    this.screechGain?.gain.setTargetAtTime(0, now, 0.04);
    this.sirenGain?.gain.setTargetAtTime(0, now, 0.04);
    this.surfGain?.gain.setTargetAtTime(0, now, 0.06);
  }

  playShot(heavy = false) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playNoiseBurst(heavy ? 0.16 : 0.1, heavy ? 0.36 : 0.24, heavy ? 1100 : 1900, 'lowpass', 1.2, now);
    this.playNoiseBurst(0.05, heavy ? 0.2 : 0.14, 3400, 'highpass', 1.0, now);
    this.playKick(now, heavy ? 0.26 : 0.16);
  }

  playPunch(uppercut = false) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const pitch = 0.92 + Math.random() * 0.16;
    // Air whoosh + sub-bass body thud + crisp slap crack
    this.playNoiseBurst(0.09, 0.14, uppercut ? 950 : 1350, 'bandpass', 1.8, now);
    this.playKick(now + 0.02, uppercut ? 0.28 : 0.2);
    this.playTone((uppercut ? 145 : 118) * pitch, 'triangle', 0.11, 0.24, 520, now + 0.01);
  }

  playMetalHit() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playKick(now, 0.2);
    this.playTone(340 + Math.random() * 90, 'square', 0.09, 0.08, 1200, now);
    this.playNoiseBurst(0.08, 0.18, 2600, 'bandpass', 2.4, now);
  }

  playDoorSlam() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playKick(now, 0.24);
    this.playNoiseBurst(0.075, 0.18, 920, 'bandpass', 1.5, now);
  }

  playJump() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playTone(170, 'sine', 0.11, 0.08, 700, now);
    this.playNoiseBurst(0.07, 0.07, 680, 'bandpass', 1.5, now);
  }

  playLand() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playKick(now, 0.12);
    this.playNoiseBurst(0.06, 0.08, 520, 'lowpass', 1.0, now);
  }

  playSplash() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playNoiseBurst(0.28, 0.2, 1100, 'bandpass', 1.0, now);
    this.playNoiseBurst(0.18, 0.14, 2400, 'highpass', 0.8, now + 0.03);
  }

  playHorn() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playTone(392, 'sawtooth', 0.26, 0.12, 1450, now);
    this.playTone(493.88, 'sawtooth', 0.26, 0.11, 1450, now);
  }

  playFootstep() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const pitch = 0.88 + Math.random() * 0.24;
    this.playTone(76 * pitch, 'sine', 0.05, 0.05, 210, now);
    this.playNoiseBurst(0.035, 0.038, 1200 * pitch, 'bandpass', 1.4, now);
  }

  playCash() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playTone(880, 'sine', 0.12, 0.14, 2800, now);
    this.playTone(1174.66, 'sine', 0.22, 0.14, 3200, now + 0.065);
    this.playTone(1760, 'sine', 0.16, 0.08, 3600, now + 0.13);
  }

  playMissionComplete() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 'triangle', 0.34, 0.14, 2600, now + i * 0.09);
    });
  }

  playClick() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    this.playTone(980, 'triangle', 0.045, 0.07, 2600, this.ctx.currentTime);
  }

  playCrash(intensity = 0.6) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const amt = Math.max(0.25, Math.min(1.2, intensity));
    this.playKick(now, 0.28 * amt);
    this.playNoiseBurst(0.24, 0.32 * amt, 1450, 'bandpass', 1.0, now);
    this.playNoiseBurst(0.14, 0.18 * amt, 4200, 'highpass', 1.2, now + 0.02);
    this.playTone(86, 'sawtooth', 0.2, 0.13 * amt, 320, now);
  }

  playExplosion() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Deep cinematic sub-bass shockwave boom
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.68);
    gain.gain.setValueAtTime(0.46, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.9);
    // Layered blast fireball roar + high debris crackle
    this.playNoiseBurst(0.95, 0.44, 420, 'lowpass', 0.7, now);
    this.playNoiseBurst(0.55, 0.28, 1250, 'bandpass', 0.9, now + 0.03);
    this.playNoiseBurst(0.75, 0.16, 3600, 'highpass', 0.8, now + 0.09);
  }

  playDefeat() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [293.66, 261.63, 220, 164.81].forEach((f, i) => {
      this.playTone(f, 'sawtooth', 0.38, 0.13, 620, now + i * 0.18);
    });
  }

  dispose() {
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
    try {
      this.engineOscA?.stop();
      this.engineOscB?.stop();
      this.sirenOsc?.stop();
      for (const s of this.noiseSources) s.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
  }
}
