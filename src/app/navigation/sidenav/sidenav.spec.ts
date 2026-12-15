import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { FirebaseMock, createFirebaseMock, provideFirebaseMock } from '../../../testing/firebase-mock';
import { Sidenav } from './sidenav';

describe('Sidenav', () => {
  let firebase: FirebaseMock;
  let fixture: ComponentFixture<Sidenav>;

  const render = async () => {
    fixture = TestBed.createComponent(Sidenav);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };
  const links = (el: HTMLElement) => Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));

  beforeEach(() => {
    firebase = createFirebaseMock();
    TestBed.configureTestingModule({
      imports: [Sidenav],
      providers: [provideRouter([]), ...provideFirebaseMock(firebase)],
    });
  });

  it('offers only home and login before login', async () => {
    const el = await render();
    expect(links(el)).toEqual(['/', '/login']);
    expect(el.querySelector('button')).toBeNull();
  });

  it('logs out and closes the menu', async () => {
    firebase.authUser.set({ uid: 'auth-1' });
    const el = await render();
    expect(links(el)).not.toContain('/control');

    const closed = vi.fn();
    fixture.componentInstance.closeNav.subscribe(closed);
    el.querySelector<HTMLButtonElement>('button.logout')!.click();
    await fixture.whenStable();

    expect(firebase.logoutUser).toHaveBeenCalledOnce();
    expect(closed).toHaveBeenCalledOnce();
  });
});
