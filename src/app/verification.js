import { useState } from 'react';
import { Image, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Heading, Page, TopBar, colors, fontFamilies, styles } from '../components/ui';

const requiredPhotos = [
  { key: 'front', label: 'Front of ID' },
  { key: 'back', label: 'Back of ID' },
  { key: 'selfie', label: 'Selfie holding your ID' },
];

export default function VerificationScreen() {
  const params = useLocalSearchParams();
  const role = Array.isArray(params.role) ? params.role[0] : params.role;
  const next = role === 'pet-lister' ? '/pet-lister' : '/adopter';
  const [photos, setPhotos] = useState({ front: null, back: null, selfie: null });
  const [error, setError] = useState('');

  async function choosePhoto(key) {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      setPhotos((current) => ({ ...current, [key]: result.assets[0].uri }));
      setError('');
    }
  }

  return <Page>
    <TopBar title="ID verification" back />
    <Heading title="Verify your identity" subtitle="Add clear photos so the review team can confirm your account." />
    {requiredPhotos.map(({ key, label }) => (
      <Card key={key} title={label}>
        {photos[key] ? (
          <Image accessibilityLabel={label} source={{ uri: photos[key] }} resizeMode="cover" style={{ width: '100%', height: 180, borderRadius: 10 }} />
        ) : (
          <View accessibilityLabel={`${label} photo not selected`} style={[styles.photo, { minHeight: 110 }]}><Text style={{ color: colors.muted, fontFamily: fontFamilies.regular, fontSize: 12 }}>No photo selected</Text></View>
        )}
        <Button label={photos[key] ? 'Replace image' : 'Choose image'} variant="outline" onPress={() => choosePhoto(key)} />
      </Card>
    ))}
    {error ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontFamily: fontFamilies.regular, fontSize: 12 }}>{error}</Text> : null}
    <Text style={styles.bodyText}>Photos are kept on this device in the prototype. Identity review and upload will work after the backend is connected.</Text>
    <Button label="Submit for review" disabled={!requiredPhotos.every(({ key }) => photos[key])} onPress={() => router.push({ pathname: '/verification-status', params: { status: 'pending', role } })} />
    <Button label="Skip for now" variant="text" onPress={() => router.replace(next)} />
  </Page>;
}
