import { AfterViewInit, Component, computed, ElementRef, inject, input, OnDestroy, signal, viewChild } from '@angular/core';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { balanceLabel } from '../../shared/utils/audio-math';
import { EqualizerComponent } from '../equalizer/equalizer';
import { VisualizerComponent } from '../visualizer/visualizer';
import { VuMeterComponent } from '../vu-meter/vu-meter';
import { RotaryControlComponent } from '../../shared/widgets/rotary-control';
import { EffectsPanelComponent } from '../effects-panel/effects-panel';

@Component({
  selector: 'app-player',
  imports: [VisualizerComponent, VuMeterComponent, EqualizerComponent, RotaryControlComponent, EffectsPanelComponent],
  providers: [AudioEngineService],
  templateUrl: './player.html',
  styleUrl: './player.css',
})
export class PlayerComponent implements AfterViewInit, OnDestroy {
  private readonly engine = inject(AudioEngineService);
  private readonly audio = viewChild.required<ElementRef<HTMLAudioElement>>('audio');

  readonly src = input.required<string>();
  readonly title = input('');
  readonly error = signal('');
  readonly balance = this.engine.balance;
  readonly balanceText = computed(() => balanceLabel(this.balance()));

  ngAfterViewInit(): void {
    this.engine.attach(this.audio().nativeElement);
  }

  onPlay(): void {
    this.error.set('');
    void this.engine.resume();
  }

  onError(): void {
    this.error.set('La lecture de ce fichier audio a échoué.');
  }

  onBalance(event: Event): void {
    this.engine.setBalance(Number((event.target as HTMLInputElement).value));
  }

  resetBalance(): void {
    this.engine.setBalance(0);
  }

  setBalance(value: number): void { this.engine.setBalance(value); }

  ngOnDestroy(): void {
    this.engine.dispose();
  }
}
