import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RotaryControlComponent } from './rotary-control';

describe('RotaryControlComponent', () => {
  let fixture: ComponentFixture<RotaryControlComponent>;
  let knob: HTMLButtonElement;
  const emitted = vi.fn();

  beforeEach(() => {
    emitted.mockClear();
    TestBed.configureTestingModule({ imports: [RotaryControlComponent] });
    fixture = TestBed.createComponent(RotaryControlComponent);
    fixture.componentRef.setInput('label', 'Balance');
    fixture.componentRef.setInput('min', -1);
    fixture.componentRef.setInput('max', 1);
    fixture.componentRef.setInput('step', 0.01);
    fixture.componentRef.setInput('value', 0);
    fixture.componentRef.setInput('display', 'Centre');
    fixture.detectChanges();
    fixture.componentInstance.valueChange.subscribe(emitted);
    knob = fixture.nativeElement.querySelector('.knob');
  });

  it('affiche le libellé et la valeur, et expose un rôle slider accessible', () => {
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('.label')?.textContent).toBe('Balance');
    expect(el.querySelector('output')?.textContent).toBe('Centre');
    expect(knob.getAttribute('role')).toBe('slider');
    expect(knob.getAttribute('aria-valuenow')).toBe('0');
  });

  it('tourne de -135° (minimum) à +135° (maximum)', () => {
    expect(fixture.componentInstance.angle()).toBe(0);

    fixture.componentRef.setInput('value', -1);
    expect(fixture.componentInstance.angle()).toBe(-135);

    fixture.componentRef.setInput('value', 1);
    expect(fixture.componentInstance.angle()).toBe(135);
  });

  it('change la valeur d’un pas avec les flèches du clavier', () => {
    knob.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    expect(emitted).toHaveBeenLastCalledWith(0.01);

    knob.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(emitted).toHaveBeenLastCalledWith(-0.01);
  });

  it('reste dans les limites [min, max]', () => {
    fixture.componentRef.setInput('value', 1);

    knob.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));

    expect(emitted).toHaveBeenLastCalledWith(1);
  });

  it('change la valeur quand on fait glisser la souris vers le haut', () => {
    knob.setPointerCapture = vi.fn();
    knob.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerId: 1, clientY: 100 }));

    knob.dispatchEvent(Object.assign(new Event('pointermove'), { clientY: 90 }));

    // 10 pixels vers le haut × pas 0.01 × 4 = +0.4
    expect(emitted).toHaveBeenLastCalledWith(expect.closeTo(0.4, 5));
  });
});
