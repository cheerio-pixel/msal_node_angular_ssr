import { Injectable, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';

export interface User {
  username: string;
  name: string;
  homeAccountId: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly http = inject(HttpClient);

  private readonly _user = signal<User | null>(null);
  private readonly _isAuthenticated = signal(false);
  private readonly _isLoading = signal(true);

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = this._isAuthenticated.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.checkAuthStatus();
    }
  }

  checkAuthStatus() {
    this._isLoading.set(true);
    this.http.get<{ isAuthenticated: boolean; user: User | null }>('/auth/status')
      .subscribe({
        next: (response) => {
          this._isAuthenticated.set(response.isAuthenticated);
          this._user.set(response.user);
          this._isLoading.set(false);
        },
        error: () => {
          this._isAuthenticated.set(false);
          this._user.set(null);
          this._isLoading.set(false);
        },
      });
  }

  login() {
    if (isPlatformBrowser(this.platformId)) {
      window.location.href = '/auth/login';
    }
  }

  logout() {
    this.http.get('/auth/logout', { withCredentials: true })
      .subscribe({
        next: () => {
          this._user.set(null);
          this._isAuthenticated.set(false);
          if (isPlatformBrowser(this.platformId)) {
            window.location.href = '/';
          }
        },
        error: () => {
          this._user.set(null);
          this._isAuthenticated.set(false);
        },
      });
  }
}
