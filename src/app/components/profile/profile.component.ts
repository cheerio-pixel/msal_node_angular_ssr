import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-profile',
  imports: [CommonModule],
  template: `
    <div class="profile-container">
      <h1>Profile</h1>
      
      @if (user(); as user) {
        <div class="user-info">
          <p><strong>Name:</strong> {{ user.name }}</p>
          <p><strong>Username:</strong> {{ user.username }}</p>
        </div>
      }

      <div class="actions">
        <button (click)="callApi()">Call Protected API</button>
        <button (click)="logout()" class="logout-btn">Logout</button>
      </div>

      @if (apiResponse()) {
        <div class="api-response">
          <h3>API Response:</h3>
          <pre>{{ apiResponse() | json }}</pre>
        </div>
      }

      @if (error()) {
        <div class="error">
          <p>{{ error() }}</p>
        </div>
      }
    </div>
  `,
  styles: [`
    .profile-container {
      padding: 2rem;
      font-family: sans-serif;
      max-width: 600px;
      margin: 0 auto;
    }
    .user-info {
      background: #f5f5f5;
      padding: 1rem;
      border-radius: 8px;
      margin: 1rem 0;
    }
    .user-info p {
      margin: 0.5rem 0;
    }
    .actions {
      display: flex;
      gap: 1rem;
      margin: 1rem 0;
    }
    button {
      padding: 10px 20px;
      font-size: 14px;
      background-color: #0078d4;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }
    button:hover {
      background-color: #106ebe;
    }
    .logout-btn {
      background-color: #666;
    }
    .logout-btn:hover {
      background-color: #444;
    }
    .api-response {
      margin-top: 1rem;
      padding: 1rem;
      background: #e7f3e7;
      border-radius: 8px;
    }
    .api-response pre {
      overflow-x: auto;
      font-size: 12px;
    }
    .error {
      margin-top: 1rem;
      padding: 1rem;
      background: #ffe7e7;
      border-radius: 8px;
      color: #c00;
    }
  `],
})
export class ProfileComponent {
  private readonly authService = inject(AuthService);
  private readonly http = inject(HttpClient);

  user = this.authService.user;
  apiResponse = signal<object | null>(null);
  error = signal<string | null>(null);

  callApi() {
    this.http.get('/api', { withCredentials: true })
      .subscribe({
        next: (response) => {
          this.apiResponse.set(response);
          this.error.set(null);
        },
        error: (err) => {
          this.error.set(err.message || 'API call failed');
          this.apiResponse.set(null);
        },
      });
  }

  logout() {
    this.authService.logout();
  }
}
