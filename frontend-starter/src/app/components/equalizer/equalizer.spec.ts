import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { EqualizerComponent } from './equalizer';

describe('EqualizerComponent', () => {
  let fixture: ComponentFixture<EqualizerComponent>;
  const engine = {
    eqGains: signal([0, 0, 0, 0, 0]),
    eqEnabled: signal(true),
    setEqGain: vi.fn(),
    setEqEnabled: vi.fn(),
    resetEq: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    engine.eqGains.set([0, 0, 0, 0, 0]);
    engine.eqEnabled.set(true);
    TestBed.configureTestingModule({
      imports: [EqualizerComponent],
      providers: [{ provide: AudioEngineService, useValue: engine }],
    });
    fixture = TestBed.createComponent(EqualizerComponent);
    fixture.detectChanges();
  });

  it('affiche un curseur par bande avec sa fréquence', () => {
    const el: HTMLElement = fixture.nativeElement;
    const labels = [...el.querySelectorAll('.freq')].map((node) => node.textContent?.trim());

    expect(el.querySelectorAll('input[type="range"]').length).toBe(5);
    expect(labels).toEqual(['60 Hz', '250 Hz', '1 kHz', '4 kHz', '12 kHz']);
  });

  it('envoie le gain choisi pour la bonne bande', () => {
    const sliders = fixture.nativeElement.querySelectorAll('input[type="range"]');
    const slider: HTMLInputElement = sliders[2];
    slider.value = '6';
    slider.dispatchEvent(new Event('input'));

    expect(engine.setEqGain).toHaveBeenCalledWith(2, 6);
  });

  it('affiche le gain de chaque bande en dB', () => {
    engine.eqGains.set([0, 0, 6, 0, -3]);
    fixture.detectChanges();

    const outputs = [...(fixture.nativeElement as HTMLElement).querySelectorAll('output')].map((node) =>
      node.textContent?.trim(),
    );
    expect(outputs).toEqual(['0 dB', '0 dB', '+6 dB', '0 dB', '-3 dB']);
  });

  it('remet l’égaliseur à plat avec « Réinitialiser »', () => {
    const buttons: HTMLButtonElement[] = [...fixture.nativeElement.querySelectorAll('button')];
    buttons.find((button) => button.textContent?.includes('Réinitialiser'))?.click();

    expect(engine.resetEq).toHaveBeenCalled();
  });

  it('désactive l’égaliseur avec l’interrupteur', () => {
    const toggle: HTMLButtonElement = fixture.nativeElement.querySelector('[role="switch"]');
    expect(toggle.getAttribute('aria-checked')).toBe('true');

    toggle.click();

    expect(engine.setEqEnabled).toHaveBeenCalledWith(false);
  });
});