# FlowerShop

Angular 22 flower shop with Firebase (Auth, Firestore, Storage) and Angular Material 3.

## Setup

1. `pnpm install` (pnpm 12, Node 26: `npm install -g pnpm` once)
2. Copy `src/environments/environment.example.ts` to `src/environments/environment.ts` and fill in the
   Firebase web config (Firebase console → Project settings → General → Your apps). This file is git-ignored.
3. `pnpm start` and open http://localhost:4200/

## Tests

Unit tests run with [Vitest](https://vitest.dev) via the Angular `unit-test` builder (jsdom, no browser needed):

```bash
pnpm test                # watch mode
pnpm ng test --watch=false
```

Firebase is never called in tests: `src/testing/firebase-mock.ts` provides a test double of
`FirebaseService` (same signals, all methods are `vi.fn()`). Tests still need `src/environments/environment.ts`
to exist (copy the example file).

`pnpm test:rules` checks `firestore.rules` and `storage.rules` in the Firebase emulators with the queries of the app.
It needs Java 21 or newer; the CI runs it for every pull request.

## Build & deploy

```bash
pnpm build             # output: dist/flower-shop/browser
firebase deploy --only hosting            # website: dist/flower-shop/browser
firebase deploy --only firestore,storage  # security rules: firestore.rules, storage.rules
```

## Registration

New accounts are switched off, existing users can still log in. `src/app/shared/registration.ts` explains how to open
registration again.

## Access rights

The rules in `firestore.rules` and `storage.rules` protect the data; the `adminGuard` only decides what the app shows.

- Customers read and edit their own profile (not role or email) and read and create their own orders.
- Signed-in users read bouquets, flowers and pictures. Only admins change them.
- Admins (`role: 'admin'` in `user/{uid}`) see and manage everything. The document id must be the Firebase Auth uid.
- Admins cannot change their own role or delete themselves.
- Deleting a user in the app removes the profile and creates `blocked/{uid}`, so the account cannot order again.
  The login itself can only be deleted in the Firebase console.
- After the first login with Google or Facebook, users complete their profile at `/complete-profile`.
- The price of an order must match the bouquet plus extras. Change the prices in `bouquets.ts` and `firestore.rules` together.
- `employee` currently has the same rights as a normal customer.

## Languages (German / English)

The flag in the header switches the language at runtime; the choice is saved in the browser, otherwise the
browser language is used. Texts live in `src/app/i18n/translations/en.ts` and `de.ts`:

- `en.ts` defines all keys; `de.ts` must have the same structure (compile error otherwise)
- in templates: `{{ t('login.title') }}`, with placeholders `t('profile.updated', { name })`
- wrong keys are compile errors (`TranslationKey` type), a test checks both languages for missing or empty texts
- dates, prices and numbers use the locale of the current language (`i18n.locale()`)
- the terms and conditions text itself is only available in English

## Legal texts

The shop is a demo: `DemoNotice` says so on the home page, at registration and when ordering, and search engines are
kept out (`index.html`, `firebase.json`, AI services in `public/robots.txt`). The contact details for the legal notice and the privacy policy are in `src/app/shared/operator.ts`. Update
`src/app/privacy/privacy.html` (both languages) whenever the shop stores new data or uses another service.

## Structure

- `src/app/shared/services/firebase.service.ts`: all Firebase access (modular JS SDK), auth state as signals
- `src/app/auth`: login, register, password reset, profile, `authGuard`, `adminGuard`
- `src/app/shop`: menu, bouquets (search, details, order, extras), custom flowers, my orders
- `src/app/admin`: control page with tabs for bouquets, orders and users
- `src/styles.scss`: Material 3 theme and small layout helpers (replace the old `@angular/flex-layout`)

Components are standalone, use signals and the built-in control flow (`@if`, `@for`, `@switch`),
routes are lazy loaded and the app runs zoneless.
