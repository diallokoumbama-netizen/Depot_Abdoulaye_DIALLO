import { Injectable, signal } from '@angular/core';

/**
 * Gère le graphe WebAudio :
 *   <audio> → source → analyseur → sortie (haut-parleurs)
 * Les missions suivantes ajouteront des nœuds (balance, égaliseur, effets) entre la source et la sortie.
 */
@Injectable()
export class AudioEngineService {
  private context?: AudioContext;
  private source?: MediaElementAudioSourceNode;
  private attachedElement?: HTMLAudioElement;

  private timeData = new Uint8Array(0);
  private frequencyData = new Uint8Array(0);

  analyser?: AnalyserNode;
  readonly ready = signal(false);

  attach(element: HTMLAudioElement): void {
    // createMediaElementSource ne peut être appelé qu'une fois par élément <audio>
    if (this.attachedElement === element) return;

    this.context ??= new AudioContext();
    this.source = this.context.createMediaElementSource(element);
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = 2048;

    this.source.connect(this.analyser);
    this.analyser.connect(this.context.destination);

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

  /** Un AudioContext démarre « suspended » : il faut le reprendre après une action de l'utilisateur. */
  async resume(): Promise<void> {
    if (this.context?.state === 'suspended') await this.context.resume();
  }

  dispose(): void {
    this.source?.disconnect();
    this.analyser?.disconnect();
    void this.context?.close();
    this.context = undefined;
    this.source = undefined;
    this.analyser = undefined;
    this.attachedElement = undefined;
    this.ready.set(false);
  }
}