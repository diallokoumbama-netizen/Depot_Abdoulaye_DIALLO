import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { PlayerComponent } from './player';

describe('PlayerComponent', () => {
  let fixture: ComponentFixture<PlayerComponent>;
  const engine = {
    attach: vi.fn(),
    resume: vi.fn().mockResolvedValue(undefined),
    dispose: vi.fn(),
    // balance
    balance: signal(0),
    setBalance: vi.fn(),
    // égaliseur
    eqGains: signal([0, 0, 0, 0, 0]),
    eqEnabled: signal(true),
    setEqGain: vi.fn(),
    setEqEnabled: vi.fn(),
    resetEq: vi.fn(),
    // effets
    reverbMix: signal(0),
    distortionAmount: signal(0),
    delayTime: signal(0),
    filterCutoff: signal(20000),
    filterResonance: signal(0.1),
    setReverbMix: vi.fn(),
    setDistortionAmount: vi.fn(),
    setDelayTime: vi.fn(),
    setFilterCutoff: vi.fn(),
    setFilterResonance: vi.fn(),
    // analyse
    getWaveform: vi.fn(() => new Uint8Array(0)),
    getFrequencies: vi.fn(() => new Uint8Array(0)),
    getLevels: vi.fn(() => ({ left: 0, right: 0 })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    engine.balance.set(0);
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    TestBed.configureTestingModule({ imports: [PlayerComponent] });
    TestBed.overrideComponent(PlayerComponent, {
      set: { providers: [{ provide: AudioEngineService, useValue: engine }] },
    });
    fixture = TestBed.createComponent(PlayerComponent);
    fixture.componentRef.setInput('src', 'blob:test');
    fixture.componentRef.setInput('title', 'Mon morceau');
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('affiche le titre et branche l’élément <audio> sur le moteur', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h3')?.textContent).toContain('Mon morceau');
    expect(engine.attach).toHaveBeenCalledWith(el.querySelector('audio'));
  });

  it('reprend le contexte audio quand la lecture démarre', () => {
    fixture.nativeElement.querySelector('audio').dispatchEvent(new Event('play'));
    expect(engine.resume).toHaveBeenCalled();
  });

  it('affiche une erreur si la lecture échoue', async () => {
    fixture.nativeElement.querySelector('audio').dispatchEvent(new Event('error'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.error')?.textContent).toContain('échoué');
  });

  it('affiche les vu-mètres stéréo', () => {
    expect(fixture.nativeElement.querySelectorAll('[role="meter"]').length).toBe(2);
  });

  it('affiche l’égaliseur à 5 bandes et le panneau d’effets à 5 curseurs', () => {
    expect(fixture.nativeElement.querySelectorAll('.equalizer input[type="range"]').length).toBe(5);
    expect(fixture.nativeElement.querySelectorAll('.effects-panel input[type="range"]').length).toBe(5);
  });

  it('règle la balance avec le bouton rotatif (flèches du clavier)', () => {
    const knob: HTMLElement = fixture.nativeElement.querySelector('.balance .knob');

    knob.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));

    expect(engine.setBalance).toHaveBeenCalledWith(0.01);
  });

  it('décrit la balance et permet de la recentrer', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.balance button');
    expect(button.disabled).toBe(true);

    engine.balance.set(-0.5);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.balance output')?.textContent).toContain('Gauche 50 %');
    expect(button.disabled).toBe(false);

    button.click();
    expect(engine.setBalance).toHaveBeenCalledWith(0);
  });
});