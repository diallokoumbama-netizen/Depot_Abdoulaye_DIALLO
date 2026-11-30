import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToggleSwitchComponent } from './toggle-switch';

describe('ToggleSwitchComponent', () => {
  let fixture: ComponentFixture<ToggleSwitchComponent>;
  let button: HTMLButtonElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ToggleSwitchComponent] });
    fixture = TestBed.createComponent(ToggleSwitchComponent);
    fixture.componentRef.setInput('label', 'Égaliseur');
    fixture.detectChanges();
    button = fixture.nativeElement.querySelector('button');
  });

  it('est désactivé par défaut et expose son état (role switch, aria-checked)', () => {
    expect(button.getAttribute('role')).toBe('switch');
    expect(button.getAttribute('aria-checked')).toBe('false');
    expect(button.textContent).toContain('Égaliseur : désactivé');
  });

  it('émet true au clic quand il est désactivé', () => {
    const emitted = vi.fn();
    fixture.componentInstance.checkedChange.subscribe(emitted);

    button.click();

    expect(emitted).toHaveBeenCalledWith(true);
  });

  it('affiche « activé » et émet false au clic quand il est activé', () => {
    fixture.componentRef.setInput('checked', true);
    fixture.detectChanges();
    const emitted = vi.fn();
    fixture.componentInstance.checkedChange.subscribe(emitted);

    expect(button.getAttribute('aria-checked')).toBe('true');
    expect(button.textContent).toContain('Égaliseur : activé');

    button.click();
    expect(emitted).toHaveBeenCalledWith(false);
  });
});
