import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { VuMeterComponent } from './vu-meter';

describe('VuMeterComponent', () => {
  const engine = { getLevels: vi.fn(() => ({ left: 1, right: 0 })) };
  let frameCallback: FrameRequestCallback | undefined;
  let cancelSpy: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<VuMeterComponent>;

  beforeEach(() => {
    vi.clearAllMocks();
    engine.getLevels.mockReturnValue({ left: 1, right: 0 });
    frameCallback = undefined;
    cancelSpy = vi.fn();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frameCallback = callback;
      return 9;
    });
    vi.stubGlobal('cancelAnimationFrame', cancelSpy);

    TestBed.configureTestingModule({
      imports: [VuMeterComponent],
      providers: [{ provide: AudioEngineService, useValue: engine }],
    });
    fixture = TestBed.createComponent(VuMeterComponent);
    fixture.detectChanges();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('affiche un vu-mètre par canal', () => {
    expect(fixture.nativeElement.querySelectorAll('[role="meter"]').length).toBe(2);
  });

  it('met à jour chaque canal avec le niveau mesuré', () => {
    frameCallback?.(0);
    fixture.detectChanges();

    const [left, right] = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('[role="meter"]'));
    expect(left.getAttribute('aria-valuenow')).toBe('100');
    expect(right.getAttribute('aria-valuenow')).toBe('0');
  });

  it('redescend progressivement quand le son s’arrête', () => {
    frameCallback?.(0);
    engine.getLevels.mockReturnValue({ left: 0, right: 0 });
    frameCallback?.(16);

    expect(fixture.componentInstance.left()).toBeCloseTo(0.85);
  });

  it('arrête l’animation quand le composant est détruit', () => {
    fixture.destroy();

    expect(cancelSpy).toHaveBeenCalledWith(9);
  });
});
