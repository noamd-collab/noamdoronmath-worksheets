// A local OAuth provider for the browser fixture. No provider SDK or network service is used.
(() => {
  const key = 'noam-learning-auth-v1';
  const accounts = {
    paid: { id: 'fixture-paid', email: 'paid@example.test' },
    free: { id: 'fixture-free', email: 'free@example.test' },
  };
  const listeners = new Set();
  const current = () => JSON.parse(localStorage.getItem(key) || 'null');
  const notify = (event, session) => listeners.forEach(fn => fn(event, session));

  async function initialize() {
    const choice = new URL(location.href).searchParams.get('code');
    if (location.pathname === '/teachers/login' && Object.hasOwn(accounts, choice)) {
      const user = accounts[choice];
      const session = { user, access_token: user.id, expires_at: Math.floor(Date.now() / 1000) + 3600 };
      localStorage.setItem(key, JSON.stringify(session));
      // The real PKCE client consumes the one-time code during initialize().
      history.replaceState(null, '', '/teachers/login');
      notify('SIGNED_IN', session);
    }
    return { error: null };
  }

  const auth = {
    initialize,
    async getSession() { return { data: { session: current() }, error: null }; },
    async getUser() { return { data: { user: current()?.user || null }, error: null }; },
    onAuthStateChange(fn) {
      listeners.add(fn);
      return { data: { subscription: { unsubscribe: () => listeners.delete(fn) } } };
    },
    async signOut({ scope }) {
      if (scope !== 'local') throw Error('Fixture expects a browser-local sign-out');
      localStorage.removeItem(key);
      notify('SIGNED_OUT', null);
      return { error: null };
    },
    async signInWithOAuth({ provider, options }) {
      const callback = new URL(options.redirectTo);
      if (provider !== 'google' || callback.origin !== location.origin || callback.pathname !== '/teachers/login') {
        throw Error('Invalid fixture provider or callback');
      }
      const chooser = new URL('/fixture/choose', location.origin);
      chooser.searchParams.set('prompt', options.queryParams?.prompt || '');
      chooser.searchParams.set('callback', callback.pathname);
      location.assign(chooser);
      return { error: null };
    },
  };
  window.supabase = { createClient: () => ({ auth }) };
  window.NOAM_LEARNING_CONFIG = { googleEnabled: true, url: location.origin, key: 'fixture' };
})();
