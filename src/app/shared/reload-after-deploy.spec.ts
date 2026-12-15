import { NavigationError } from '@angular/router';

import { reloadAfterDeploy } from './reload-after-deploy';

describe('reloadAfterDeploy', () => {
  const chunkError = new TypeError('Failed to fetch dynamically imported module: https://example.test/chunk-ABC.js');

  beforeEach(() => sessionStorage.clear());

  it('opens the target page fresh when a page file is missing', () => {
    const open = vi.fn();
    reloadAfterDeploy(new NavigationError(1, '/login', chunkError), open);

    expect(open).toHaveBeenCalledExactlyOnceWith('/login');
  });

  it('does not reload in a loop', () => {
    const open = vi.fn();
    reloadAfterDeploy(new NavigationError(1, '/login', chunkError), open);
    reloadAfterDeploy(new NavigationError(2, '/login', chunkError), open);

    expect(open).toHaveBeenCalledOnce();
  });

  it('ignores other navigation errors', () => {
    const open = vi.fn();
    reloadAfterDeploy(new NavigationError(1, '/login', new Error('boom')), open);

    expect(open).not.toHaveBeenCalled();
  });
});
