import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { I18nService } from '../i18n/i18n.service';
import { Home } from './home';

describe('Home', () => {
  it('tells visitors that the shop is a demo', async () => {
    TestBed.configureTestingModule({ imports: [Home], providers: [provideRouter([])] });
    TestBed.inject(I18nService).setLanguage('en');
    const fixture = TestBed.createComponent(Home);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('app-demo-notice').textContent).toContain('Demo only:');
  });
});
