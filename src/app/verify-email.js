import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Heading, Page, TopBar, colors, fontFamilies, styles } from '../components/ui';
import { getEmailAuthErrorMessage } from '../../utils/emailAuth';
import { supabase } from '../../utils/supabase';

export default function VerifyEmailScreen() {
  const params = useLocalSearchParams();
  const emailParam = Array.isArray(params.email) ? params.email[0] : params.email;
  const roleParam = Array.isArray(params.role) ? params.role[0] : params.role;
  const codeParam = Array.isArray(params.code) ? params.code[0] : params.code;
  const callbackError = Array.isArray(params.error_description) ? params.error_description[0] : params.error_description;
  const [seconds, setSeconds] = useState(30);
  const [resending, setResending] = useState(false);
  const [verifying, setVerifying] = useState(Boolean(codeParam));
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const displayError = error || (callbackError ? callbackError.replace(/\+/g, ' ') : '');
  const resendInProgress = useRef(false);
  const exchangedCode = useRef('');

  useEffect(() => {
    if (!codeParam || exchangedCode.current === codeParam) return undefined;
    exchangedCode.current = codeParam;
    let isActive = true;
    setVerifying(true);
    setError('');

    supabase.auth.exchangeCodeForSession(codeParam).then(({ error: exchangeError }) => {
      if (!isActive) return;
      if (exchangeError) {
        setError(getEmailAuthErrorMessage(exchangeError));
      } else {
        setNotice('Your email is verified. You can continue to sign in.');
      }
    }).catch((exchangeError) => {
      if (isActive) setError(getEmailAuthErrorMessage(exchangeError));
    }).finally(() => {
      if (isActive) setVerifying(false);
    });

    return () => { isActive = false; };
  }, [codeParam]);

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function resendEmail() {
    if (resendInProgress.current || !emailParam) return;
    resendInProgress.current = true;
    setResending(true);
    setNotice('');
    setError('');
    try {
      const { error: resendError } = await supabase.auth.resend({ type: 'signup', email: emailParam });
      if (resendError) throw resendError;
      setNotice('A new verification email has been sent.');
      setSeconds(30);
    } catch (resendError) {
      setError(getEmailAuthErrorMessage(resendError));
    } finally {
      resendInProgress.current = false;
      setResending(false);
    }
  }

  function continueToLogin() {
    router.replace({
      pathname: '/login',
      params: { email: emailParam || '', requestedRole: roleParam || 'adopter' },
    });
  }

  return <Page>
    <TopBar title="Email verification" back />
    <Heading title={codeParam ? 'Confirming your email' : 'Check your inbox'} subtitle={codeParam ? 'Complete verification to continue to your account.' : `We sent a verification link to ${emailParam || 'your email address'}.`} />
    <Card>
      <Text style={styles.bodyText}>{codeParam ? (verifying ? 'Please wait while we verify your email…' : 'Email verification is complete. Return to sign in to continue.') : 'Open the link in the email to verify your account, then return here and log in.'}</Text>
      {notice ? <Text style={{ color: colors.success, fontFamily: fontFamilies.regular, fontSize: 12 }}>{notice}</Text> : null}
      {displayError ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontFamily: fontFamilies.regular, fontSize: 12 }}>{displayError}</Text> : null}
      {codeParam ? <Button label="Continue to sign in" disabled={verifying} onPress={continueToLogin} /> : <>
        <Button label="I have verified my email" onPress={continueToLogin} />
        <Button label={resending ? 'Sending…' : seconds > 0 ? `Resend link in ${seconds}s` : 'Resend verification link'} variant="outline" disabled={seconds > 0 || resending} onPress={resendEmail} />
        <Button label="Change email" variant="text" onPress={() => router.replace('/signup')} />
      </>}
    </Card>
  </Page>;
}
