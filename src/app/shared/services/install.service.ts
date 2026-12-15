import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

const HIDDEN_KEY = 'flower-shop.install-hint-hidden';

/** Not part of the TypeScript DOM types, only Chromium browsers have it. */
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Knows whether and how the shop can be installed as an app. */
@Injectable({ providedIn: 'root' })
export class InstallService {
  private readonly window = inject(DOCUMENT).defaultView!;

  private readonly installEvent = signal<BeforeInstallPromptEvent | null>(null);
  private readonly isHidden = signal(this.readHidden());
  private readonly isInstalled = signal(this.runsAsApp());
  private readonly isIos = this.detectIos();

  /**
   * 'prompt': the browser can install the shop with one click (it only says so when it is not installed yet).
   * 'ios': Safari cannot, so the user needs instructions. null: installed or not possible.
   */
  readonly way = computed<'prompt' | 'ios' | null>(() => {
    if (this.isInstalled()) {
      return null;
    }
    return this.installEvent() ? 'prompt' : this.isIos ? 'ios' : null;
  });
  readonly isHintVisible = computed(() => this.way() !== null && !this.isHidden());

  constructor() {
    this.window.addEventListener('beforeinstallprompt', (event) => {
      // Our own hint instead of the one of the browser
      event.preventDefault();
      this.installEvent.set(event as BeforeInstallPromptEvent);
    });
    this.window.addEventListener('appinstalled', () => this.isInstalled.set(true));
  }

  async install(): Promise<void> {
    const event = this.installEvent();
    if (!event) {
      return;
    }
    // An event can only be used once. The browser sends a new one if the user changes their mind.
    this.installEvent.set(null);
    await event.prompt();
    if ((await event.userChoice).outcome === 'dismissed') {
      this.hideHint();
    }
  }

  /** For good: the side menu still offers the installation. */
  hideHint(): void {
    this.isHidden.set(true);
    try {
      this.window.localStorage.setItem(HIDDEN_KEY, 'true');
    } catch {
      // Storage can be blocked (private mode); the hint then comes back on the next visit.
    }
  }

  showHint(): void {
    this.isHidden.set(false);
  }

  private readHidden(): boolean {
    try {
      return this.window.localStorage.getItem(HIDDEN_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private runsAsApp(): boolean {
    const { navigator } = this.window;
    return (
      (navigator as Navigator & { standalone?: boolean }).standalone === true ||
      this.window.matchMedia?.('(display-mode: standalone)').matches === true
    );
  }

  private detectIos(): boolean {
    const { userAgent, maxTouchPoints } = this.window.navigator;
    // iPads pretend to be a Mac, but Macs have no touch screen
    return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  }
}
