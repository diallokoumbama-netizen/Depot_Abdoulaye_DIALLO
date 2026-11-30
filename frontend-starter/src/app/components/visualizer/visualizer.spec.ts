import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { VisualizerComponent } from './visualizer';

describe('VisualizerComponent', () => {
  const engine = {
    getWaveform: vi.fn(() => new Uint8Array(64).fill(200)),
    getFrequencies: vi.fn(() => new Uint8Array(256).fill(128)),
  };
  const fakeContext = {
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
  };
  let frameCallback: FrameRequestCallback | undefined;
  let cancelSpy: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<VisualizerComponent>;

  beforeEach(() => {
    vi.clearAllMocks();
    frameCallback = undefined;
    cancelSpy = vi.fn();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frameCallback = callback;
      return 7;
    });
    vi.stubGlobal('cancelAnimationFrame', cancelSpy);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      fakeContext as unknown as CanvasRenderingContext2D,
    );

    TestBed.configureTestingModule({
      imports: [VisualizerComponent],
      providers: [{ provide: AudioEngineService, useValue: engine }],
    });
    fixture = TestBed.createComponent(VisualizerComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('affiche deux canvas (forme d’onde et fréquences)', () => {
    expect(fixture.nativeElement.querySelectorAll('canvas').length).toBe(2);
  });

  it('dessine la forme d’onde et les barres à chaque image', () => {
    frameCallback?.(0);

    expect(engine.getWaveform).toHaveBeenCalled();
    expect(engine.getFrequencies).toHaveBeenCalled();
    expect(fakeContext.stroke).toHaveBeenCalled(); // ligne de l'onde
    expect(fakeContext.fillRect).toHaveBeenCalled(); // fond + barres
  });

  it('arrête l’animation quand le composant est détruit', () => {
    fixture.destroy();

    expect(cancelSpy).toHaveBeenCalledWith(7);
  });
});
