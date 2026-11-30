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
    setBalance: vi.fn(),
    balance: signal(0),
    eqGains: signal([0, 0, 0, 0, 0]),
    setEqGain: vi.fn(),
    resetEq: vi.fn(),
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

  it('affiche l’égaliseur à 5 bandes', () => {
    expect(fixture.nativeElement.querySelectorAll('.equalizer input[type="range"]').length).toBe(5);
  });

  it('envoie la valeur du curseur de balance au moteur', () => {
    const slider: HTMLInputElement = fixture.nativeElement.querySelector('#balance');
    slider.value = '-0.5';
    slider.dispatchEvent(new Event('input'));

    expect(engine.setBalance).toHaveBeenCalledWith(-0.5);
  });

  it('décrit la balance et permet de la recentrer', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.balance button');
    expect(button.disabled).toBe(true);

    engine.balance.set(-0.5);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.balance label')?.textContent).toContain('Gauche 50 %');
    expect(button.disabled).toBe(false);

    button.click();
    expect(engine.setBalance).toHaveBeenCalledWith(0);
  });
});