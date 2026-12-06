export function createAuthController({ supabase, onStateChange, loadDashboard }) {
  let requestVersion = 0;
  let activeUserId = null;
  let signedOutMessage = '';
  let subscription = null;
  let dashboardLoaded = false;
  let startPromise = null;
  let initialized = false;
  let startupAuthEvent = null;
  const pendingChecks = new Map();

  function showLogin(message = '', kind = 'info') {
    onStateChange({ view: 'login', message, kind });
  }

  function signInErrorMessage(error) {
    if (error?.code === 'invalid_credentials') {
      return 'Supabase rejected the email and password for this project. Verify the password and confirm this project contains the Admin account.';
    }
    if (error?.code === 'email_not_confirmed') {
      return 'This account email is not confirmed in the configured Supabase project.';
    }
    if (error?.code === 'invalid_api_key' || /invalid api key/i.test(error?.message || '')) {
      return 'Supabase rejected the publishable key for this project URL. Check that both values belong to the same project.';
    }
    if (error?.status === 404) {
      return 'The Supabase Auth endpoint was not found at this project URL. Check VITE_SUPABASE_URL.';
    }
    if (error?.name === 'AuthRetryableFetchError' || error?.status === 0 || (error?.status >= 500)) {
      return 'Could not reach Supabase Auth. Check the project URL and network connection, then try again.';
    }
    return 'Supabase sign-in failed. Check the configured project and try again.';
  }

  async function clearSessionWithMessage(message) {
    signedOutMessage = message;
    activeUserId = null;
    requestVersion += 1;
    showLogin(message, 'error');
    const { error } = await supabase.auth.signOut();
    if (error) {
      showLogin(`${message} The session could not be cleared. Please close this page and contact the project administrator.`, 'error');
    }
  }

  async function verifySession(session, { initializing = false } = {}) {
    const userId = session?.user?.id;
    if (!userId) {
      requestVersion += 1;
      activeUserId = null;
      const message = signedOutMessage;
      signedOutMessage = '';
      showLogin(message);
      return false;
    }

    const existingCheck = pendingChecks.get(userId);
    if (existingCheck) return existingCheck;

    const version = ++requestVersion;
    const check = (async () => {
      const keepDashboardVisible = activeUserId === userId;
      activeUserId = null;
      if (initializing) onStateChange({ view: 'initializing', message: 'Verifying Admin access…' });
      else if (!keepDashboardVisible) onStateChange({ view: 'checking' });

      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (version !== requestVersion) return false;
      const user = userData?.user;
      if (userError || !user || user.id !== userId) {
        await clearSessionWithMessage('Your session could not be verified. Please sign in again.');
        return false;
      }

      const { data: hasAdminRole, error: roleError } = await supabase.rpc('has_role', { _role: 'admin' });
      if (version !== requestVersion) return false;
      if (roleError) {
        await clearSessionWithMessage('Admin access could not be verified. The dashboard is locked. Please try again later.');
        return false;
      }
      if (hasAdminRole !== true) {
        await clearSessionWithMessage('Access denied. This account does not have the Admin role.');
        return false;
      }

      try {
        if (!dashboardLoaded) {
          await loadDashboard();
          dashboardLoaded = true;
        }
      } catch {
        if (version === requestVersion) showLogin('The Admin workspace could not be loaded. Please refresh and try again.', 'error');
        return false;
      }

      if (version !== requestVersion) return false;
      activeUserId = user.id;
      onStateChange({ view: 'dashboard', email: user.email || '' });
      return true;
    })();

    pendingChecks.set(userId, check);
    try {
      return await check;
    } finally {
      if (pendingChecks.get(userId) === check) pendingChecks.delete(userId);
    }
  }

  function handleSignedOut() {
    requestVersion += 1;
    activeUserId = null;
    const message = signedOutMessage;
    signedOutMessage = '';
    showLogin(message);
  }

  function start() {
    if (startPromise) return startPromise;

    onStateChange({ view: 'initializing', message: 'Restoring saved session…' });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return;
      if (!initialized) {
        startupAuthEvent = { event, session };
        return;
      }

      queueMicrotask(() => {
        if (event === 'SIGNED_OUT') handleSignedOut();
        else if (session) void verifySession(session);
      });
    });
    subscription = data?.subscription || null;

    startPromise = (async () => {
      let sessionData;
      let error;
      try {
        ({ data: sessionData, error } = await supabase.auth.getSession());
      } catch {
        error = true;
      }

      initialized = true;
      if (error) {
        startupAuthEvent = null;
        showLogin('The saved session could not be read. Please refresh and try again.', 'error');
        return false;
      }

      const initialSession = startupAuthEvent
        ? (startupAuthEvent.event === 'SIGNED_OUT' ? null : startupAuthEvent.session)
        : sessionData?.session || null;
      startupAuthEvent = null;
      return verifySession(initialSession, { initializing: true });
    })();

    return startPromise;
  }

  async function signIn(email, password) {
    onStateChange({ view: 'checking' });
    let data;
    let error;
    try {
      ({ data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password }));
    } catch (requestError) {
      showLogin(signInErrorMessage(requestError), 'error');
      return false;
    }
    if (error) {
      showLogin(signInErrorMessage(error), 'error');
      return false;
    }
    return verifySession(data?.session || null);
  }

  async function signOut() {
    signedOutMessage = 'You have been signed out.';
    requestVersion += 1;
    activeUserId = null;
    onStateChange({ view: 'checking', message: 'Signing out…' });
    const { error } = await supabase.auth.signOut();
    if (error) {
      signedOutMessage = '';
      const { data } = await supabase.auth.getSession();
      if (data?.session) await verifySession(data.session);
      if (activeUserId) onStateChange({ view: 'dashboard', message: 'Could not sign out. Please try again.', kind: 'error' });
      else showLogin('Could not sign out. Please try again.', 'error');
      return false;
    }
    requestVersion += 1;
    activeUserId = null;
    const message = signedOutMessage;
    signedOutMessage = '';
    showLogin(message);
    return true;
  }

  function stop() {
    subscription?.unsubscribe();
  }

  return { start, signIn, signOut, stop };
}
