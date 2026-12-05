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
  const [seconds, setSeconds] = useState(30);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const resendInProgress = useRef(false);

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
    <Heading title="Check your inbox" subtitle={`We sent a verification link to ${emailParam || 'your email address'}.`} />
    <Card>
      <Text style={styles.bodyText}>Open the link in the email to verify your account, then return here and log in.</Text>
      {notice ? <Text style={{ color: colors.success, fontFamily: fontFamilies.regular, fontSize: 12 }}>{notice}</Text> : null}
      {error ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontFamily: fontFamilies.regular, fontSize: 12 }}>{error}</Text> : null}
      <Button label="I have verified my email" onPress={continueToLogin} />
      <Button label={resending ? 'Sending…' : seconds > 0 ? `Resend link in ${seconds}s` : 'Resend verification link'} variant="outline" disabled={seconds > 0 || resending} onPress={resendEmail} />
      <Button label="Change email" variant="text" onPress={() => router.replace('/signup')} />
    </Card>
  </Page>;
}
