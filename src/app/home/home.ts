import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';

import { DemoNotice } from '../shared/demo-notice/demo-notice';
import { InstallHint } from '../shared/install-hint/install-hint';
import { HeaderTitleService } from '../shared/services/header-title.service';
import { I18nService } from '../i18n/i18n.service';
import { REGISTRATION_OPEN } from '../shared/registration';

@Component({
  selector: 'app-home',
  imports: [DemoNotice, InstallHint, RouterLink, MatCardModule],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly isRegistrationOpen = REGISTRATION_OPEN;

  constructor() {
    inject(HeaderTitleService).setTitle('titles.home');
  }
}
