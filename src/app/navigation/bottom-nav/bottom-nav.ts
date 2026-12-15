import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../i18n/i18n.service';
import { FirebaseService } from '../../shared/services/firebase.service';

/** Tab bar at the bottom of phones. Only for logged-in users, the others have no pages to switch between. */
@Component({
  selector: 'app-bottom-nav',
  imports: [RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './bottom-nav.html',
  styleUrl: './bottom-nav.scss',
})
export class BottomNav {
  protected readonly t = inject(I18nService).t;
  protected readonly isAuth = inject(FirebaseService).isAuth;
}
