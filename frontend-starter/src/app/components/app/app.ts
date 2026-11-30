import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../shared/services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly isDarkMode = signal(true);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);

  constructor() {
    const savedTheme = this.document.defaultView?.localStorage.getItem('gpc-theme');
    this.applyTheme(savedTheme === 'light' ? 'light' : 'dark');
  }

  toggleTheme(): void {
    this.applyTheme(this.document.documentElement.dataset['theme'] === 'dark' ? 'light' : 'dark');
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  private applyTheme(theme: 'light' | 'dark'): void {
    this.document.documentElement.dataset['theme'] = theme;
    this.isDarkMode.set(theme === 'dark');
    this.document.defaultView?.localStorage.setItem('gpc-theme', theme);
  }
}
