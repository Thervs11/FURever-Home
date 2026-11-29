import { useLocalSearchParams, router } from 'expo-router';
import { Text } from 'react-native';
import { Badge, Button, Card, Heading, Page, PhotoPlaceholder, TopBar, styles } from '../components/ui';

export default function VerificationScreen() {
  const { role } = useLocalSearchParams();
  const next = role === 'pet-lister' ? '/pet-lister' : '/adopter';
  return <Page>
    <TopBar title="ID verification" back />
    <Heading title="Verify your identity" subtitle="Your ID is private and visible only to authorized administrators." />
    <Badge label="Status: Not submitted" />
    <Card><Text style={styles.bodyText}>Upload clear images of your ID and a selfie for review. You may continue now and check verification status later.</Text></Card>
    <PhotoPlaceholder label="Front of ID placeholder" />
    <Button label="Choose front image" variant="outline" />
    <PhotoPlaceholder label="Back of ID placeholder" />
    <Button label="Choose back image" variant="outline" />
    <PhotoPlaceholder label="Selfie placeholder" />
    <Button label="Choose selfie" variant="outline" />
    <Button label="Submit for review" onPress={() => router.push('/verification-status')} />
    <Button label="Skip for now" variant="text" onPress={() => router.replace(next)} />
  </Page>;
}
