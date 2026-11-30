import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngineService } from './audio-engine.service';

class FakeNode {
  connect = vi.fn();
  disconnect = vi.fn();
}
class FakeAnalyser extends FakeNode {
  fftSize = 0;
  frequencyBinCount = 1024;
  getByteTimeDomainData = vi.fn((array: Uint8Array) => array.fill(200));
  getByteFrequencyData = vi.fn((array: Uint8Array) => array.fill(100));
}
class FakeAudioContext {
  static last: FakeAudioContext;
  state: 'suspended' | 'running' | 'closed' = 'suspended';
  destination = new FakeNode();
  source = new FakeNode();
  panner = Object.assign(new FakeNode(), { pan: { value: 0 } });
  splitter = new FakeNode();
  analysers: FakeAnalyser[] = []; // dans l'ordre de création : principal, gauche, droit
  createMediaElementSource = vi.fn(() => this.source);
  createStereoPanner = vi.fn(() => this.panner);
  createChannelSplitter = vi.fn(() => this.splitter);
  createAnalyser = vi.fn(() => {
    const analyser = new FakeAnalyser();
    this.analysers.push(analyser);
    return analyser;
  });
  resume = vi.fn(async () => {
    this.state = 'running';
  });
  close = vi.fn(async () => {
    this.state = 'closed';
  });
  constructor() {
    FakeAudioContext.last = this;
  }
}

describe('AudioEngineService', () => {
  let service: AudioEngineService;
  let audio: HTMLAudioElement;

  beforeEach(() => {
    vi.stubGlobal('AudioContext', FakeAudioContext);
    TestBed.configureTestingModule({ providers: [AudioEngineService] });
    service = TestBed.inject(AudioEngineService);
    audio = document.createElement('audio');
  });

  afterEach(() => vi.unstubAllGlobals());

  it('construit le graphe source → balance → analyseur → sortie, avec deux analyseurs de canaux', () => {
    service.attach(audio);
    const ctx = FakeAudioContext.last;
    const [main, left, right] = ctx.analysers;

    expect(ctx.createMediaElementSource).toHaveBeenCalledWith(audio);
    expect(ctx.source.connect).toHaveBeenCalledWith(ctx.panner);
    expect(ctx.panner.connect).toHaveBeenCalledWith(main);
    expect(main.connect).toHaveBeenCalledWith(ctx.destination);
    expect(ctx.panner.connect).toHaveBeenCalledWith(ctx.splitter);
    expect(ctx.splitter.connect).toHaveBeenCalledWith(left, 0);
    expect(ctx.splitter.connect).toHaveBeenCalledWith(right, 1);
    expect(main.fftSize).toBe(2048);
    expect(service.ready()).toBe(true);
  });

  it('ne branche pas deux fois le même élément <audio>', () => {
    service.attach(audio);
    service.attach(audio);

    expect(FakeAudioContext.last.createMediaElementSource).toHaveBeenCalledTimes(1);
  });

  it('reprend le contexte seulement s’il est suspendu', async () => {
    service.attach(audio);
    const ctx = FakeAudioContext.last;

    await service.resume();
    expect(ctx.resume).toHaveBeenCalledTimes(1);

    await service.resume();
    expect(ctx.resume).toHaveBeenCalledTimes(1);
  });

  it('dispose() ferme le contexte et libère le graphe', () => {
    service.attach(audio);
    const ctx = FakeAudioContext.last;

    service.dispose();

    expect(ctx.close).toHaveBeenCalled();
    expect(ctx.source.disconnect).toHaveBeenCalled();
    expect(service.ready()).toBe(false);
  });

  it('retourne des tableaux vides avant le branchement', () => {
    expect(service.getWaveform().length).toBe(0);
    expect(service.getFrequencies().length).toBe(0);
  });

  it('lit la forme d’onde (fftSize valeurs) depuis l’analyseur', () => {
    service.attach(audio);

    const data = service.getWaveform();

    expect(data.length).toBe(2048);
    expect(data[0]).toBe(200);
  });

  it('lit le spectre (frequencyBinCount valeurs) depuis l’analyseur', () => {
    service.attach(audio);

    const data = service.getFrequencies();

    expect(data.length).toBe(1024);
    expect(data[0]).toBe(100);
  });

  describe('balance', () => {
    it('applique la balance au panoramique et la limite entre -1 et 1', () => {
      service.attach(audio);
      const { panner } = FakeAudioContext.last;

      service.setBalance(-0.4);
      expect(panner.pan.value).toBe(-0.4);
      expect(service.balance()).toBe(-0.4);

      service.setBalance(3);
      expect(panner.pan.value).toBe(1);

      service.setBalance(-2);
      expect(panner.pan.value).toBe(-1);
    });

    it('mémorise la balance choisie avant le branchement et l’applique ensuite', () => {
      service.setBalance(0.5);
      service.attach(audio);

      expect(FakeAudioContext.last.panner.pan.value).toBe(0.5);
    });
  });

  describe('niveaux (vu-mètres)', () => {
    it('retourne 0 avant le branchement', () => {
      expect(service.getLevels()).toEqual({ left: 0, right: 0 });
    });

    it('mesure chaque canal séparément', () => {
      service.attach(audio);
      const [, , right] = FakeAudioContext.last.analysers;
      right.getByteTimeDomainData.mockImplementation((array: Uint8Array) => array.fill(128));

      const levels = service.getLevels();

      expect(levels.left).toBeCloseTo(0.5625, 3); // (200 - 128) / 128
      expect(levels.right).toBe(0);
    });
  });
});
