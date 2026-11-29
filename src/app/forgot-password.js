import { useState } from 'react';
import { router } from 'expo-router';
import { Button, Field, Heading, Page, TopBar } from '../components/ui';

export default function ForgotPasswordScreen() {
  const [sent, setSent] = useState(false);
  return <Page><TopBar title="Reset password" back /><Heading title={sent ? 'Check your email' : 'Forgot password?'} subtitle={sent ? 'If an account exists, a reset link will arrive shortly.' : 'Enter the email address on your account.'} />{!sent ? <><Field label="Email" placeholder="you@example.com" /><Button label="Send reset link" onPress={() => setSent(true)} /></> : <Button label="Back to log in" onPress={() => router.replace('/login')} />}</Page>;
}
