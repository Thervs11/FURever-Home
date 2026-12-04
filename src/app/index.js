import { useEffect } from 'react';
import { Image, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BrandLogo, Page, colors, fontFamilies, styles } from '../components/ui';

export default function SplashScreen() {
  useEffect(() => {
    const timer = setTimeout(() => router.replace('/onboarding'), 1400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Page scroll={false} contentStyle={{ alignItems: 'center', flex: 1, justifyContent: 'center' }}>
      <View className="items-center gap-y-5" style={{ alignItems: 'center', gap: 20 }}>
        <BrandLogo markSize={58} />
        <Image
          accessibilityLabel="A group of pets waiting for a home"
          resizeMode="contain"
          source={require('../../assets/Component assets/welcome animals.png')}
          style={{ height: 270, maxWidth: 360, width: '100%' }}
        />
        <Text style={[styles.bodyText, { color: colors.deep, fontFamily: fontFamilies.semibold, textAlign: 'center' }]}>A place where pets and loving families find each other.</Text>
      </View>
    </Page>
  );
}
