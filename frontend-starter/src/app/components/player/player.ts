import { AfterViewInit, Component, ElementRef, inject, input, OnDestroy, signal, viewChild } from '@angular/core';
import { AudioEngineService } from '../../shared/services/audio-engine.service';
import { VisualizerComponent } from '../visualizer/visualizer';

@Component({
  selector: 'app-player',
  imports: [VisualizerComponent],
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

  ngOnDestroy(): void {
    this.engine.dispose();
  }
}