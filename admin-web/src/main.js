import { createAuthController } from './auth-controller.js';

const authScreen = document.getElementById('auth-screen');
const initializingScreen = document.getElementById('auth-initializing');
const adminShell = document.getElementById('admin-shell');
const loginForm = document.getElementById('login-form');
const emailInput = document.getElementById('auth-email');
const passwordInput = document.getElementById('auth-password');
const loginButton = document.getElementById('login-submit');
const authMessage = document.getElementById('auth-message');
const signedInEmail = document.getElementById('signed-in-email');
const logoutButton = document.getElementById('logout-button');
let authController;
let dashboardImport;

function showConfigurationError(message) {
  initializingScreen.hidden = true;
  authScreen.hidden = false;
  adminShell.hidden = true;
  authMessage.textContent = message;
  authMessage.dataset.kind = 'error';
  authMessage.hidden = false;
  loginForm.hidden = true;
}

function renderAuthState(state) {
  const isDashboard = state.view === 'dashboard';
  const isInitializing = state.view === 'initializing';
  const wasDashboard = !adminShell.hidden;
  adminShell.hidden = !isDashboard;
  initializingScreen.hidden = !isInitializing;
  authScreen.hidden = isDashboard || isInitializing;
  loginForm.hidden = false;
  loginButton.disabled = state.view === 'checking' || isInitializing;
  loginButton.textContent = state.view === 'checking'
    ? (state.message || 'Checking access…')
    : 'Log in';
  authMessage.textContent = state.message || '';
  authMessage.dataset.kind = state.kind || 'info';
  authMessage.hidden = !state.message;
  if (isDashboard) signedInEmail.textContent = state.email || '';
  if (state.view === 'login') passwordInput.value = '';
  if (isDashboard && !wasDashboard) window.dispatchEvent(new Event('admin-session-ready'));
  if (!isDashboard && wasDashboard) window.dispatchEvent(new Event('admin-session-ended'));
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  showConfigurationError('Admin web configuration is missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in admin-web/.env.local, then restart the dev server.');
} else if (!supabaseAnonKey.startsWith('sb_publishable_')) {
  showConfigurationError('The browser key is not a Supabase publishable key. The Admin workspace is locked.');
} else {
  const { supabase } = await import('./lib/supabase.js');
  authController = createAuthController({
    supabase,
    onStateChange: renderAuthState,
    loadDashboard: () => {
      if (!dashboardImport) dashboardImport = import('../app.js');
      return dashboardImport;
    },
  });
  renderAuthState({ view: 'initializing', message: 'Restoring saved session…' });
  void authController.start();
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!authController) return;
  await authController.signIn(emailInput.value, passwordInput.value);
});

logoutButton.addEventListener('click', () => {
  void authController?.signOut();
});

window.addEventListener('admin-logout', () => {
  void authController?.signOut();
});
