import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { FirebaseMock, createFirebaseMock, provideFirebaseMock, testUser } from '../../../testing/firebase-mock';
import { I18nService } from '../../i18n/i18n.service';
import { HeaderTitleService } from '../../shared/services/header-title.service';
import { REGISTRATION_OPEN } from '../../shared/registration';
import { Header } from './header';

describe('Header', () => {
  let firebase: FirebaseMock;

  const linkTexts = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('.navigation-bar a span')).map((a) => a.textContent?.trim());

  beforeEach(() => {
    firebase = createFirebaseMock();
    TestBed.configureTestingModule({
      imports: [Header],
      providers: [provideRouter([]), ...provideFirebaseMock(firebase)],
    });
  });

  it('shows the current page title', async () => {
    TestBed.inject(HeaderTitleService).setTitle('titles.bouquets');
    const fixture = TestBed.createComponent(Header);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.nav-item').textContent.trim()).toBe('Bouquets');
  });

  it('shows Home, Login and, if open, Register for anonymous users', async () => {
    const fixture = TestBed.createComponent(Header);
    await fixture.whenStable();

    expect(linkTexts(fixture.nativeElement)).toEqual(['Home', 'Login', ...(REGISTRATION_OPEN ? ['Register'] : [])]);
  });

  it('shows the shop links and Logout for logged-in users', async () => {
    firebase.authUser.set({ uid: 'auth-1' });
    const fixture = TestBed.createComponent(Header);
    await fixture.whenStable();

    expect(linkTexts(fixture.nativeElement)).toEqual([
      'Custom',
      'Bouquets',
      'Profile',
      'My Orders',
      'Shop',
      'Home',
      'Logout',
    ]);
  });

  it('shows the Control link only to admins', async () => {
    firebase.authUser.set({ uid: 'auth-1' });
    firebase.profile.set(testUser({ role: 'employee' }));
    const fixture = TestBed.createComponent(Header);
    await fixture.whenStable();
    expect(linkTexts(fixture.nativeElement)).not.toContain('Control');

    firebase.profile.set(testUser({ role: 'admin' }));
    await fixture.whenStable();
    expect(linkTexts(fixture.nativeElement)).toContain('Control');
  });

  it('logs out when Logout is clicked', async () => {
    firebase.authUser.set({ uid: 'auth-1' });
    const fixture = TestBed.createComponent(Header);
    await fixture.whenStable();

    const logout = Array.from<HTMLAnchorElement>(fixture.nativeElement.querySelectorAll('a')).find(
      (a) => a.querySelector('span')?.textContent === 'Logout',
    );
    logout!.click();

    expect(firebase.logoutUser).toHaveBeenCalledOnce();
  });

  it('emits toggleNav when the menu button is clicked', async () => {
    const fixture = TestBed.createComponent(Header);
    const toggled = vi.fn();
    fixture.componentInstance.toggleNav.subscribe(toggled);
    await fixture.whenStable();

    fixture.nativeElement.querySelector('button[aria-label="Open menu"]').click();

    expect(toggled).toHaveBeenCalledOnce();
  });

  describe('language switch', () => {
    beforeEach(() => TestBed.inject(I18nService).setLanguage('en'));

    it('shows the flag of the current language', async () => {
      const fixture = TestBed.createComponent(Header);
      await fixture.whenStable();

      const flag = (fixture.nativeElement as HTMLElement).querySelector<HTMLImageElement>('.language-button img')!;
      expect(flag.getAttribute('src')).toBe('/assets/flags/en.svg');
      expect(flag.alt).toBe('English');
    });

    it('switches all texts to German via the flag menu', async () => {
      const fixture = TestBed.createComponent(Header);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;

      el.querySelector<HTMLButtonElement>('.language-button')!.click();
      await fixture.whenStable();
      const items = Array.from(document.querySelectorAll<HTMLButtonElement>('.mat-mdc-menu-item'));
      expect(items.map((i) => i.textContent?.trim())).toEqual(['Deutsch', 'English']);

      items[0].click();
      await fixture.whenStable();

      expect(linkTexts(el)).toEqual(['Start', 'Anmelden', ...(REGISTRATION_OPEN ? ['Registrieren'] : [])]);
      expect(el.querySelector('.nav-item')!.textContent!.trim()).toBe('Start');
      expect(el.querySelector('.language-button img')!.getAttribute('src')).toBe('/assets/flags/de.svg');
      expect(el.querySelector('.language-button')!.getAttribute('aria-label')).toBe('Sprache wechseln');
    });
  });
});
