import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { FirebaseMock, createFirebaseMock, provideFirebaseMock } from '../../../testing/firebase-mock';
import { BottomNav } from './bottom-nav';

describe('BottomNav', () => {
  let firebase: FirebaseMock;

  const render = async () => {
    const fixture = TestBed.createComponent(BottomNav);
    await fixture.whenStable();
    return Array.from<HTMLAnchorElement>(fixture.nativeElement.querySelectorAll('a')).map((a) => a.getAttribute('href'));
  };

  beforeEach(() => {
    firebase = createFirebaseMock();
    TestBed.configureTestingModule({
      imports: [BottomNav],
      providers: [provideRouter([]), ...provideFirebaseMock(firebase)],
    });
  });

  it('is hidden before login', async () => {
    expect(await render()).toEqual([]);
  });

  it('links the main pages after login', async () => {
    firebase.authUser.set({ uid: 'auth-1' });
    expect(await render()).toEqual(['/', '/bouquets', '/orders', '/profile']);
  });
});
