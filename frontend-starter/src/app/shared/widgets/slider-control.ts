import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-slider-control',
  template: `<label class="slider-control"><span>{{ label() }}</span><input type="range" [min]="min()" [max]="max()" [step]="step()" [value]="value()" [attr.aria-label]="label()" (input)="valueChange.emit(+$any($event.target).value)" /><output>{{ display() }}</output></label>`,
  styles: [`.slider-control{display:grid;justify-items:center;gap:.35rem;color:var(--text,#f0eff4);font-size:.8rem}.slider-control input{width:1.6rem;height:8rem;accent-color:var(--accent,#d4fa57);writing-mode:vertical-lr;direction:rtl}.slider-control output{min-width:3.5rem;text-align:center;color:var(--muted,#aaa6b5);font-variant-numeric:tabular-nums}`],
})
export class SliderControlComponent {
  readonly label = input('Curseur'); readonly value = input(0); readonly min = input(0); readonly max = input(100); readonly step = input(1); readonly display = input(''); readonly valueChange = output<number>();
}
