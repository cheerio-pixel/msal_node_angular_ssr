import { Component, inject } from '@angular/core';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-login',
  imports: [],
  template: `
    <div class="login-container">
      <h1>Welcome</h1>
      <p>Please sign in to continue</p>
      <button (click)="login()">
        Sign in with Microsoft
      </button>
    </div>
  `,
  styles: [`
    .login-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      font-family: sans-serif;
    }
    h1 {
      margin-bottom: 0.5rem;
    }
    p {
      margin-bottom: 2rem;
      color: #666;
    }
    button {
      padding: 12px 24px;
      font-size: 16px;
      background-color: #0078d4;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }
    button:hover {
      background-color: #106ebe;
    }
  `],
})
export class LoginComponent {
  private readonly authService = inject(AuthService);

  login() {
    this.authService.login();
  }
}
