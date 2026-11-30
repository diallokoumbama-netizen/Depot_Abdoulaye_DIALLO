import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { EffectsPanelComponent } from './effects-panel';

describe('EffectsPanelComponent', () => {
  let fixture: ComponentFixture<EffectsPanelComponent>;
  const engine = {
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
  };

  function texts(selector: string): (string | undefined)[] {
    return [...(fixture.nativeElement as HTMLElement).querySelectorAll(selector)].map((node) =>
      node.textContent?.trim(),
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();
    engine.reverbMix.set(0);
    engine.distortionAmount.set(0);
    engine.delayTime.set(0);
    engine.filterCutoff.set(20000);
    engine.filterResonance.set(0.1);
    TestBed.configureTestingModule({
      imports: [EffectsPanelComponent],
      providers: [{ provide: AudioEngineService, useValue: engine }],
    });
    fixture = TestBed.createComponent(EffectsPanelComponent);
    fixture.detectChanges();
  });

  it('affiche un curseur par effet', () => {
    expect(texts('.slider-control > span')).toEqual(['Reverb', 'Distorsion', 'Delay', 'Cutoff', 'Résonance']);
  });

  it('affiche les valeurs par défaut avec la bonne unité', () => {
    expect(texts('output')).toEqual(['0 %', '0 %', '0 ms', '20.0 kHz', '0.1']);
  });

  it('formate les valeurs : pourcentage, millisecondes, Hz / kHz', () => {
    engine.reverbMix.set(0.5);
    engine.delayTime.set(0.25);
    engine.filterCutoff.set(440);
    engine.filterResonance.set(5);
    fixture.detectChanges();

    expect(texts('output')).toEqual(['50 %', '0 %', '250 ms', '440 Hz', '5.0']);
  });

  it('envoie la valeur du curseur Reverb au moteur', () => {
    const slider: HTMLInputElement = fixture.nativeElement.querySelectorAll('input[type="range"]')[0];
    slider.value = '0.8';
    slider.dispatchEvent(new Event('input'));

    expect(engine.setReverbMix).toHaveBeenCalledWith(0.8);
  });

  it('envoie la valeur du curseur Distorsion et du curseur Delay au moteur', () => {
    const sliders = fixture.nativeElement.querySelectorAll('input[type="range"]');
    sliders[1].value = '0.6';
    sliders[1].dispatchEvent(new Event('input'));
    sliders[2].value = '0.3';
    sliders[2].dispatchEvent(new Event('input'));

    expect(engine.setDistortionAmount).toHaveBeenCalledWith(0.6);
    expect(engine.setDelayTime).toHaveBeenCalledWith(0.3);
  });

  it('envoie la coupure et la résonance du filtre au moteur', () => {
    const sliders = fixture.nativeElement.querySelectorAll('input[type="range"]');
    sliders[3].value = '1000';
    sliders[3].dispatchEvent(new Event('input'));
    sliders[4].value = '5';
    sliders[4].dispatchEvent(new Event('input'));

    expect(engine.setFilterCutoff).toHaveBeenCalledWith(1000);
    expect(engine.setFilterResonance).toHaveBeenCalledWith(5);
  });
});
