import { Component, inject } from '@angular/core';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { EQ_BANDS, EqBand, frequencyLabel, gainLabel } from '../../shared/utils/equalizer';

@Component({
  selector: 'app-equalizer',
  templateUrl: './equalizer.html',
  styleUrl: './equalizer.css',
})
export class EqualizerComponent {
  private readonly engine = inject(AudioEngineService);

  readonly bands = EQ_BANDS;
  readonly gains = this.engine.eqGains;

  bandLabel(band: EqBand): string {
    return frequencyLabel(band.frequency);
  }

  gainText(index: number): string {
    return gainLabel(this.gains()[index]);
  }

  onGain(index: number, event: Event): void {
    this.engine.setEqGain(index, Number((event.target as HTMLInputElement).value));
  }

  reset(): void {
    this.engine.resetEq();
  }
}