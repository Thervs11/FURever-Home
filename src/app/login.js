import { useState } from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { Button, Field, Heading, Page, TopBar, styles } from '../components/ui';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  return <Page>
    <TopBar title="Log in" back />
    <Heading title="Welcome back" subtitle="Log in to continue to your account." />
    <Field label="Email" placeholder="you@example.com" value={email} onChangeText={setEmail} />
    <Field label="Password" placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
    <Button label="Forgot password?" variant="text" onPress={() => router.push('/forgot-password')} />
    <Button label="Log in" onPress={() => router.replace('/adopter')} />
    <Button label="Continue with Google" variant="outline" onPress={() => router.replace('/adopter')} />
    <Text style={[styles.bodySmall, { textAlign: 'center' }]}>Authentication is a prototype placeholder. Connect a sign-in provider before launch.</Text>
    <Button label="Create an account" variant="text" onPress={() => router.push('/signup')} />
    <Button label="Check ID verification" variant="text" onPress={() => router.push('/verification')} />
  </Page>;
}
