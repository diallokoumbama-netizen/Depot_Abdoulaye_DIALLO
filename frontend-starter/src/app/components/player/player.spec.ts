import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { PlayerComponent } from './player';

describe('PlayerComponent', () => {
  let fixture: ComponentFixture<PlayerComponent>;
  const engine = {
    attach: vi.fn(),
    resume: vi.fn().mockResolvedValue(undefined),
    dispose: vi.fn(),
    getWaveform: vi.fn(() => new Uint8Array(0)),
    getFrequencies: vi.fn(() => new Uint8Array(0)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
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
});
