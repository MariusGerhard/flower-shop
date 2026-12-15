import { NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';

import { I18nService } from '../i18n/i18n.service';
import { OPERATOR, missingOperatorFields } from '../shared/operator';
import { HeaderTitleService } from '../shared/services/header-title.service';

/** Privacy policy. The long texts live in the template (both languages), not in the translation files. */
@Component({
  selector: 'app-privacy',
  imports: [NgTemplateOutlet, RouterLink, MatCardModule],
  templateUrl: './privacy.html',
  styleUrl: './privacy.scss',
})
export class Privacy {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly operator = OPERATOR;
  protected readonly isIncomplete = missingOperatorFields().length > 0;

  constructor() {
    inject(HeaderTitleService).setTitle('titles.privacy');
  }
}
