import { Component, effect, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { DateAdapter } from '@angular/material/core';
import { MatIconRegistry } from '@angular/material/icon';
import { MatSidenavContent, MatSidenavModule } from '@angular/material/sidenav';
import { filter } from 'rxjs';

import { I18nService } from './i18n/i18n.service';
import { BottomNav } from './navigation/bottom-nav/bottom-nav';
import { Footer } from './navigation/footer/footer';
import { Header } from './navigation/header/header';
import { Sidenav } from './navigation/sidenav/sidenav';
import { InstallService } from './shared/services/install.service';
import { FirebaseService } from './shared/services/firebase.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, MatSidenavModule, Header, Sidenav, Footer, BottomNav],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly content = viewChild(MatSidenavContent);

  constructor() {
    // The content of the side menu scrolls, not the window, so the router cannot reset the position itself
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.content()?.scrollTo({ top: 0 }));

    // Starts the auth listener as soon as the app boots
    inject(FirebaseService);
    // Right away as well: the browser reports only once that the shop can be installed
    inject(InstallService);

    const iconRegistry = inject(MatIconRegistry);
    iconRegistry.setDefaultFontSetClass('material-symbols-rounded', 'mat-ligature-font');
    const sanitizer = inject(DomSanitizer);
    iconRegistry.addSvgIcon('flower', sanitizer.bypassSecurityTrustResourceUrl('assets/icons/flower.svg'));
    iconRegistry.addSvgIcon('bouquet', sanitizer.bypassSecurityTrustResourceUrl('assets/icons/bouquet.svg'));

    // Datepickers show month names and date format of the selected language
    const i18n = inject(I18nService);
    const dateAdapter = inject(DateAdapter);
    effect(() => dateAdapter.setLocale(i18n.locale()));
  }
}
