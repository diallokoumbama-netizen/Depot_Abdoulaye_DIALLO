import { TestBed } from '@angular/core/testing';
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
class FakeFilter extends FakeNode {
  type = '';
  frequency = { value: 0 };
  Q = { value: 0 };
  gain = { value: 0 };
}
class FakeAudioContext {
  static last: FakeAudioContext;
  state: 'suspended' | 'running' | 'closed' = 'suspended';
  destination = new FakeNode();
  source = new FakeNode();
  panner = Object.assign(new FakeNode(), { pan: { value: 0 } });
  splitter = new FakeNode();
  filters: FakeFilter[] = []; // égaliseur, de la bande la plus grave à la plus aiguë
  analysers: FakeAnalyser[] = []; // dans l'ordre de création : principal, gauche, droit
  createMediaElementSource = vi.fn(() => this.source);
  createBiquadFilter = vi.fn(() => {
    const filter = new FakeFilter();
    this.filters.push(filter);
    return filter;
  });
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

  it('construit le graphe source → égaliseur → balance → analyseur → sortie', () => {
    service.attach(audio);
    const ctx = FakeAudioContext.last;
    const [main, left, right] = ctx.analysers;

    expect(ctx.createMediaElementSource).toHaveBeenCalledWith(audio);
    expect(ctx.source.connect).toHaveBeenCalledWith(ctx.filters[0]);
    for (let i = 0; i < 4; i++) {
      expect(ctx.filters[i].connect).toHaveBeenCalledWith(ctx.filters[i + 1]);
    }
    expect(ctx.filters[4].connect).toHaveBeenCalledWith(ctx.panner);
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
    expect(ctx.filters[0].disconnect).toHaveBeenCalled();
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

  describe('égaliseur', () => {
    it('crée 5 filtres configurés (type, fréquence, gain à 0 dB)', () => {
      service.attach(audio);
      const { filters } = FakeAudioContext.last;

      expect(filters.map((filter) => filter.type)).toEqual([
        'lowshelf',
        'peaking',
        'peaking',
        'peaking',
        'highshelf',
      ]);
      expect(filters.map((filter) => filter.frequency.value)).toEqual([60, 250, 1000, 4000, 12000]);
      expect(filters.every((filter) => filter.gain.value === 0)).toBe(true);
    });

    it('applique le gain d’une bande et le limite entre -12 et +12 dB', () => {
      service.attach(audio);
      const { filters } = FakeAudioContext.last;

      service.setEqGain(1, 6);
      expect(filters[1].gain.value).toBe(6);
      expect(service.eqGains()[1]).toBe(6);

      service.setEqGain(1, 40);
      expect(filters[1].gain.value).toBe(12);

      service.setEqGain(1, -40);
      expect(filters[1].gain.value).toBe(-12);
    });

    it('ignore une bande inexistante', () => {
      service.setEqGain(9, 5);

      expect(service.eqGains()).toEqual([0, 0, 0, 0, 0]);
    });

    it('mémorise les gains choisis avant le branchement et les applique ensuite', () => {
      service.setEqGain(0, 4);
      service.attach(audio);

      expect(FakeAudioContext.last.filters[0].gain.value).toBe(4);
    });

    it('resetEq() remet toutes les bandes à 0 dB', () => {
      service.attach(audio);
      service.setEqGain(0, 5);
      service.setEqGain(4, -7);

      service.resetEq();

      expect(service.eqGains()).toEqual([0, 0, 0, 0, 0]);
      expect(FakeAudioContext.last.filters.every((filter) => filter.gain.value === 0)).toBe(true);
    });
  });
});