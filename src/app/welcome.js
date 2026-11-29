import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Page, PhotoPlaceholder, colors, styles } from '../components/ui';

const roles = [
  ['Adopter', '/adopter'],
  ['Pet Lister', '/pet-lister'],
  ['Administrator', '/administrator'],
  ['Manager', '/manager'],
];

export default function WelcomeScreen() {
  return <Page contentStyle={{ flex: 1, justifyContent: 'center' }}>
    <View style={{ gap: 18 }}>
      <Text style={{ color: colors.ink, fontSize: 26, fontWeight: '700', textAlign: 'center' }}>Welcome to FURever Home</Text>
      <PhotoPlaceholder label="Pets and family illustration placeholder" style={{ minHeight: 270, backgroundColor: '#FFF0E2' }} />
      <Text style={[styles.bodyText, { textAlign: 'center' }]}>Find a pet to love, or help one find a home.</Text>
      <Button label="Log in" onPress={() => router.push('/login')} />
      <Button label="Create account" variant="outline" onPress={() => router.push('/signup')} />
      <Card><Text style={styles.cardTitle}>Preview a role workspace</Text><Text style={styles.bodySmall}>Sample screens only. Admin and Manager accounts are provisioned by an Admin.</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{roles.map(([label, path]) => <Button key={label} label={label} variant="outline" onPress={() => router.push(path)} style={{ flexGrow: 1 }} />)}</View></Card>
    </View>
  </Page>;
}
