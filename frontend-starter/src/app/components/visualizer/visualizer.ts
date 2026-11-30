import { AfterViewInit, Component, ElementRef, inject, OnDestroy, viewChild } from '@angular/core';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { barHeights, waveformPoints } from '../../shared/utils/visualizer-draw';

const WIDTH = 600;
const HEIGHT = 120;
const BAR_COUNT = 48;
const BACKGROUND = '#0b1220';
const WAVE_COLOR = '#38bdf8';
const BAR_COLOR = '#4ade80';

@Component({
  selector: 'app-visualizer',
  templateUrl: './visualizer.html',
  styleUrl: './visualizer.css',
})
export class VisualizerComponent implements AfterViewInit, OnDestroy {
  private readonly engine = inject(AudioEngineService);
  private readonly waveCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('wave');
  private readonly spectrumCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('spectrum');

  readonly width = WIDTH;
  readonly height = HEIGHT;

  private waveContext: CanvasRenderingContext2D | null = null;
  private spectrumContext: CanvasRenderingContext2D | null = null;
  private frameId = 0;

  ngAfterViewInit(): void {
    this.waveContext = this.waveCanvas().nativeElement.getContext('2d');
    this.spectrumContext = this.spectrumCanvas().nativeElement.getContext('2d');
    if (!this.waveContext || !this.spectrumContext) return;
    this.frameId = requestAnimationFrame(this.frame);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frameId);
  }

  /** Boucle d'animation : redessine à chaque rafraîchissement de l'écran (~60 fois par seconde). */
  private readonly frame = (): void => {
    this.drawWaveform(this.waveContext!);
    this.drawSpectrum(this.spectrumContext!);
    this.frameId = requestAnimationFrame(this.frame);
  };

  private drawWaveform(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const points = waveformPoints(this.engine.getWaveform(), WIDTH, HEIGHT);
    if (points.length === 0) return;

    ctx.beginPath();
    points.forEach((point, index) =>
      index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y),
    );
    ctx.strokeStyle = WAVE_COLOR;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  private drawSpectrum(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const heights = barHeights(this.engine.getFrequencies(), BAR_COUNT, HEIGHT);
    const slot = WIDTH / BAR_COUNT;
    ctx.fillStyle = BAR_COLOR;
    heights.forEach((barHeight, index) => {
      ctx.fillRect(index * slot + 1, HEIGHT - barHeight, slot - 2, barHeight);
    });
  }
}