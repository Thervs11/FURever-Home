import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button, Page, PhotoPlaceholder, colors, styles } from '../components/ui';

export default function SplashScreen() {
  return <Page contentStyle={{ flex: 1, justifyContent: 'center' }}>
    <View style={{ alignItems: 'center', gap: 18 }}>
      <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.deep, fontSize: 22, fontWeight: '800' }}>FH</Text></View>
      <Text style={{ color: colors.ink, fontSize: 30, fontWeight: '700' }}>FURever Home</Text>
      <Text style={[styles.bodyText, { textAlign: 'center' }]}>A place where pets and loving families find each other.</Text>
      <PhotoPlaceholder label="Welcome illustration placeholder" style={{ width: '100%', minHeight: 220, backgroundColor: '#FFF0E2' }} />
      <Button label="Get started" onPress={() => router.push('/onboarding')} style={{ width: '100%' }} />
    </View>
  </Page>;
}
