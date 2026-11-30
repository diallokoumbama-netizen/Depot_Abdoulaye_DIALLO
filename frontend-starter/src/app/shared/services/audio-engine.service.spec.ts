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
class FakeGain extends FakeNode {
  gain = { value: 1 };
}
class FakeDelay extends FakeNode {
  delayTime = { value: 0 };
}
class FakeWaveShaper extends FakeNode {
  curve: Float32Array | null = null;
  oversample = 'none';
}
class FakeConvolver extends FakeNode {
  buffer: unknown = null;
}
class FakeAudioContext {
  static last: FakeAudioContext;
  sampleRate = 100; // faible, pour que la réponse impulsionnelle de la reverb reste petite
  state: 'suspended' | 'running' | 'closed' = 'suspended';
  destination = new FakeNode();
  source = new FakeNode();
  panner = Object.assign(new FakeNode(), { pan: { value: 0 } });
  splitter = new FakeNode();
  // 5 filtres de l'égaliseur (du plus grave au plus aigu), puis le filtre « tone » (cutoff / résonance)
  filters: FakeFilter[] = [];
  waveshaper = new FakeWaveShaper();
  delay = new FakeDelay();
  convolver = new FakeConvolver();
  // dans l'ordre de création : feedback du delay, reverb sèche, reverb mouillée, sortie des effets
  gains: FakeGain[] = [];
  analysers: FakeAnalyser[] = []; // dans l'ordre de création : principal, gauche, droit
  createMediaElementSource = vi.fn(() => this.source);
  createBiquadFilter = vi.fn(() => {
    const filter = new FakeFilter();
    this.filters.push(filter);
    return filter;
  });
  createWaveShaper = vi.fn(() => this.waveshaper);
  createDelay = vi.fn(() => this.delay);
  createConvolver = vi.fn(() => this.convolver);
  createGain = vi.fn(() => {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain;
  });
  createBuffer = vi.fn((_channels: number, length: number) => ({
    getChannelData: () => new Float32Array(length),
  }));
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

  it('construit le graphe source → égaliseur → effets → balance → analyseur → sortie', () => {
    service.attach(audio);
    const ctx = FakeAudioContext.last;
    const [main, left, right] = ctx.analysers;
    const tone = ctx.filters[5];
    const [feedback, dry, wet, effectOutput] = ctx.gains;

    expect(ctx.createMediaElementSource).toHaveBeenCalledWith(audio);
    // égaliseur : source → 5 filtres en série → filtre tone
    expect(ctx.source.connect).toHaveBeenCalledWith(ctx.filters[0]);
    for (let i = 0; i < 4; i++) {
      expect(ctx.filters[i].connect).toHaveBeenCalledWith(ctx.filters[i + 1]);
    }
    expect(ctx.filters[4].connect).toHaveBeenCalledWith(tone);
    // effets : filtre → distorsion → delay (avec feedback) → reverb (sec / mouillé) → sortie des effets
    expect(tone.connect).toHaveBeenCalledWith(ctx.waveshaper);
    expect(ctx.waveshaper.connect).toHaveBeenCalledWith(ctx.delay);
    expect(ctx.delay.connect).toHaveBeenCalledWith(feedback);
    expect(feedback.connect).toHaveBeenCalledWith(ctx.delay);
    expect(ctx.delay.connect).toHaveBeenCalledWith(dry);
    expect(ctx.delay.connect).toHaveBeenCalledWith(ctx.convolver);
    expect(ctx.convolver.connect).toHaveBeenCalledWith(wet);
    expect(dry.connect).toHaveBeenCalledWith(effectOutput);
    expect(wet.connect).toHaveBeenCalledWith(effectOutput);
    // balance, analyseurs et sortie
    expect(effectOutput.connect).toHaveBeenCalledWith(ctx.panner);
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

      expect(filters.slice(0, 5).map((filter) => filter.type)).toEqual([
        'lowshelf',
        'peaking',
        'peaking',
        'peaking',
        'highshelf',
      ]);
      expect(filters.slice(0, 5).map((filter) => filter.frequency.value)).toEqual([60, 250, 1000, 4000, 12000]);
      expect(filters.slice(0, 5).every((filter) => filter.gain.value === 0)).toBe(true);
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
      expect(FakeAudioContext.last.filters.slice(0, 5).every((filter) => filter.gain.value === 0)).toBe(true);
    });
  });

  describe('interrupteur de l’égaliseur', () => {
    it('met toutes les bandes à 0 dB quand il est désactivé et restaure les gains quand il est réactivé', () => {
      service.attach(audio);
      const { filters } = FakeAudioContext.last;
      service.setEqGain(0, 5);

      service.setEqEnabled(false);
      expect(service.eqEnabled()).toBe(false);
      expect(filters[0].gain.value).toBe(0);
      expect(service.eqGains()[0]).toBe(5); // le réglage est conservé

      service.setEqEnabled(true);
      expect(filters[0].gain.value).toBe(5);
    });

    it('garde le filtre à 0 dB si on règle une bande pendant que l’égaliseur est désactivé', () => {
      service.attach(audio);
      service.setEqEnabled(false);

      service.setEqGain(2, 8);

      expect(FakeAudioContext.last.filters[2].gain.value).toBe(0);
      expect(service.eqGains()[2]).toBe(8);
    });
  });

  describe('effets', () => {
    it('crée les nœuds d’effets avec leurs valeurs par défaut (effets neutres)', () => {
      service.attach(audio);
      const ctx = FakeAudioContext.last;
      const tone = ctx.filters[5];
      const [feedback, dry, wet] = ctx.gains;

      expect(tone.type).toBe('lowpass');
      expect(tone.frequency.value).toBe(20000);
      expect(tone.Q.value).toBe(0.1);
      expect(ctx.waveshaper.curve?.length).toBe(44100);
      expect(ctx.waveshaper.oversample).toBe('2x');
      expect(ctx.delay.delayTime.value).toBe(0);
      expect(feedback.gain.value).toBe(0);
      expect(ctx.convolver.buffer).not.toBeNull();
      expect(dry.gain.value).toBe(1);
      expect(wet.gain.value).toBe(0);
    });

    it('reverb : répartit le signal entre sec et mouillé, valeur limitée à [0, 1]', () => {
      service.attach(audio);
      const [, dry, wet] = FakeAudioContext.last.gains;

      service.setReverbMix(0.4);
      expect(service.reverbMix()).toBe(0.4);
      expect(wet.gain.value).toBe(0.4);
      expect(dry.gain.value).toBeCloseTo(0.6);

      service.setReverbMix(5);
      expect(wet.gain.value).toBe(1);
      expect(dry.gain.value).toBe(0);
    });

    it('distorsion : à 0 la courbe est neutre, au maximum elle écrase les signaux forts', () => {
      service.attach(audio);
      const { waveshaper } = FakeAudioContext.last;
      const neutral = waveshaper.curve!;
      expect(neutral[33075]).toBeCloseTo(0.5, 3); // x = 0.5 → inchangé

      service.setDistortionAmount(1);

      expect(service.distortionAmount()).toBe(1);
      expect(waveshaper.curve).not.toBe(neutral);
      expect(waveshaper.curve![33075]).toBeLessThan(0.5);
    });

    it('delay : règle le temps (0 à 1 s) et active le feedback seulement s’il y a un délai', () => {
      service.attach(audio);
      const ctx = FakeAudioContext.last;
      const [feedback] = ctx.gains;

      service.setDelayTime(0.5);
      expect(ctx.delay.delayTime.value).toBe(0.5);
      expect(feedback.gain.value).toBe(0.25);

      service.setDelayTime(0);
      expect(feedback.gain.value).toBe(0);

      service.setDelayTime(3);
      expect(ctx.delay.delayTime.value).toBe(1);
    });

    it('filtre : règle la fréquence de coupure (20 Hz à 20 kHz) et la résonance (0.1 à 20)', () => {
      service.attach(audio);
      const tone = FakeAudioContext.last.filters[5];

      service.setFilterCutoff(1000);
      expect(tone.frequency.value).toBe(1000);
      service.setFilterCutoff(5);
      expect(tone.frequency.value).toBe(20);
      service.setFilterCutoff(99999);
      expect(tone.frequency.value).toBe(20000);

      service.setFilterResonance(5);
      expect(tone.Q.value).toBe(5);
      service.setFilterResonance(100);
      expect(tone.Q.value).toBe(20);
      service.setFilterResonance(0);
      expect(tone.Q.value).toBe(0.1);
    });

    it('mémorise les réglages faits avant le branchement et les applique ensuite', () => {
      service.setReverbMix(0.3);
      service.setFilterCutoff(800);
      service.setDelayTime(0.2);

      service.attach(audio);
      const ctx = FakeAudioContext.last;

      expect(ctx.gains[2].gain.value).toBe(0.3);
      expect(ctx.filters[5].frequency.value).toBe(800);
      expect(ctx.delay.delayTime.value).toBe(0.2);
    });

    it('dispose() déconnecte aussi les nœuds d’effets', () => {
      service.attach(audio);
      const ctx = FakeAudioContext.last;

      service.dispose();

      expect(ctx.filters[5].disconnect).toHaveBeenCalled();
      expect(ctx.waveshaper.disconnect).toHaveBeenCalled();
      expect(ctx.delay.disconnect).toHaveBeenCalled();
      expect(ctx.convolver.disconnect).toHaveBeenCalled();
    });
  });
});