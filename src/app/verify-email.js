import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Heading, Page, TopBar, styles } from '../components/ui';

export default function VerifyEmailScreen() {
  const params = useLocalSearchParams();
  const emailParam = Array.isArray(params.email) ? params.email[0] : params.email;
  const roleParam = Array.isArray(params.role) ? params.role[0] : params.role;
  const [seconds, setSeconds] = useState(30);

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  return <Page>
    <TopBar title="Email verification" back />
    <Heading title="Check your inbox" subtitle={`We sent a verification link to ${emailParam || 'your email address'}.`} />
    <Card>
      <Text style={styles.bodyText}>Open the link in the email, then return here to continue. Email delivery and link verification are preview only until Supabase Auth is connected.</Text>
      <Button label="I have verified my email" onPress={() => router.replace({ pathname: '/verification', params: { role: roleParam } })} />
      <Button label={seconds > 0 ? `Resend link in ${seconds}s` : 'Resend verification link'} variant="outline" disabled={seconds > 0} onPress={() => setSeconds(30)} />
      <Button label="Change email" variant="text" onPress={() => router.replace('/signup')} />
    </Card>
  </Page>;
}
