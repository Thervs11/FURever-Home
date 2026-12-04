import { useState } from 'react';
import { Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { BrandLogo, Button, Card, Field, Heading, Page, TopBar, colors, fontFamilies, styles } from '../components/ui';

export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams();
  const isResetStage = params.stage === 'reset';
  const emailParam = Array.isArray(params.email) ? params.email[0] : params.email;
  const [email, setEmail] = useState(emailParam || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  function sendResetLink() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setSent(true);
  }

  function savePassword() {
    if (newPassword.length < 8) {
      setError('Use at least 8 characters for your password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    router.replace('/login');
  }

  return (
    <Page>
      <TopBar title="Reset password" back />
      <BrandLogo style={{ alignSelf: 'center' }} markSize={42} />
      <Heading
        title={isResetStage ? 'Create a new password' : sent ? 'Check your email' : 'Forgot password?'}
        subtitle={isResetStage ? 'Choose a new password for your account.' : sent ? `If an account exists for ${email}, a reset link will arrive shortly.` : 'Enter the email address on your account.'}
      />

      <Card>
        {isResetStage ? (
          <>
            <Field editable={false} label="Email" placeholder="Account email" value={email} />
            <Field autoComplete="new-password" label="New password" placeholder="At least 8 characters" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
            <Field autoComplete="new-password" label="Confirm new password" placeholder="Confirm password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
            {error ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontFamily: fontFamilies.regular, fontSize: 12 }}>{error}</Text> : null}
            <Button label="Save new password" onPress={savePassword} />
          </>
        ) : sent ? (
          <>
            <Text style={styles.bodyText}>Email delivery is a prototype placeholder until authentication is connected.</Text>
            <Button label="Open reset form preview" onPress={() => router.push({ pathname: '/forgot-password', params: { stage: 'reset', email } })} />
            <Button label="Back to log in" variant="text" onPress={() => router.replace('/login')} />
          </>
        ) : (
          <>
            <Field autoCapitalize="none" autoComplete="email" keyboardType="email-address" label="Email" placeholder="you@example.com" value={email} onChangeText={setEmail} />
            {error ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontFamily: fontFamilies.regular, fontSize: 12 }}>{error}</Text> : null}
            <Button label="Send reset link" onPress={sendResetLink} />
          </>
        )}
      </Card>
    </Page>
  );
}
