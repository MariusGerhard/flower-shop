import { Component, inject, output } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';

import { FirebaseService } from '../../shared/services/firebase.service';
import { InstallService } from '../../shared/services/install.service';
import { APP_VERSION } from '../../shared/version';
import { I18nService } from '../../i18n/i18n.service';
import { REGISTRATION_OPEN } from '../../shared/registration';

@Component({
  selector: 'app-sidenav',
  imports: [RouterLink, RouterLinkActive, MatListModule, MatIconModule],
  templateUrl: './sidenav.html',
  styleUrl: './sidenav.scss',
})
export class Sidenav {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  private readonly firebase = inject(FirebaseService);
  private readonly router = inject(Router);
  private readonly app = inject(InstallService);

  readonly closeNav = output<void>();

  protected readonly isRegistrationOpen = REGISTRATION_OPEN;
  protected readonly isAuth = this.firebase.isAuth;
  protected readonly isAdmin = this.firebase.isAdmin;

  protected readonly installWay = this.app.way;
  protected readonly version = APP_VERSION;

  protected async onInstall(): Promise<void> {
    this.closeNav.emit();
    if (this.installWay() === 'ios') {
      // There is nothing to click on iPhones, so show the instructions on the home page
      this.app.showHint();
      await this.router.navigate(['/']);
    } else {
      await this.app.install();
    }
  }

  protected async onLogout(): Promise<void> {
    await this.firebase.logoutUser();
    this.closeNav.emit();
  }
}
