import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthController } from '../src/auth-controller.js';

function makeHarness({ session = null, admin = false, signInError = null, roleError = null, getUserError = null, deferSession = false } = {}) {
  const states = [];
  const calls = [];
  let callback;
  let currentSession = session;
  let resolveSession;
  let authSubscriptions = 0;
  let sessionReads = 0;
  const user = currentSession?.user || { id: 'user-1', email: 'admin@example.test' };
  const supabase = {
    auth: {
      onAuthStateChange(handler) {
        authSubscriptions += 1;
        callback = handler;
        return { data: { subscription: { unsubscribe() {} } } };
      },
      async getSession() {
        sessionReads += 1;
        if (deferSession) return new Promise((resolve) => { resolveSession = () => resolve({ data: { session: currentSession }, error: null }); });
        return { data: { session: currentSession }, error: null };
      },
      async getUser() {
        calls.push('getUser');
        return { data: { user }, error: getUserError };
      },
      async signInWithPassword(credentials) {
        calls.push(['signInWithPassword', credentials.email, credentials.password]);
        if (signInError) return { data: { session: null }, error: signInError };
        currentSession = { user };
        return { data: { session: currentSession }, error: null };
      },
      async signOut() {
        calls.push('signOut');
        currentSession = null;
        callback?.('SIGNED_OUT', null);
        return { error: null };
      },
    },
    async rpc(name, params) {
      calls.push(['rpc', name, params]);
      return { data: admin, error: roleError };
    },
  };
  let dashboardLoads = 0;
  const controller = createAuthController({
    supabase,
    onStateChange: (state) => states.push(state),
    loadDashboard: async () => { dashboardLoads += 1; },
  });
  return {
    controller,
    supabase,
    calls,
    states,
    emitAuthEvent: (event, nextSession) => callback?.(event, nextSession),
    completeSessionRead: () => resolveSession?.(),
    get authSubscriptions() { return authSubscriptions; },
    get sessionReads() { return sessionReads; },
    get dashboardLoads() { return dashboardLoads; },
  };
}

test('valid Admin login verifies the signed-in user and Admin role before opening the dashboard', async () => {
  const harness = makeHarness({ admin: true });
  assert.equal(await harness.controller.signIn('admin@example.test', 'correct-password'), true);
  assert.deepEqual(harness.calls[0], ['signInWithPassword', 'admin@example.test', 'correct-password']);
  assert.ok(harness.calls.includes('getUser'));
  assert.ok(harness.calls.some((call) => Array.isArray(call) && call[0] === 'rpc' && call[1] === 'has_role' && call[2]._role === 'admin'));
  assert.equal(harness.states.at(-1).view, 'dashboard');
  assert.equal(harness.dashboardLoads, 1);
});

test('incorrect password does not call role verification or open the dashboard', async () => {
  const authError = Object.assign(new Error('bad credentials'), { code: 'invalid_credentials', status: 400 });
  const harness = makeHarness({ signInError: authError });
  assert.equal(await harness.controller.signIn('admin@example.test', 'wrong-password'), false);
  assert.equal(harness.calls.some((call) => Array.isArray(call) && call[0] === 'rpc'), false);
  assert.equal(harness.states.at(-1).view, 'login');
  assert.match(harness.states.at(-1).message, /Supabase rejected the email and password/i);
  assert.equal(harness.dashboardLoads, 0);
});

test('Auth endpoint errors identify a project URL problem instead of blaming credentials', async () => {
  const authError = Object.assign(new Error('Not found'), { status: 404 });
  const harness = makeHarness({ signInError: authError });
  assert.equal(await harness.controller.signIn('admin@example.test', 'password'), false);
  assert.match(harness.states.at(-1).message, /Auth endpoint was not found.*VITE_SUPABASE_URL/i);
  assert.equal(harness.dashboardLoads, 0);
});

test('authenticated non-Admin is signed out and denied dashboard access', async () => {
  const harness = makeHarness({ admin: false });
  assert.equal(await harness.controller.signIn('person@example.test', 'valid-password'), false);
  assert.ok(harness.calls.includes('signOut'));
  assert.notEqual(harness.states.some((state) => state.view === 'dashboard'), true);
  assert.match(harness.states.at(-1).message, /does not have the Admin role/i);
  assert.equal(harness.dashboardLoads, 0);
});

test('refresh restores a persisted session only after user and role checks pass', async () => {
  const harness = makeHarness({ session: { user: { id: 'admin-1', email: 'admin@example.test' } }, admin: true });
  await harness.controller.start();
  assert.equal(harness.states.at(-1).view, 'dashboard');
  assert.equal(harness.dashboardLoads, 1);
});

test('refresh keeps the initialization screen until the saved session and role are checked', async () => {
  const harness = makeHarness({ session: { user: { id: 'admin-1', email: 'admin@example.test' } }, admin: true, deferSession: true });
  const firstStart = harness.controller.start();
  const secondStart = harness.controller.start();
  assert.equal(firstStart, secondStart);
  assert.equal(harness.authSubscriptions, 1);
  assert.equal(harness.sessionReads, 1);
  assert.equal(harness.states.at(-1).view, 'initializing');
  assert.equal(harness.states.some((state) => state.view === 'login'), false);
  harness.completeSessionRead();
  await firstStart;
  assert.equal(harness.states.at(-1).view, 'dashboard');
});

test('auth-state sign-in event checks the role before showing the dashboard', async () => {
  const harness = makeHarness({ admin: true });
  await harness.controller.start();
  harness.emitAuthEvent('SIGNED_IN', { user: { id: 'user-1', email: 'admin@example.test' } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(harness.calls.some((call) => Array.isArray(call) && call[0] === 'rpc' && call[1] === 'has_role'));
  assert.equal(harness.states.at(-1).view, 'dashboard');
});

test('direct protected-screen load without a session remains on login', async () => {
  const harness = makeHarness({ session: null, admin: true });
  await harness.controller.start();
  assert.equal(harness.states.at(-1).view, 'login');
  assert.equal(harness.dashboardLoads, 0);
});

test('logout calls Supabase signOut and returns to login', async () => {
  const harness = makeHarness({ session: { user: { id: 'admin-1', email: 'admin@example.test' } }, admin: true });
  await harness.controller.start();
  assert.equal(await harness.controller.signOut(), true);
  assert.ok(harness.calls.includes('signOut'));
  assert.equal(harness.states.at(-1).view, 'login');
});

test('refresh after logout does not restore the signed-out session', async () => {
  const harness = makeHarness({ session: { user: { id: 'admin-1', email: 'admin@example.test' } }, admin: true });
  await harness.controller.start();
  await harness.controller.signOut();
  const states = [];
  const refreshed = createAuthController({
    supabase: harness.supabase,
    onStateChange: (state) => states.push(state),
    loadDashboard: async () => assert.fail('signed-out refresh must not load the dashboard'),
  });
  await refreshed.start();
  assert.equal(states.at(-1).view, 'login');
});

test('expired or invalid saved user session is cleared and returns to login', async () => {
  const harness = makeHarness({
    session: { user: { id: 'admin-1', email: 'admin@example.test' } },
    admin: true,
    getUserError: new Error('session expired'),
  });
  await harness.controller.start();
  assert.ok(harness.calls.includes('signOut'));
  assert.equal(harness.states.at(-1).view, 'login');
  assert.notEqual(harness.states.some((state) => state.view === 'dashboard'), true);
});

test('role lookup failure fails closed and signs out', async () => {
  const harness = makeHarness({ session: { user: { id: 'user-1', email: 'person@example.test' } }, roleError: new Error('permission denied') });
  await harness.controller.start();
  assert.ok(harness.calls.includes('signOut'));
  assert.notEqual(harness.states.some((state) => state.view === 'dashboard'), true);
  assert.match(harness.states.at(-1).message, /Admin access could not be verified/i);
  assert.doesNotMatch(harness.states.at(-1).message, /email and password/i);
  assert.equal(harness.dashboardLoads, 0);
});
