import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SliderControlComponent } from './slider-control';

describe('SliderControlComponent', () => {
  let fixture: ComponentFixture<SliderControlComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SliderControlComponent] });
    fixture = TestBed.createComponent(SliderControlComponent);
    fixture.componentRef.setInput('label', 'Reverb');
    fixture.componentRef.setInput('min', 0);
    fixture.componentRef.setInput('max', 1);
    fixture.componentRef.setInput('step', 0.01);
    fixture.componentRef.setInput('value', 0.5);
    fixture.componentRef.setInput('display', '50 %');
    fixture.detectChanges();
  });

  it('affiche le libellé, la valeur formatée et un curseur accessible', () => {
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('span')?.textContent).toBe('Reverb');
    expect(el.querySelector('output')?.textContent).toBe('50 %');
    expect(el.querySelector('input[type="range"]')?.getAttribute('aria-label')).toBe('Reverb');
  });

  it('émet la nouvelle valeur (un nombre) quand on déplace le curseur', () => {
    const emitted = vi.fn();
    fixture.componentInstance.valueChange.subscribe(emitted);

    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.value = '0.8';
    input.dispatchEvent(new Event('input'));

    expect(emitted).toHaveBeenCalledWith(0.8);
  });
});
