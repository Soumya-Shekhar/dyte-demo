import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, HealthResponse, UserResponse } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-demo',
  imports: [FormsModule, JsonPipe, RouterLink],
  templateUrl: './demo.html',
  styleUrl: './demo.scss',
})
export class Demo {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  protected readonly health = signal<HealthResponse | null>(null);
  protected readonly healthError = signal<string | null>(null);
  protected readonly user = signal<UserResponse | null>(null);
  protected readonly authError = signal<string | null>(null);
  protected readonly token = this.auth.token;

  protected email = '';
  protected password = '';
  protected displayName = 'Demo User';

  protected checkHealth(): void {
    this.healthError.set(null);
    this.api.health().subscribe({
      next: (data) => this.health.set(data),
      error: () => this.healthError.set('Cannot reach API. Is BE running on port 8000?'),
    });
  }

  protected register(): void {
    this.authError.set(null);
    this.api.register(this.email, this.password, this.displayName).subscribe({
      next: (res) => this.onToken(res.access_token),
      error: (err) => this.authError.set(err.error?.detail ?? 'Register failed'),
    });
  }

  protected login(): void {
    this.authError.set(null);
    this.api.login(this.email, this.password).subscribe({
      next: (res) => this.onToken(res.access_token),
      error: () => this.authError.set('Invalid email or password'),
    });
  }

  protected loadMe(): void {
    if (!this.auth.isLoggedIn()) {
      this.authError.set('No token — register or login first');
      return;
    }
    this.authError.set(null);
    this.api.me().subscribe({
      next: (u) => this.user.set(u),
      error: () => this.authError.set('Token invalid or expired'),
    });
  }

  protected logout(): void {
    this.auth.clearToken();
    this.user.set(null);
  }

  private onToken(accessToken: string): void {
    this.auth.setToken(accessToken);
    this.loadMe();
  }
}
