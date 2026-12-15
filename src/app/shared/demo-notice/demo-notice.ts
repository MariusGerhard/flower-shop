import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../i18n/i18n.service';

/** Tells visitors that the shop is only a demo and nothing is sold. */
@Component({
  selector: 'app-demo-notice',
  imports: [MatIconModule],
  templateUrl: './demo-notice.html',
  styleUrl: './demo-notice.scss',
})
export class DemoNotice {
  protected readonly t = inject(I18nService).t;
}
