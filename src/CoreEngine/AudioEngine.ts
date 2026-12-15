// ZERO WEB : ZAKOV - Procedural 3D Spatial Audio Engine (Web Audio API)
// ZERO external sound assets required (Code-First & Zero Missing Asset Crash)
// Generates gunshots, ricochets, shell casings, footsteps, mutant sounds, and geiger clicks.

class AudioEngineClass {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume = 0.8;
  private listenerX = 0;
  private listenerZ = 0;

  private init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  setListenerPosition(x: number, z: number) {
    this.listenerX = x;
    this.listenerZ = z;
  }

  /** Calculate 2D distance attenuation and pan for spatial sound */
  private getSpatialPanner(sourceX?: number, sourceZ?: number): { gain: number; pan: number } {
    if (sourceX === undefined || sourceZ === undefined) {
      return { gain: 1, pan: 0 };
    }
    const dx = sourceX - this.listenerX;
    const dz = sourceZ - this.listenerZ;
    const dist = Math.sqrt(dx * dx + dz * dz);
    // Attenuation over 45 units
    const maxDist = 45;
    const gain = Math.max(0.02, Math.min(1.0, 1.0 - (dist / maxDist) ** 1.3));
    // Stereo pan (-1 to 1 based on X difference)
    const pan = Math.max(-0.9, Math.min(0.9, dx / 25));
    return { gain, pan };
  }

  private routeToMaster(node: AudioNode, gainVal = 1, panVal = 0) {
    if (!this.ctx || !this.masterGain) return;
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(panVal, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);

    node.connect(gain);
    gain.connect(panner);
    panner.connect(this.masterGain);
  }

  // ------------------------------------------------ Gunshot synthesis
  playGunshot(caliber: string, isSuppressed: boolean, sourceX?: number, sourceZ?: number) {
    this.init();
    if (!this.ctx) return;
    const { gain: spatialGain, pan } = this.getSpatialPanner(sourceX, sourceZ);
    const now = this.ctx.currentTime;

    // Noise burst for gunshot crack
    const bufferSize = Math.floor(this.ctx.sampleRate * (isSuppressed ? 0.08 : 0.22));
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = isSuppressed ? 'lowpass' : 'bandpass';
    filter.frequency.setValueAtTime(isSuppressed ? 700 : caliber === '12ga' ? 1200 : 2400, now);
    filter.Q.setValueAtTime(isSuppressed ? 2 : 1.2, now);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(isSuppressed ? 0.35 : 0.85, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + (isSuppressed ? 0.07 : 0.2));

    whiteNoise.connect(filter);
    filter.connect(noiseGain);
    this.routeToMaster(noiseGain, spatialGain, pan);
    whiteNoise.start(now);

    // Punchy low-end sub oscillator
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = caliber === '12ga' || caliber === '762x54' || caliber === '127x55' ? 'sawtooth' : 'triangle';
    const baseFreq = caliber === '12ga' ? 85 : caliber === '762x39' || caliber === '762x54' || caliber === '127x55' ? 110 : 140;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + (isSuppressed ? 0.06 : 0.16));

    oscGain.gain.setValueAtTime(isSuppressed ? 0.25 : 0.7, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + (isSuppressed ? 0.06 : 0.16));

    osc.connect(oscGain);
    this.routeToMaster(oscGain, spatialGain, pan);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playRicochet(sourceX?: number, sourceZ?: number) {
    this.init();
    if (!this.ctx) return;
    const { gain: spatialGain, pan } = this.getSpatialPanner(sourceX, sourceZ);
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const startF = 1800 + Math.random() * 800;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.15);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    this.routeToMaster(gain, spatialGain, pan);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playFleshHit(sourceX?: number, sourceZ?: number) {
    this.init();
    if (!this.ctx) return;
    const { gain, pan } = this.getSpatialPanner(sourceX, sourceZ);
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.08);

    oscGain.gain.setValueAtTime(0.5, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(oscGain);
    this.routeToMaster(oscGain, gain, pan);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playFootstep(sprinting = false, sourceX?: number, sourceZ?: number) {
    this.init();
    if (!this.ctx) return;
    const { gain, pan } = this.getSpatialPanner(sourceX, sourceZ);
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(80 + Math.random() * 30, now);
    osc.frequency.exponentialRampToValueAtTime(20, now + (sprinting ? 0.09 : 0.06));

    g.gain.setValueAtTime(sprinting ? 0.35 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (sprinting ? 0.09 : 0.06));

    osc.connect(g);
    this.routeToMaster(g, gain, pan);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playGeiger(intensity = 1) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.005), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.min(1, intensity);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    src.connect(gain);
    if (this.masterGain) gain.connect(this.masterGain);
    src.start(now);
  }

  playMutantRoar(kind: 'wolf' | 'boar' | 'ghoul', sourceX?: number, sourceZ?: number) {
    this.init();
    if (!this.ctx) return;
    const { gain, pan } = this.getSpatialPanner(sourceX, sourceZ);
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    if (kind === 'wolf') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.linearRampToValueAtTime(520, now + 0.4);
      osc.frequency.linearRampToValueAtTime(260, now + 0.9);
      g.gain.setValueAtTime(0.4, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.start(now);
      osc.stop(now + 0.95);
    } else if (kind === 'boar') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.35);
      g.gain.setValueAtTime(0.5, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.38);
    } else {
      // Ghoul screech
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.linearRampToValueAtTime(220, now + 0.5);
      g.gain.setValueAtTime(0.45, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.55);
    }

    osc.connect(g);
    this.routeToMaster(g, gain, pan);
  }

  playUiClick() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g);
    if (this.masterGain) g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playAlarmBeep() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1320, now + 0.12);
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    if (this.masterGain) g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }
}

export const AudioEngine = new AudioEngineClass();
