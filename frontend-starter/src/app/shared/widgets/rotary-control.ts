import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-rotary-control',
  template: `<div class="rotary-control">
    <span class="label">{{ label() }}</span>
    <button type="button" class="knob" [style.--angle]="angle() + 'deg'" (pointerdown)="start($event)"
      (keydown.arrowleft)="nudge(-1)" (keydown.arrowdown)="nudge(-1)"
      (keydown.arrowright)="nudge(1)" (keydown.arrowup)="nudge(1)"
      [attr.aria-label]="label()" [attr.aria-valuemin]="min()" [attr.aria-valuemax]="max()"
      [attr.aria-valuenow]="value()" role="slider" tabindex="0">
      <span class="indicator"></span>
    </button>
    <output>{{ display() }}</output>
  </div>`,
  styles: [`.rotary-control{display:grid;justify-items:center;gap:.3rem;min-width:4rem;color:var(--text,#f0eff4);font-size:.8rem}.knob{width:3.2rem;height:3.2rem;border:1px solid var(--border,#393743);border-radius:50%;background:radial-gradient(circle at 35% 30%,#393743,#17161d 72%);box-shadow:0 3px 8px #0008;touch-action:none;cursor:ns-resize}.knob:focus-visible{outline:2px solid var(--accent,#d4fa57);outline-offset:3px}.indicator{display:block;width:2px;height:1rem;margin:0 auto;border-radius:2px;background:var(--accent,#d4fa57);transform:rotate(var(--angle)) translateY(-.1rem);transform-origin:center 1.2rem}.rotary-control output{font-variant-numeric:tabular-nums;color:var(--muted,#aaa6b5)}`],
})
export class RotaryControlComponent {
  readonly label = input('Control');
  readonly value = input(0);
  readonly min = input(-1);
  readonly max = input(1);
  readonly step = input(0.01);
  readonly display = input('');
  readonly valueChange = output<number>();
  readonly angle = computed(() => -135 + ((this.value() - this.min()) / (this.max() - this.min())) * 270);

  start(event: PointerEvent): void {
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    const originY = event.clientY;
    const originValue = this.value();
    const move = (pointer: PointerEvent) => this.emit(originValue + (originY - pointer.clientY) * this.step() * 4);
    const end = () => { target.removeEventListener('pointermove', move); target.removeEventListener('pointerup', end); };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', end, { once: true });
  }

  nudge(direction: number): void { this.emit(this.value() + direction * this.step()); }
  private emit(value: number): void {
    const rounded = Math.round(value / this.step()) * this.step();
    this.valueChange.emit(Math.min(this.max(), Math.max(this.min(), rounded)));
  }
}
