import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { FirebaseService } from '../../shared/services/firebase.service';
import { HeaderTitleService } from '../../shared/services/header-title.service';
import { I18nService } from '../../i18n/i18n.service';
import { REGISTRATION_OPEN } from '../../shared/registration';

@Component({
  selector: 'app-login',
  imports: [
    MatIconModule,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  private readonly firebase = inject(FirebaseService);

  protected readonly isRegistrationOpen = REGISTRATION_OPEN;
  protected readonly isLoading = signal(false);
  protected readonly isAuth = this.firebase.isAuth;
  /** Set while the login window of Google or Facebook is open and until the shop appears. Replaces the form. */
  protected readonly waitingFor = signal<'Google' | 'Facebook' | null>(null);
  private attempt = 0;

  constructor() {
    inject(HeaderTitleService).setTitle('titles.login');
  }

  protected async onSubmit(form: NgForm): Promise<void> {
    await this.run(() => this.firebase.loginUser({ email: form.value.email, password: form.value.password }));
  }

  protected async onLogin(provider: 'Google' | 'Facebook'): Promise<void> {
    this.waitingFor.set(provider);
    await this.run(() => (provider === 'Google' ? this.firebase.loginGoogle() : this.firebase.loginFacebook()));
  }

  /** Firebase notices a closed login window only after some seconds, so the user can go back right away. */
  protected showForm(): void {
    this.attempt++;
    this.isLoading.set(false);
    this.waitingFor.set(null);
  }

  private async run(action: () => Promise<void>): Promise<void> {
    const attempt = ++this.attempt;
    this.isLoading.set(true);
    try {
      await action();
    } catch {
      // Error is already shown by FirebaseService
    } finally {
      // Not when the user has gone back and started another login in the meantime
      if (attempt === this.attempt) {
        this.showForm();
      }
    }
  }
}
