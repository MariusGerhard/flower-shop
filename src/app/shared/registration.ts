/**
 * New accounts are switched off, because the shop is only a demo. Existing users can still log in.
 * To open registration again: set this to true, let `registrationOpen()` in firestore.rules return true
 * and allow sign-up in the Firebase console (Authentication > Settings > User actions).
 */
export const REGISTRATION_OPEN: boolean = false;
