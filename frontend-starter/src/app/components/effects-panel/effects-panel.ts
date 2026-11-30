import { Component, inject } from '@angular/core';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { SliderControlComponent } from '../../shared/widgets/slider-control';

@Component({
  selector: 'app-effects-panel',
  imports: [SliderControlComponent],
  templateUrl: './effects-panel.html',
  styleUrl: './effects-panel.css',
})
export class EffectsPanelComponent {
  readonly engine = inject(AudioEngineService);
  readonly reverb = this.engine.reverbMix;
  readonly distortion = this.engine.distortionAmount;
  readonly delay = this.engine.delayTime;
  readonly cutoff = this.engine.filterCutoff;
  readonly resonance = this.engine.filterResonance;
  setReverb(value: number): void { this.engine.setReverbMix(value); }
  setDistortion(value: number): void { this.engine.setDistortionAmount(value); }
  setDelay(value: number): void { this.engine.setDelayTime(value); }
  setCutoff(value: number): void { this.engine.setFilterCutoff(value); }
  setResonance(value: number): void { this.engine.setFilterResonance(value); }
  formatPercent(value: number): string { return `${Math.round(value * 100)} %`; }
  formatMs(value: number): string { return `${Math.round(value * 1000)} ms`; }
  formatHz(value: number): string { return value >= 1000 ? `${(value / 1000).toFixed(1)} kHz` : `${Math.round(value)} Hz`; }
}
