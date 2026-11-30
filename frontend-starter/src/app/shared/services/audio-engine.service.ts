import { Injectable, signal } from '@angular/core';
import { clampBalance, rmsLevel } from '../utils/audio-math';
import { clampGain, EQ_BANDS } from '../utils/equalizer';

/**
 * Gère le graphe WebAudio :
 *
 *   <audio> → source → égaliseur (5 filtres) → balance (StereoPanner) ─┬→ analyseur (onde + spectre) → haut-parleurs
 *                                                                      └→ séparateur de canaux ─┬→ analyseur gauche (vu-mètre G)
 *                                                                                               └→ analyseur droit  (vu-mètre D)
 *
 * La mission suivante ajoutera les effets (delay, distorsion, filtre, reverb) dans ce même graphe.
 */
@Injectable()
export class AudioEngineService {
  private context?: AudioContext;
  private source?: MediaElementAudioSourceNode;
  private filters: BiquadFilterNode[] = [];
  private toneFilter?: BiquadFilterNode;
  private waveshaper?: WaveShaperNode;
  private delay?: DelayNode;
  private delayFeedback?: GainNode;
  private reverb?: ConvolverNode;
  private reverbDry?: GainNode;
  private reverbWet?: GainNode;
  private effectOutput?: GainNode;
  private panner?: StereoPannerNode;
  private splitter?: ChannelSplitterNode;
  private leftAnalyser?: AnalyserNode;
  private rightAnalyser?: AnalyserNode;
  private attachedElement?: HTMLAudioElement;

  private timeData = new Uint8Array(0);
  private frequencyData = new Uint8Array(0);
  private levelData = new Uint8Array(0);

  analyser?: AnalyserNode;
  readonly ready = signal(false);
  /** Balance gauche/droite : -1 = tout à gauche, 0 = centre, 1 = tout à droite. */
  readonly balance = signal(0);
  /** Gain en dB de chaque bande de l'égaliseur (même ordre que EQ_BANDS). */
  readonly eqGains = signal<number[]>(EQ_BANDS.map(() => 0));
  readonly eqEnabled = signal(true);
  readonly reverbMix = signal(0);
  readonly distortionAmount = signal(0);
  readonly delayTime = signal(0);
  readonly filterCutoff = signal(20000);
  readonly filterResonance = signal(0.1);

  attach(element: HTMLAudioElement): void {
    // createMediaElementSource ne peut être appelé qu'une fois par élément <audio>
    if (this.attachedElement === element) return;

    this.context ??= new AudioContext();
    const context = this.context;

    this.source = context.createMediaElementSource(element);

    this.filters = EQ_BANDS.map((band, index) => {
      const filter = context.createBiquadFilter();
      filter.type = band.type;
      filter.frequency.value = band.frequency;
      filter.Q.value = 1;
      filter.gain.value = this.eqEnabled() ? this.eqGains()[index] : 0;
      return filter;
    });

    const panner = context.createStereoPanner();
    panner.pan.value = this.balance();
    this.panner = panner;

    this.toneFilter = context.createBiquadFilter();
    this.toneFilter.type = 'lowpass';
    this.toneFilter.frequency.value = this.filterCutoff();
    this.toneFilter.Q.value = this.filterResonance();
    this.waveshaper = context.createWaveShaper();
    this.waveshaper.curve = this.makeDistortionCurve(this.distortionAmount());
    this.waveshaper.oversample = '2x';
    this.delay = context.createDelay(2);
    this.delay.delayTime.value = this.delayTime();
    this.delayFeedback = context.createGain();
    this.delayFeedback.gain.value = this.delayTime() === 0 ? 0 : 0.25;
    this.reverb = context.createConvolver();
    this.reverb.buffer = this.makeImpulse(context, 1.8, 2.2);
    this.reverbDry = context.createGain();
    this.reverbWet = context.createGain();
    this.reverbDry.gain.value = 1 - this.reverbMix();
    this.reverbWet.gain.value = this.reverbMix();
    this.effectOutput = context.createGain();

    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 2048;

    this.splitter = context.createChannelSplitter(2);
    this.leftAnalyser = context.createAnalyser();
    this.leftAnalyser.fftSize = 256;
    this.rightAnalyser = context.createAnalyser();
    this.rightAnalyser.fftSize = 256;

    // source → EQ → filtre → distorsion → delay → reverb → balance
    this.source.connect(this.filters[0]);
    this.filters.forEach((filter, index) => {
      filter.connect(index < this.filters.length - 1 ? this.filters[index + 1] : panner);
    });
    const eqOutput = this.filters[this.filters.length - 1];
    eqOutput.disconnect();
    eqOutput.connect(this.toneFilter);
    this.toneFilter.connect(this.waveshaper);
    this.waveshaper.connect(this.delay);
    this.delay.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delay);
    this.delay.connect(this.reverbDry);
    this.delay.connect(this.reverb);
    this.reverb.connect(this.reverbWet);
    this.reverbDry.connect(this.effectOutput);
    this.reverbWet.connect(this.effectOutput);
    this.effectOutput.connect(panner);
    panner.connect(this.analyser);
    this.analyser.connect(context.destination);
    panner.connect(this.splitter);
    this.splitter.connect(this.leftAnalyser, 0);
    this.splitter.connect(this.rightAnalyser, 1);

    this.attachedElement = element;
    this.ready.set(true);
  }

  /** Forme d'onde instantanée : valeurs 0..255, le silence vaut ~128. */
  getWaveform(): Uint8Array {
    if (!this.analyser) return this.timeData;
    if (this.timeData.length !== this.analyser.fftSize) {
      this.timeData = new Uint8Array(this.analyser.fftSize);
    }
    this.analyser.getByteTimeDomainData(this.timeData);
    return this.timeData;
  }

  /** Spectre instantané : une valeur 0..255 (intensité) par bande de fréquence. */
  getFrequencies(): Uint8Array {
    if (!this.analyser) return this.frequencyData;
    if (this.frequencyData.length !== this.analyser.frequencyBinCount) {
      this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount);
    }
    this.analyser.getByteFrequencyData(this.frequencyData);
    return this.frequencyData;
  }

  /** Niveau sonore (0..1) de chaque canal, pour les vu-mètres. */
  getLevels(): { left: number; right: number } {
    return { left: this.readLevel(this.leftAnalyser), right: this.readLevel(this.rightAnalyser) };
  }

  setBalance(value: number): void {
    const balance = clampBalance(value);
    this.balance.set(balance);
    if (this.panner) this.panner.pan.value = balance;
  }

  /** Règle le gain (en dB) d'une bande de l'égaliseur ; mémorisé même avant le branchement. */
  setEqGain(index: number, value: number): void {
    if (index < 0 || index >= EQ_BANDS.length) return;
    const gain = clampGain(value);
    this.eqGains.update((gains) => gains.map((current, i) => (i === index ? gain : current)));
    const filter = this.filters[index];
    if (filter) filter.gain.value = this.eqEnabled() ? gain : 0;
  }

  setEqEnabled(enabled: boolean): void {
    this.eqEnabled.set(enabled);
    this.filters.forEach((filter, index) => {
      filter.gain.value = enabled ? this.eqGains()[index] : 0;
    });
  }

  setReverbMix(value: number): void { const mix = this.clamp(value, 0, 1); this.reverbMix.set(mix); if (this.reverbDry) this.reverbDry.gain.value = 1 - mix; if (this.reverbWet) this.reverbWet.gain.value = mix; }
  setDistortionAmount(value: number): void { const amount = this.clamp(value, 0, 1); this.distortionAmount.set(amount); if (this.waveshaper) this.waveshaper.curve = this.makeDistortionCurve(amount); }
  setDelayTime(value: number): void { const time = this.clamp(value, 0, 1); this.delayTime.set(time); if (this.delay) this.delay.delayTime.value = time; if (this.delayFeedback) this.delayFeedback.gain.value = time === 0 ? 0 : 0.25; }
  setFilterCutoff(value: number): void { const cutoff = this.clamp(value, 20, 20000); this.filterCutoff.set(cutoff); if (this.toneFilter) this.toneFilter.frequency.value = cutoff; }
  setFilterResonance(value: number): void { const resonance = this.clamp(value, 0.1, 20); this.filterResonance.set(resonance); if (this.toneFilter) this.toneFilter.Q.value = resonance; }

  resetEq(): void {
    EQ_BANDS.forEach((_, index) => this.setEqGain(index, 0));
  }

  /** Un AudioContext démarre « suspended » : il faut le reprendre après une action de l'utilisateur. */
  async resume(): Promise<void> {
    if (this.context?.state === 'suspended') await this.context.resume();
  }

  dispose(): void {
    this.source?.disconnect();
    this.filters.forEach((filter) => filter.disconnect());
    this.toneFilter?.disconnect(); this.waveshaper?.disconnect(); this.delay?.disconnect(); this.delayFeedback?.disconnect(); this.reverb?.disconnect(); this.reverbDry?.disconnect(); this.reverbWet?.disconnect(); this.effectOutput?.disconnect();
    this.panner?.disconnect();
    this.analyser?.disconnect();
    this.splitter?.disconnect();
    void this.context?.close();
    this.context = undefined;
    this.source = undefined;
    this.filters = [];
    this.toneFilter = undefined; this.waveshaper = undefined; this.delay = undefined; this.delayFeedback = undefined; this.reverb = undefined; this.reverbDry = undefined; this.reverbWet = undefined; this.effectOutput = undefined;
    this.panner = undefined;
    this.analyser = undefined;
    this.splitter = undefined;
    this.leftAnalyser = undefined;
    this.rightAnalyser = undefined;
    this.attachedElement = undefined;
    this.ready.set(false);
  }

  private readLevel(analyser?: AnalyserNode): number {
    if (!analyser) return 0;
    if (this.levelData.length !== analyser.fftSize) {
      this.levelData = new Uint8Array(analyser.fftSize);
    }
    analyser.getByteTimeDomainData(this.levelData);
    return rmsLevel(this.levelData);
  }

  private clamp(value: number, min: number, max: number): number { return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min; }
  private makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> { const curve = new Float32Array(new ArrayBuffer(44100 * Float32Array.BYTES_PER_ELEMENT)); const drive = amount * 400; for (let i = 0; i < curve.length; i++) { const x = (i * 2) / curve.length - 1; curve[i] = drive === 0 ? x : ((3 + drive) * x * 20 * Math.PI / 180) / (Math.PI + drive * Math.abs(x)); } return curve; }
  private makeImpulse(context: AudioContext, duration: number, decay: number): AudioBuffer { const length = Math.floor(context.sampleRate * duration); const buffer = context.createBuffer(2, length, context.sampleRate); for (let channel = 0; channel < 2; channel++) { const data = buffer.getChannelData(channel); for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay); } return buffer; }
}
