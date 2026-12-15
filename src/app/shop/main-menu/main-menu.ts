import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

import { InstallHint } from '../../shared/install-hint/install-hint';
import { FirebaseService } from '../../shared/services/firebase.service';
import { HeaderTitleService } from '../../shared/services/header-title.service';
import { I18nService } from '../../i18n/i18n.service';

@Component({
  selector: 'app-main-menu',
  imports: [InstallHint, MatIconModule, RouterLink, MatCardModule, MatButtonModule],
  templateUrl: './main-menu.html',
  styleUrl: './main-menu.scss',
})
export class MainMenu {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly isAdmin = inject(FirebaseService).isAdmin;

  constructor() {
    inject(HeaderTitleService).setTitle('titles.shop');
  }
}
