import { Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Badge, Button, Card, Heading, Page, TopBar, styles } from '../components/ui';

const states = {
  pending: { label: 'Pending review', tone: 'brand', title: 'Your photos are under review', detail: 'We will update your status after an administrator reviews your identity documents.' },
  approved: { label: 'Approved', tone: 'success', title: 'Your identity is verified', detail: 'You can continue to your account and use the available pet services.' },
  rejected: { label: 'Needs another submission', tone: 'danger', title: 'Please submit clearer photos', detail: 'The reviewer could not confirm your documents. Check that all text is readable and your face is visible, then try again.' },
};

export default function VerificationStatusScreen() {
  const params = useLocalSearchParams();
  const statusParam = Array.isArray(params.status) ? params.status[0] : params.status;
  const roleParam = Array.isArray(params.role) ? params.role[0] : params.role;
  const status = states[statusParam] ? statusParam : 'pending';
  const state = states[status];
  const next = roleParam === 'pet-lister' ? '/pet-lister' : '/adopter';

  return <Page>
    <TopBar title="Verification status" back />
    <Heading title="Identity verification" subtitle="This page shows the current review state for your submission." />
    <Card>
      <Badge label={state.label} tone={state.tone} />
      <Text style={styles.cardTitle}>{state.title}</Text>
      <Text style={styles.bodyText}>{state.detail}</Text>
      <Text style={styles.bodyText}>Status updates are preview only until identity review is connected.</Text>
    </Card>
    {status === 'rejected' ? <Button label="Submit photos again" onPress={() => router.replace({ pathname: '/verification', params: { role: roleParam } })} /> : null}
    <Button label="Go to dashboard" onPress={() => router.replace(next)} />
  </Page>;
}
