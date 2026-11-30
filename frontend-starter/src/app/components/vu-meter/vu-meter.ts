import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { levelToPercent, smoothLevel } from '../../shared/utils/audio-math';

@Component({
  selector: 'app-vu-meter',
  templateUrl: './vu-meter.html',
  styleUrl: './vu-meter.css',
})
export class VuMeterComponent implements OnInit, OnDestroy {
  private readonly engine = inject(AudioEngineService);
  private frameId = 0;

  readonly left = signal(0);
  readonly right = signal(0);

  ngOnInit(): void {
    this.frameId = requestAnimationFrame(this.frame);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frameId);
  }

  percent(level: number): number {
    return Math.round(levelToPercent(level));
  }

  private readonly frame = (): void => {
    const levels = this.engine.getLevels();
    this.left.update((previous) => smoothLevel(previous, levels.left));
    this.right.update((previous) => smoothLevel(previous, levels.right));
    this.frameId = requestAnimationFrame(this.frame);
  };
}