import { TestBed } from '@angular/core/testing';

import { BeforeInstallPromptEvent, InstallService } from '../services/install.service';
import { InstallHint } from './install-hint';

describe('InstallHint', () => {
  const render = async () => {
    const fixture = TestBed.createComponent(InstallHint);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  };
  const offerInstall = (outcome: 'accepted' | 'dismissed') => {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome }),
    }) as unknown as BeforeInstallPromptEvent;
    window.dispatchEvent(event);
    return event;
  };

  afterEach(() => vi.restoreAllMocks());

  it('stays away when the browser cannot install the shop', async () => {
    const { el } = await render();
    expect(el.querySelector('aside')).toBeNull();
  });

  it('installs the shop and disappears', async () => {
    const { fixture, el } = await render();
    const event = offerInstall('accepted');
    await fixture.whenStable();
    expect(event.defaultPrevented).toBe(true);

    el.querySelector('button')!.click();
    await fixture.whenStable();

    expect(event.prompt).toHaveBeenCalledOnce();
    expect(el.querySelector('aside')).toBeNull();
  });

  it('does not come back after it was hidden, but the menu still offers the installation', async () => {
    const { fixture, el } = await render();
    offerInstall('accepted');
    await fixture.whenStable();
    el.querySelectorAll('button')[1].click();
    await fixture.whenStable();
    expect(el.querySelector('aside')).toBeNull();

    TestBed.resetTestingModule();
    const next = await render();
    offerInstall('accepted');
    await next.fixture.whenStable();
    expect(next.el.querySelector('aside')).toBeNull();
    expect(TestBed.inject(InstallService).way()).toBe('prompt');
  });

  it('explains the installation on iPhones', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)');
    const { el } = await render();

    expect(el.textContent).toContain('Add to Home Screen');
    expect(el.querySelectorAll('button')).toHaveLength(1);
  });

  it('stays away inside the installed app', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)');
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    const { el } = await render();
    delete (navigator as { standalone?: boolean }).standalone;

    expect(el.querySelector('aside')).toBeNull();
  });
});
