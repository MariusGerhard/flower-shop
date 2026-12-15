import { adminGuard, authGuard } from './auth/auth.guard';
import { routes } from './app.routes';
import { REGISTRATION_OPEN } from './shared/registration';

describe('routes', () => {
  const protectedGroup = routes.find((r) => r.canActivate?.includes(authGuard));
  const publicPaths = routes.filter((r) => r !== protectedGroup).map((r) => r.path);

  it('protects all shop, profile and admin pages with the auth guard', () => {
    const paths = protectedGroup?.children?.map((r) => r.path);
    expect(paths?.filter((p) => p !== 'complete-profile')).toEqual(['shop', 'flowers', 'bouquets', 'orders', 'profile', 'control']);
  });

  it('lets only admins open the control page', () => {
    const guarded = protectedGroup?.children?.filter((r) => r.canActivate?.includes(adminGuard));
    expect(guarded?.map((r) => r.path)).toEqual(['control']);
  });

  it('keeps login, registration and legal pages public', () => {
    expect(publicPaths).toEqual(expect.arrayContaining(['', 'register', 'login', 'reset', 'notice', 'privacy', 'terms']));
  });

  it('offers registration only while it is open', () => {
    const register = routes.find((r) => r.path === 'register');
    expect(register?.redirectTo).toBe(REGISTRATION_OPEN ? undefined : 'login');
    expect(protectedGroup?.children?.some((r) => r.path === 'complete-profile')).toBe(REGISTRATION_OPEN);
  });

  it('redirects unknown paths to the home page', () => {
    expect(routes.at(-1)).toEqual({ path: '**', redirectTo: '' });
  });

  it('lazy loads every page except home', async () => {
    const lazy = [...routes, ...(protectedGroup?.children ?? [])].filter((r) => r.loadComponent);
    expect(lazy).toHaveLength(REGISTRATION_OPEN ? 13 : 11);

    const components = await Promise.all(lazy.map((r) => r.loadComponent!()));
    components.forEach((c) => expect(c).toBeTypeOf('function'));
  });
});
