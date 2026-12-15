import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

import { I18nService } from '../../i18n/i18n.service';
import { InstallService } from '../services/install.service';

/** Suggests installing the shop as an app, as long as it is possible and the user has not hidden the hint. */
@Component({
  selector: 'app-install-hint',
  imports: [MatButtonModule],
  templateUrl: './install-hint.html',
  styleUrl: './install-hint.scss',
})
export class InstallHint {
  protected readonly t = inject(I18nService).t;
  protected readonly app = inject(InstallService);
}
