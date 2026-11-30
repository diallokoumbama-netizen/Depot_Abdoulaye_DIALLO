import { Component, inject } from '@angular/core';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { EQ_BANDS, EqBand, frequencyLabel, gainLabel } from '../../shared/utils/equalizer';
import { SliderControlComponent } from '../../shared/widgets/slider-control';
import { ToggleSwitchComponent } from '../../shared/widgets/toggle-switch';

@Component({
  selector: 'app-equalizer',
  templateUrl: './equalizer.html',
  styleUrl: './equalizer.css',
  imports: [SliderControlComponent, ToggleSwitchComponent],
})
export class EqualizerComponent {
  private readonly engine = inject(AudioEngineService);

  readonly bands = EQ_BANDS;
  readonly gains = this.engine.eqGains;
  readonly enabled = this.engine.eqEnabled;

  bandLabel(band: EqBand): string {
    return frequencyLabel(band.frequency);
  }

  gainText(index: number): string {
    return gainLabel(this.gains()[index]);
  }

  onGain(index: number, event: Event): void {
    this.engine.setEqGain(index, Number((event.target as HTMLInputElement).value));
  }

  engineGain(index: number, value: number): void { this.engine.setEqGain(index, value); }

  reset(): void {
    this.engine.resetEq();
  }

  toggleEq(enabled: boolean): void { this.engine.setEqEnabled(enabled); }
}
