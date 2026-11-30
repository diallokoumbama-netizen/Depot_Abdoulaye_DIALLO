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

    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 2048;

    this.splitter = context.createChannelSplitter(2);
    this.leftAnalyser = context.createAnalyser();
    this.leftAnalyser.fftSize = 256;
    this.rightAnalyser = context.createAnalyser();
    this.rightAnalyser.fftSize = 256;

    // source → filtre 1 → filtre 2 → … → filtre 5 → balance
    this.source.connect(this.filters[0]);
    this.filters.forEach((filter, index) => {
      filter.connect(index < this.filters.length - 1 ? this.filters[index + 1] : panner);
    });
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
    this.panner?.disconnect();
    this.analyser?.disconnect();
    this.splitter?.disconnect();
    void this.context?.close();
    this.context = undefined;
    this.source = undefined;
    this.filters = [];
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
}
