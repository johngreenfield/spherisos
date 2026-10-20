/**
 * NexusOS Modern Web Audio Engine
 * Supports sample playback, looping, synthesized retro clicks/beeps, and autoplay policy unlock.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private buffers: Map<string, AudioBuffer> = new Map();
  private activeSources: Set<AudioBufferSourceNode> = new Set();
  private isUnlocked: boolean = false;
  private soundEnabled: boolean = true;
  private keyClickEnabled: boolean = true;

  constructor() {
    this.initContext();
    this.setupUnlockListeners();
  }

  private initContext() {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    } catch (err) {
      console.warn('Web Audio API not supported in this browser.', err);
    }
  }

  private setupUnlockListeners() {
    const unlock = () => {
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => {
          this.isUnlocked = true;
        });
      } else {
        this.isUnlocked = true;
      }
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };

    window.addEventListener('click', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
  }

  /**
   * Preload an audio sample from URL
   */
  async loadSample(name: string, url: string): Promise<AudioBuffer | null> {
    if (!this.ctx) return null;
    if (this.buffers.has(name)) {
      return this.buffers.get(name)!;
    }

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status} loading ${url}`);
      const arrayBuffer = await response.arrayBuffer();
      const decodedBuffer = await this.ctx.decodeAudioData(arrayBuffer);
      this.buffers.set(name, decodedBuffer);
      return decodedBuffer;
    } catch (err) {
      console.warn(`Failed to load audio sample "${name}" from ${url}:`, err);
      return null;
    }
  }

  /**
   * Play a loaded sample
   */
  play(name: string, loop: boolean = false, volume: number = 0.5): AudioBufferSourceNode | null {
    if (!this.soundEnabled || !this.ctx) return null;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const buffer = this.buffers.get(name);
    if (!buffer) {
      // Fallback synthesizer if sample not yet loaded
      if (name === 'bell') {
        this.playBeep(880, 0.1, 'sine');
      }
      return null;
    }

    try {
      const source = this.ctx.createBufferSource();
      const gainNode = this.ctx.createGain();

      source.buffer = buffer;
      source.loop = loop;
      gainNode.gain.value = volume;

      source.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      source.onended = () => {
        this.activeSources.delete(source);
      };

      this.activeSources.add(source);
      source.start(0);
      return source;
    } catch (err) {
      console.warn('Error playing audio source:', err);
      return null;
    }
  }

  /**
   * Stop a specific audio source
   */
  stop(source: AudioBufferSourceNode | null) {
    if (!source) return;
    try {
      source.stop(0);
      source.disconnect();
      this.activeSources.delete(source);
    } catch {
      // already stopped
    }
  }

  /**
   * Stop all active playing audio samples
   */
  stopAll() {
    for (const source of this.activeSources) {
      try {
        source.stop(0);
        source.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeSources.clear();
  }

  /**
   * Retro terminal bell / beep synthesized with Web Audio oscillators
   */
  playBeep(frequency = 750, duration = 0.08, type: OscillatorType = 'sine', volume = 0.15) {
    if (!this.soundEnabled || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);

      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (err) {
      console.warn('Synthesized beep failed:', err);
    }
  }

  private noiseBuffer: AudioBuffer | null = null;
  private lastKeyClickTime: number = 0;

  private getNoiseBuffer(): AudioBuffer | null {
    if (this.noiseBuffer || !this.ctx) return this.noiseBuffer;
    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.1);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  /**
   * Classic retro IBM PC / DOS POST beep
   */
  playPostBeep() {
    this.playBeep(880, 0.14, 'sine', 0.2);
  }

  /**
   * Subtle mechanical key-click sound on typing (vintage CRT terminal thock)
   */
  playKeyClick() {
    if (!this.soundEnabled || !this.keyClickEnabled || !this.ctx) return;
    if (this.ctx.state === 'suspended') return;

    const now = performance.now();
    // 28ms cooldown prevents machine-gun stacking when holding Backspace
    if (now - this.lastKeyClickTime < 28) return;
    this.lastKeyClickTime = now;

    try {
      const noiseBuf = this.getNoiseBuffer();
      const currTime = this.ctx.currentTime;

      // 1. Filtered noise burst for key impact (12ms)
      if (noiseBuf) {
        const noiseSource = this.ctx.createBufferSource();
        noiseSource.buffer = noiseBuf;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        // Subtle micro-variance for tactile feel
        filter.frequency.setValueAtTime(1350 + Math.random() * 100, currTime);
        filter.Q.setValueAtTime(1.8, currTime);

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.045, currTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, currTime + 0.012);

        noiseSource.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.ctx.destination);

        noiseSource.start(currTime);
        noiseSource.stop(currTime + 0.012);
      }

      // 2. Low-frequency switch bottom-out thud (16ms)
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(95, currTime);
      osc.frequency.exponentialRampToValueAtTime(55, currTime + 0.016);

      oscGain.gain.setValueAtTime(0.035, currTime);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, currTime + 0.016);

      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);

      osc.start(currTime);
      osc.stop(currTime + 0.016);
    } catch {
      // ignore
    }
  }

  toggleSound(): boolean {
    this.soundEnabled = !this.soundEnabled;
    if (!this.soundEnabled) {
      this.stopAll();
    }
    return this.soundEnabled;
  }

  toggleKeyClick(): boolean {
    this.keyClickEnabled = !this.keyClickEnabled;
    return this.keyClickEnabled;
  }

  isSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  isAudioUnlocked(): boolean {
    return this.isUnlocked;
  }
}

export const sound = new SoundEngine();
