import { NavigationError } from '@angular/router';

const KEY = 'flower-shop.reloaded-at';
const RETRY_AFTER_MS = 60_000;

/** True if a lazy loaded page could not be fetched (message differs per browser). */
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|importing a module script failed|valid javascript mime type/i.test(message);
}

/**
 * A new deploy removes the old page files. A tab that is still open then cannot load further pages,
 * so the target page is loaded fresh from the server (at most once a minute, to avoid a reload loop).
 */
export function reloadAfterDeploy(
  event: NavigationError,
  open: (url: string) => void = (url) => window.location.assign(url),
): void {
  if (!isChunkLoadError(event.error)) {
    return;
  }
  const last = Number(sessionStorage.getItem(KEY) ?? 0);
  if (Date.now() - last < RETRY_AFTER_MS) {
    return;
  }
  sessionStorage.setItem(KEY, String(Date.now()));
  open(event.url);
}
