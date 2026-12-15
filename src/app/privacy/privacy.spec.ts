import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { I18nService } from '../i18n/i18n.service';
import { Privacy } from './privacy';

describe('Privacy', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [Privacy], providers: [provideRouter([])] }));

  it('has the same sections in German and English', async () => {
    const i18n = TestBed.inject(I18nService);
    const fixture = TestBed.createComponent(Privacy);
    const el: HTMLElement = fixture.nativeElement;

    i18n.setLanguage('de');
    await fixture.whenStable();
    expect(el.querySelectorAll('h2')).toHaveLength(10);
    expect(el.textContent).toContain('Deine Rechte');

    i18n.setLanguage('en');
    await fixture.whenStable();
    expect(el.querySelectorAll('h2')).toHaveLength(10);
    expect(el.textContent).toContain('Your rights');
  });
});
