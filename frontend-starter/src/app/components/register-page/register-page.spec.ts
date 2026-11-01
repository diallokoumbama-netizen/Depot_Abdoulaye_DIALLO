import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../shared/services/auth.service';
import { RegisterPageComponent } from './register-page';

describe('RegisterPageComponent', () => {
  const auth = { register: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    auth.register.mockReturnValue(of({}));

    TestBed.configureTestingModule({
      imports: [RegisterPageComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  it('ne soumet pas un formulaire invalide', () => {
    const component = TestBed.createComponent(RegisterPageComponent).componentInstance;

    component.submit();

    expect(component.form.touched).toBe(true);
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('inscrit un utilisateur valide puis ouvre son profil', () => {
    const component = TestBed.createComponent(RegisterPageComponent).componentInstance;
    component.form.setValue({
      name: 'Demo',
      email: 'demo@example.com',
      password: 'password8',
    });

    component.submit();

    expect(auth.register).toHaveBeenCalledWith('Demo', 'demo@example.com', 'password8');
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledWith('/profile');
  });
});
