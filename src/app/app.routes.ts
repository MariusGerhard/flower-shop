import { Routes } from '@angular/router';

import { adminGuard, authGuard, profileGuard } from './auth/auth.guard';
import { Home } from './home/home';
import { REGISTRATION_OPEN } from './shared/registration';

const register = () => import('./auth/register/register').then((m) => m.Register);

export const routes: Routes = [
  { path: '', component: Home },
  // Closed: the login page explains that there are no new accounts
  REGISTRATION_OPEN ? { path: 'register', loadComponent: register } : { path: 'register', redirectTo: 'login' },
  { path: 'login', loadComponent: () => import('./auth/login/login').then((m) => m.Login) },
  { path: 'reset', loadComponent: () => import('./auth/reset/reset').then((m) => m.Reset) },
  { path: 'notice', loadComponent: () => import('./legal-notice/legal-notice').then((m) => m.LegalNotice) },
  { path: 'privacy', loadComponent: () => import('./privacy/privacy').then((m) => m.Privacy) },
  { path: 'terms', loadComponent: () => import('./terms-conditions/terms-conditions').then((m) => m.TermsConditions) },
  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [profileGuard],
    children: [
      ...(REGISTRATION_OPEN ? [{ path: 'complete-profile', data: { completing: true }, loadComponent: register }] : []),
      { path: 'shop', loadComponent: () => import('./shop/main-menu/main-menu').then((m) => m.MainMenu) },
      { path: 'flowers', loadComponent: () => import('./shop/flowers/flowers').then((m) => m.Flowers) },
      { path: 'bouquets', loadComponent: () => import('./shop/bouquets/bouquets').then((m) => m.Bouquets) },
      { path: 'orders', loadComponent: () => import('./shop/my-orders/my-orders').then((m) => m.MyOrders) },
      { path: 'profile', loadComponent: () => import('./auth/profile/profile').then((m) => m.Profile) },
      {
        path: 'control',
        canActivate: [adminGuard],
        loadComponent: () => import('./admin/control/control').then((m) => m.Control),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
