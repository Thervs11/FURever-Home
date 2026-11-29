import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Page, PhotoPlaceholder, colors, styles } from '../components/ui';

const slides = [
  ['Find a companion', 'Discover pets looking for a safe and caring home.'],
  ['Meet their people', 'Connect with Pet Listers and learn each pet’s story.'],
  ['Adopt with care', 'Apply, arrange a safe meetup, and follow each step.'],
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const isLast = step === slides.length - 1;
  return <Page contentStyle={{ flex: 1, justifyContent: 'space-between' }}>
    <View style={{ alignItems: 'flex-end' }}><Button label="Skip" variant="text" onPress={() => router.replace('/welcome')} /></View>
    <View style={{ gap: 22 }}>
      <PhotoPlaceholder label={`Slide ${step + 1} illustration placeholder`} style={{ minHeight: 310, backgroundColor: '#FFF0E2' }} />
      <Text style={{ color: colors.ink, fontSize: 25, fontWeight: '700', textAlign: 'center' }}>{slides[step][0]}</Text>
      <Text style={[styles.bodyText, { textAlign: 'center' }]}>{slides[step][1]}</Text>
      <Text style={{ color: colors.deep, textAlign: 'center', fontWeight: '700' }}>{'● '.repeat(step + 1)}{'○ '.repeat(slides.length - step - 1)}</Text>
    </View>
    <Button label={isLast ? 'Continue' : 'Next'} onPress={() => isLast ? router.replace('/welcome') : setStep(step + 1)} />
  </Page>;
}
