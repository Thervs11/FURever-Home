import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAgreement } from '../context/AgreementContext';
import { Button, Chips, Field, Heading, Page, TopBar, colors, styles } from '../components/ui';

export default function SignupScreen() {
  const [role, setRole] = useState('Adopter');
  const [accepted, setAcceptedLocal] = useState(false);
  const agreement = useAgreement();
  const hasAccepted = accepted || agreement.accepted;
  return <Page>
    <TopBar title="Create account" back />
    <Heading title="Join FURever Home" subtitle="Choose how you want to use the app." />
    <Chips items={['Adopter', 'Pet Lister']} active={role} onSelect={setRole} />
    <Field label="First name" placeholder="First name" />
    <Field label="Last name" placeholder="Last name" />
    <Field label="Birthday" placeholder="MM / DD / YYYY" />
    <Field label="Email" placeholder="Email address" />
    <Field label="Contact number" placeholder="Contact number" />
    <Field label="Municipality" placeholder="Cavite municipality" />
    <Field label="Barangay" placeholder="Barangay" />
    <Field label="Password" placeholder="Create a password" secureTextEntry />
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: hasAccepted }} onPress={() => hasAccepted ? (setAcceptedLocal(false), agreement.setAccepted(false)) : router.push('/terms')} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 8 }}>
      <View style={{ width: 22, height: 22, borderWidth: 1, borderColor: hasAccepted ? colors.deep : '#8B9099', borderRadius: 5, backgroundColor: hasAccepted ? colors.brand : colors.white, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.deep, fontWeight: '700' }}>{hasAccepted ? '✓' : ''}</Text></View>
      <Text style={[styles.bodyText, { flex: 1 }]}>I accept the <Text onPress={() => router.push('/terms')} style={{ color: colors.deep, fontWeight: '700' }}>Terms and Privacy Policy</Text>.</Text>
    </Pressable>
    {!hasAccepted ? <Text style={styles.bodySmall}>Review both sections before you can accept.</Text> : null}
    <Button label="Create account" disabled={!hasAccepted} onPress={() => router.push({ pathname: '/verification', params: { role: role === 'Pet Lister' ? 'pet-lister' : 'adopter' } })} />
    <Text style={[styles.bodySmall, { textAlign: 'center' }]}>Admin and Manager accounts are created by an Admin. They cannot self-register.</Text>
  </Page>;
}
