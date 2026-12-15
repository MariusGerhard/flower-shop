import { CdkScrollable } from '@angular/cdk/scrolling';
import { CurrencyPipe } from '@angular/common';
import { Component, Injector, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerIntl, MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { catchError, of } from 'rxjs';

import { DemoNotice } from '../../shared/demo-notice/demo-notice';
import { bouquetPicture } from '../../shared/bouquet-picture';
import { AutofocusDirective } from '../../shared/directives/autofocus.directive';
import { Bouquet } from '../../shared/models/bouquet.model';
import { ORDER_EVENTS } from '../../shared/models/order.model';
import { FirebaseService } from '../../shared/services/firebase.service';
import { HeaderTitleService } from '../../shared/services/header-title.service';
import { UiService } from '../../shared/services/ui.service';
import { I18nDatepickerIntl } from '../../i18n/i18n-datepicker-intl';
import { I18nService } from '../../i18n/i18n.service';

type Mode = 'list' | 'detail' | 'order' | 'extras';

// firestore.rules checks the total with the same values
const EVENT_PRICE = 2.5;
const MESSAGE_PRICE = 3;

@Component({
  selector: 'app-bouquets',
  imports: [
    DemoNotice,
    AutofocusDirective,
    CurrencyPipe,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
  ],
  templateUrl: './bouquets.html',
  providers: [{ provide: MatDatepickerIntl, useClass: I18nDatepickerIntl }],
  styleUrl: './bouquets.scss',
})
export class Bouquets {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  private readonly firebase = inject(FirebaseService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);

  protected readonly events = ORDER_EVENTS;
  protected readonly picture = bouquetPicture;
  protected readonly mode = signal<Mode>('list');

  /** The scrolling part of the page (content of the side menu) */
  private readonly page = inject(CdkScrollable, { optional: true });
  private listPosition = 0;

  // ----- list -----
  /** undefined while loading */
  private readonly bouquets = toSignal(
    this.firebase.watchBouquets().pipe(
      catchError((err) => {
        this.ui.showError(err, 'bouquets.loadFailed');
        return of([] as Bouquet[]);
      }),
    ),
  );
  protected readonly isLoading = computed(() => this.bouquets() === undefined);
  protected readonly listFilter = signal('');
  protected readonly visibleBouquets = computed(() => {
    const text = this.listFilter().trim().toLowerCase();
    const all = this.bouquets() ?? [];
    if (!text) {
      return all;
    }
    return all.filter((b) => [b.name, b.flower, b.category].some((v) => v?.toLowerCase().includes(text)));
  });

  // ----- order -----
  protected readonly selected = signal<Bouquet | null>(null);
  protected readonly event = signal('');
  protected readonly message = signal('');
  protected readonly pickUpDate = signal<Date | null>(null);
  protected readonly isOrdering = signal(false);
  protected readonly totalPrice = computed(() => {
    const base = Number(this.selected()?.price ?? 0);
    return base + (this.event() ? EVENT_PRICE : 0) + (this.message() ? MESSAGE_PRICE : 0);
  });
  protected readonly minDate = this.addDays(new Date(), 1);
  protected readonly maxDate = this.addDays(new Date(), 21);

  constructor() {
    inject(HeaderTitleService).setTitle('titles.bouquets');

    // Every step starts at the top, and the list where it was left
    const injector = inject(Injector);
    effect(() => {
      const top = this.mode() === 'list' ? this.listPosition : 0;
      afterNextRender(() => this.page?.scrollTo({ top }), { injector });
    });
  }

  /** "Available from February to December", in the selected language */
  protected season({ seasonStart, seasonEnd }: Bouquet): string {
    if (Number(seasonStart) === 1 && Number(seasonEnd) === 12) {
      return this.t('bouquets.allYear');
    }
    const month = (value: number) =>
      new Intl.DateTimeFormat(this.i18n.locale(), { month: 'long' }).format(new Date(2000, Number(value) - 1));
    return this.t('bouquets.available', { start: month(seasonStart), end: month(seasonEnd) });
  }

  protected onDetails(bouquet: Bouquet): void {
    this.listPosition = this.page?.measureScrollOffset('top') ?? 0;
    this.selected.set(bouquet);
    this.event.set('');
    this.message.set('');
    this.pickUpDate.set(null);
    this.mode.set('detail');
  }

  protected back(): void {
    this.mode.set(this.mode() === 'detail' ? 'list' : 'detail');
  }

  protected async onOrder(): Promise<void> {
    const bouquet = this.selected();
    const user = this.firebase.profile();
    const pickUpDate = this.pickUpDate();
    if (!bouquet || !user || !pickUpDate) {
      this.ui.notify('bouquets.needPickUp');
      return;
    }
    this.isOrdering.set(true);
    try {
      await this.firebase.placeOrder({
        userId: user.id,
        userName: `${user.firstName} ${user.lastName}`,
        bouquetId: bouquet.id,
        bouquetName: bouquet.name,
        price: this.totalPrice(),
        orderDate: new Date().toISOString(),
        pickUpDate: pickUpDate.toDateString(),
        event: this.event(),
        message: this.message(),
      });
      this.ui.notify('bouquets.orderSuccess', { name: bouquet.name });
      await this.router.navigate(['/shop']);
    } catch (err) {
      this.ui.showError(err, 'bouquets.orderFailed');
    } finally {
      this.isOrdering.set(false);
    }
  }

  private addDays(date: Date, days: number): Date {
    date.setDate(date.getDate() + days);
    return date;
  }
}
