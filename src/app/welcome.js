import { Image, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button, BrandLogo, Card, Page, colors, fontFamilies, styles } from '../components/ui';

const previewRoles = [
  ['Adopter', '/adopter'],
  ['Pet Lister', '/pet-lister'],
  ['Administrator', '/administrator'],
  ['Manager', '/manager'],
];

export default function WelcomeScreen() {
  return (
    <Page contentStyle={{ paddingTop: 24 }}>
      <BrandLogo style={{ alignSelf: 'center' }} markSize={50} />
      <View style={{ alignItems: 'center', gap: 10 }}>
        <Text style={{ color: colors.ink, fontFamily: fontFamilies.semibold, fontSize: 25, textAlign: 'center' }}>Welcome to FURever Home</Text>
        <Image accessibilityLabel="Pets looking for loving families" resizeMode="contain" source={require('../../assets/Component assets/welcome animals.png')} style={{ height: 250, maxWidth: 390, width: '100%' }} />
        <Text style={[styles.bodyText, { maxWidth: 340, textAlign: 'center' }]}>Find a pet to love, or help one find a home.</Text>
      </View>

      <Button label="Log in" onPress={() => router.push('/login')} />
      <Button label="Sign Up" variant="outline" onPress={() => router.push('/signup')} />
      <Button label="Terms and Privacy" variant="text" onPress={() => router.push('/terms')} />

      <Card style={{ backgroundColor: '#FFF8F0' }}>
        <Text style={styles.cardTitle}>Preview a workspace</Text>
        <Text style={styles.bodySmall}>Design preview only. Admin and Manager accounts are provisioned by an Admin.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {previewRoles.map(([label, path]) => (
            <Button key={label} label={label} variant="outline" onPress={() => router.push(path)} style={{ flexGrow: 1 }} />
          ))}
        </View>
      </Card>
    </Page>
  );
}
