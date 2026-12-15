import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';

import { FirebaseService } from '../shared/services/firebase.service';
import { REGISTRATION_OPEN } from '../shared/registration';
import { UiService } from '../shared/services/ui.service';

/** Only lets logged-in users through; others are sent to the login page. */
export const authGuard: CanActivateFn = async () => {
  const firebase = inject(FirebaseService);
  const router = inject(Router);
  const ui = inject(UiService);

  await firebase.authReady;
  if (firebase.isAuth()) {
    return true;
  }
  ui.notify('auth.pleaseLogin');
  return router.createUrlTree(['/login']);
};

/** Sends users without a profile (first login with Google or Facebook) to the form that completes it. */
export const profileGuard: CanActivateChildFn = async (_route, state) => {
  const firebase = inject(FirebaseService);
  const router = inject(Router);
  const ui = inject(UiService);

  await firebase.authReady;
  await firebase.profileReady;
  if (!firebase.profileMissing() || state.url.startsWith('/complete-profile')) {
    return true;
  }
  if (!REGISTRATION_OPEN) {
    ui.notify('auth.registrationClosed', undefined, 4000);
    return router.createUrlTree(['/']);
  }
  ui.notify('auth.completeProfile');
  return router.createUrlTree(['/complete-profile']);
};

/** Only lets admins through (use after authGuard); others are sent to the shop. */
export const adminGuard: CanActivateFn = async () => {
  const firebase = inject(FirebaseService);
  const router = inject(Router);
  const ui = inject(UiService);

  await firebase.authReady;
  await firebase.profileReady;
  if (firebase.isAdmin()) {
    return true;
  }
  ui.notify('auth.adminOnly');
  return router.createUrlTree(['/shop']);
};
