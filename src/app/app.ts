import { Component, inject, PLATFORM_ID, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  template: `
    <nav>
      <a routerLink="/profile">Profile</a>
      @if (isAuthenticated()) {
        <button (click)="logout()">Logout</button>
      }
    </nav>
    <router-outlet></router-outlet>
  `,
  styles: [`
    nav {
      display: flex;
      gap: 1rem;
      padding: 1rem;
      background: #f5f5f5;
      align-items: center;
    }
    nav a {
      color: #0078d4;
      text-decoration: none;
    }
    nav button {
      margin-left: auto;
      padding: 6px 12px;
      background: #666;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }
  `],
})
export class App implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  isAuthenticated = this.authService.isAuthenticated;

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.authService.checkAuthStatus();
    }
  }

  logout() {
    this.authService.logout();
  }
}
