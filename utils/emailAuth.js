import * as SecureStore from 'expo-secure-store';
import { supabase } from './supabase';

const pendingProfilePrefix = 'furever-home.pending-profile.';
const pendingProfileTtlMs = 48 * 60 * 60 * 1000;

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function pendingProfileKey(email) {
  // SecureStore keys only allow alphanumerics, periods, hyphens, and underscores.
  // Encoding each code point as hex avoids characters such as '%' from URI encoding.
  const encodedEmail = Array.from(normalizeEmail(email), (character) => character.codePointAt(0).toString(16)).join('-');
  return `${pendingProfilePrefix}${encodedEmail}`;
}

async function savePendingProfile(email, profile) {
  await SecureStore.setItemAsync(
    pendingProfileKey(email),
    JSON.stringify({ profile, expiresAt: Date.now() + pendingProfileTtlMs }),
  );
}

async function readPendingProfile(email) {
  const key = pendingProfileKey(email);
  const stored = await SecureStore.getItemAsync(key);
  if (!stored) return null;

  try {
    const parsed = JSON.parse(stored);
    if (!parsed.expiresAt || parsed.expiresAt <= Date.now() || !parsed.profile) {
      await SecureStore.deleteItemAsync(key);
      return null;
    }
    return parsed.profile;
  } catch {
    await SecureStore.deleteItemAsync(key);
    return null;
  }
}

async function deletePendingProfile(email) {
  try {
    await SecureStore.deleteItemAsync(pendingProfileKey(email));
  } catch {
    // The draft expires after 48 hours if the platform cannot remove it now.
  }
}

function profileRowForUser(user, profile) {
  const fullName = profile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0];
  if (!fullName) throw new Error('A name is required before your profile can be saved.');

  return {
    id: user.id,
    full_name: fullName,
    email: user.email || null,
    phone: profile?.phone || null,
    municipality: profile?.municipality || null,
    barangay: profile?.barangay || null,
    house: profile?.house || null,
    street: profile?.street || null,
    subdivision: profile?.subdivision || null,
    zipcode: profile?.zipcode || null,
  };
}

async function ensureProfile(user, profile) {
  const { error: insertError } = await supabase
    .from('profiles')
    .insert(profileRowForUser(user, profile));

  // Insert-only preserves existing profiles; a duplicate key means one already exists.
  if (insertError?.code === '23505') return;
  if (insertError) throw new Error(`Your account is signed in, but the profile could not be saved: ${insertError.message}`);
}

export function getEmailAuthErrorMessage(error) {
  if (error?.code === 'invalid_credentials') return 'The email or password is incorrect.';
  if (error?.code === 'email_not_confirmed') return 'Please verify your email before logging in.';
  if (error?.code === 'over_email_send_rate_limit' || /email rate limit exceeded/i.test(error?.message || '')) {
    return 'Supabase temporarily blocked the verification email because the project email quota was reached. Your account may already exist. Check your inbox, then sign in after verifying; otherwise wait for the quota to reset or contact support.';
  }
  if (error?.code === 'weak_password') return error.message || 'Choose a stronger password.';
  if (error?.code === 'user_already_exists' || error?.code === 'email_exists') {
    return 'An account already exists for this email. Try logging in instead.';
  }
  return error?.message || 'Please try again.';
}

export async function signUpWithEmail({ email, password, profile }) {
  const normalizedEmail = normalizeEmail(email);
  await savePendingProfile(normalizedEmail, profile);

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      emailRedirectTo: 'furever-home://verify-email',
    },
  });

  if (error) throw error;
  if (!data.user) throw new Error('Supabase did not return a new account. Please try again.');
  if (data.user.identities?.length === 0) {
    await deletePendingProfile(normalizedEmail);
    throw new Error('An account already exists for this email. Try logging in instead.');
  }

  if (data.session) {
    await ensureProfile(data.user, profile);
    await deletePendingProfile(normalizedEmail);
  }

  return { user: data.user, needsEmailConfirmation: !data.session };
}

export async function signInWithEmail({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) throw error;
  if (!data.user) throw new Error('Supabase did not return a signed-in user. Please try again.');

  let pendingProfile = null;
  try {
    pendingProfile = await readPendingProfile(normalizedEmail);
  } catch {
    // Authentication can continue even if the optional local draft is unavailable.
  }
  await ensureProfile(data.user, pendingProfile);
  if (pendingProfile) await deletePendingProfile(normalizedEmail);

  return data;
}
