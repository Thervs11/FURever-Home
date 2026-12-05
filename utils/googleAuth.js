import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabase';

const redirectUri = 'furever-home://auth/callback';
let activeAttempt = null;
const pendingCodeExchanges = new Map();
const processedCodes = new Set();

function getStringParam(params, key) {
  const value = params?.[key];
  return Array.isArray(value) ? value[0] : value;
}

function getAuthorizationCode(callbackUrl) {
  const parsed = Linking.parse(callbackUrl);
  if (
    parsed.scheme !== 'furever-home' ||
    parsed.hostname !== 'auth' ||
    parsed.path !== 'callback'
  ) {
    throw new Error('Google returned an unexpected authentication callback.');
  }

  const errorDescription = getStringParam(parsed.queryParams, 'error_description');
  const oauthError = getStringParam(parsed.queryParams, 'error');
  if (errorDescription || oauthError) {
    throw new Error(errorDescription || `Google sign-in was denied (${oauthError}).`);
  }

  const code = getStringParam(parsed.queryParams, 'code');
  if (!code) {
    throw new Error('Google did not return an authorization code. Please try again.');
  }

  return code;
}

function exchangeCodeOnce(code) {
  const existingExchange = pendingCodeExchanges.get(code);
  if (existingExchange) return existingExchange;
  if (processedCodes.has(code)) {
    throw new Error('This Google sign-in callback has already been processed.');
  }

  const exchange = (async () => {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    if (!data.session) {
      throw new Error('Google sign-in completed without creating a Supabase session.');
    }
    return { type: 'success', session: data.session, user: data.user };
  })();

  pendingCodeExchanges.set(code, exchange);
  exchange.then(
    () => rememberProcessedCode(code),
    () => rememberProcessedCode(code),
  ).finally(() => pendingCodeExchanges.delete(code));
  return exchange;
}

function rememberProcessedCode(code) {
  processedCodes.add(code);
  if (processedCodes.size > 20) {
    processedCodes.delete(processedCodes.values().next().value);
  }
}

async function runGoogleSignIn() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: redirectUri,
      skipBrowserRedirect: true,
      queryParams: { prompt: 'select_account' },
    },
  });

  if (error) throw error;
  if (!data.url) throw new Error('Supabase did not return a Google sign-in URL.');

  const browserResult = await WebBrowser.openAuthSessionAsync(data.url, redirectUri);
  if (browserResult.type === 'cancel' || browserResult.type === 'dismiss') {
    return { type: 'cancelled' };
  }
  if (browserResult.type !== 'success' || !browserResult.url) {
    throw new Error('Google sign-in did not return a valid callback. Please try again.');
  }

  const code = getAuthorizationCode(browserResult.url);
  return exchangeCodeOnce(code);
}

export function signInWithGoogle() {
  if (!activeAttempt) {
    activeAttempt = runGoogleSignIn().finally(() => {
      activeAttempt = null;
    });
  }
  return activeAttempt;
}
