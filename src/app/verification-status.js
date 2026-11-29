import { router } from 'expo-router';
import { Text } from 'react-native';
import { Button, Card, Heading, Page, TopBar, styles } from '../components/ui';

export default function VerificationStatusScreen() {
  return <Page>
    <TopBar title="Verification status" back />
    <Heading title="ID verification" subtitle="Your account status will update after an Admin review." />
    <Card><Text style={styles.cardTitle}>Pending</Text><Text style={styles.bodyText}>Your ID is being reviewed. We’ll notify you when a decision is made.</Text></Card>
    <Card><Text style={styles.cardTitle}>Approved</Text><Text style={styles.bodyText}>You can now apply for pets or publish listings.</Text></Card>
    <Card><Text style={styles.cardTitle}>Rejected</Text><Text style={styles.bodyText}>The Admin will provide a reason. Upload clearer photos to resubmit.</Text><Button label="Resubmit ID" variant="outline" onPress={() => router.replace('/verification')} /></Card>
    <Button label="Go to dashboard" onPress={() => router.replace('/adopter')} />
  </Page>;
}
