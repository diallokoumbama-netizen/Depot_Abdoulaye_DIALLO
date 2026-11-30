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
  analyser = new FakeAnalyser();
  createMediaElementSource = vi.fn(() => this.source);
  createAnalyser = vi.fn(() => this.analyser);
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

  it('construit le graphe source → analyseur → sortie', () => {
    service.attach(audio);
    const ctx = FakeAudioContext.last;

    expect(ctx.createMediaElementSource).toHaveBeenCalledWith(audio);
    expect(ctx.source.connect).toHaveBeenCalledWith(ctx.analyser);
    expect(ctx.analyser.connect).toHaveBeenCalledWith(ctx.destination);
    expect(ctx.analyser.fftSize).toBe(2048);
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
    expect(FakeAudioContext.last.analyser.getByteTimeDomainData).toHaveBeenCalled();
  });

  it('lit le spectre (frequencyBinCount valeurs) depuis l’analyseur', () => {
    service.attach(audio);

    const data = service.getFrequencies();

    expect(data.length).toBe(1024);
    expect(data[0]).toBe(100);
  });
});
