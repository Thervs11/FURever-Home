import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Card, Page, colors, fontFamilies, styles } from '../components/ui';

const sections = {
  Terms: [
    ['FURever Home — Terms and Conditions', 'Last updated: November 2026'],
    ['1. Purpose', 'FURever Home connects people who wish to adopt pets with individuals listing pets for adoption.'],
    ['2. User responsibilities', 'Users must provide accurate information, use the platform responsibly, and treat other users respectfully. Scams, harassment, and abusive behavior are prohibited.'],
    ['3. Pet listings', 'Pet Listers are responsible for listing accuracy, photos, health details, and adoption requirements. Listings may be reviewed or removed by an Admin.'],
    ['4. Adoption applications', 'Submitting an application does not guarantee adoption. The Pet Lister reviews applications and decides whether to proceed.'],
    ['5. Meetups and adoption', 'Users arrange safe meetups and verify information before completing an adoption.'],
    ['6. Account safety', 'Keep account credentials secure. Accounts that violate these terms may be suspended.'],
    ['7. Privacy and changes', 'Personal information is handled under the Privacy Policy. These terms may be updated when needed.'],
  ],
  Privacy: [
    ['FURever Home — Privacy Policy', 'Last updated: November 2026'],
    ['1. Information collected', 'We may collect account and contact details, profile information, approximate location, pet listings and photos, adoption applications, messages, and verification materials.'],
    ['2. How information is used', 'Information supports accounts, listings, applications, messaging, meetups, verification, and safety reviews.'],
    ['3. Sharing', 'Relevant information may be shared with users involved in an adoption. Authorized Admins may access information for verification and moderation. Private details and identity documents are not public.'],
    ['4. Storage and retention', 'Information is kept only as long as needed for the service or required by law. Users may request access, correction, or deletion subject to legal requirements.'],
    ['5. Location and photos', 'Photos and approximate location help people discover pets. Avoid sharing sensitive personal information in public listing content.'],
    ['6. Your choices', 'You may request access, correction, or deletion of personal information, subject to applicable law.'],
    ['7. Updates and contact', 'This policy may be updated when needed. Contact: official contact email to be added.'],
  ],
};

export default function TermsScreen() {
  const { height, width } = useWindowDimensions();
  const [active, setActive] = useState('Terms');
  const [read, setRead] = useState({ Terms: false, Privacy: false });
  const scrollRef = useRef(null);
  const offsets = useRef({ Terms: 0, Privacy: 0 });
  const checked = read.Terms && read.Privacy;

  useEffect(() => {
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: offsets.current[active], animated: false }));
  }, [active]);

  function handleScroll(event) {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    offsets.current[active] = Math.max(0, contentOffset.y);
    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 12) {
      setRead((current) => current[active] ? current : { ...current, [active]: true });
    }
  }

  function returnToOnboarding() {
    router.replace('/onboarding');
  }

  return (
    <Page
      scroll={false}
      style={{ backgroundImage: 'linear-gradient(180deg, #e8e5cf 0%, #cad9b8 100%)' }}
      contentStyle={{ flex: 1, minHeight: 0 }}
    >
      <View style={{ gap: 5, marginBottom: height * 0.05, transform: [{ translateY: height * 0.025 }] }}>
        <Text style={styles.heading}>Terms and Privacy Policy</Text>
        <Text style={styles.subtitle}>Please review both sections before accepting.</Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="tablist">
        {Object.keys(sections).map((section) => {
          const selected = active === section;
          return (
            <Pressable key={section} accessibilityRole="tab" accessibilityState={{ selected }} onPress={() => setActive(section)} style={{ alignItems: 'center', backgroundColor: selected ? colors.brand : colors.white, borderColor: selected ? colors.brand : colors.line, borderRadius: 22, borderWidth: 1, flex: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 10 }}>
              <Text style={{ color: selected ? colors.ink : colors.deep, fontFamily: fontFamilies.semibold, fontSize: 13 }}>{section}{read[section] ? ' ✓' : ''}</Text>
            </Pressable>
          );
        })}
      </View>

      <View
        style={{
          borderRadius: 14,
          elevation: 5,
          flex: 0.978898284,
          marginBottom: 25,
          minHeight: 190,
          position: 'relative',
          shadowColor: '#000',
          shadowOffset: { height: 3, width: 0 },
          shadowOpacity: 0.2,
          shadowRadius: 5,
          transform: [{ translateY: height * 0.05 }],
        }}
      >
        <Card style={{ flex: 1, minHeight: 190, overflow: 'hidden', padding: 0 }}>
          <ScrollView ref={scrollRef} contentContainerStyle={{ gap: 18, padding: 16, paddingBottom: 30 }} onScroll={handleScroll} scrollEventThrottle={80} showsVerticalScrollIndicator>
            {sections[active].map(([title, body], index) => (
              <View key={title} style={{ gap: 5 }}>
                <Text style={[styles.cardTitle, index === 0 && { color: colors.deep }]}>{title}</Text>
                <Text style={styles.bodyText}>{body}</Text>
              </View>
            ))}
            <Text style={styles.bodySmall}>End of {active}.</Text>
          </ScrollView>
        </Card>
        <View
          pointerEvents="none"
          style={{
            alignItems: 'flex-end',
            elevation: 8,
            flexDirection: 'row',
            justifyContent: 'space-between',
            left: 0,
            position: 'absolute',
            right: 0,
            top: -30.5 - height * 0.01,
            zIndex: 3,
          }}
        >
          <Image
            accessibilityLabel="Cat overlay"
            accessibilityIgnoresInvertColors
            resizeMode="contain"
            source={require('../../assets/Component assets/catOverlay.png')}
            style={{ height: 48, width: 152 }}
          />
          <Image
            accessibilityLabel="Dog overlay"
            accessibilityIgnoresInvertColors
            resizeMode="contain"
            source={require('../../assets/Component assets/dogOverlay.png')}
            style={{ height: 51, transform: [{ translateX: -5 }], width: 100 }}
          />
        </View>
      </View>

      <View accessibilityRole="checkbox" accessibilityState={{ checked }} style={{ alignItems: 'center', flexDirection: 'row', gap: 10, minHeight: 44, opacity: read.Terms && read.Privacy ? 1 : 0.55, transform: [{ translateY: -48 + height * 0.07 }] }}>
        <View style={{ alignItems: 'center', backgroundColor: checked ? colors.brand : colors.white, borderColor: checked ? colors.deep : '#8B9099', borderRadius: 5, borderWidth: 1.5, height: 22, justifyContent: 'center', width: 22 }}>
          {checked ? <Text style={{ color: colors.ink, fontFamily: fontFamilies.bold }}>✓</Text> : null}
        </View>
        <Text style={[styles.bodyText, { flex: 1 }]}>I have read and accept the Terms and Privacy Policy.</Text>
      </View>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: width * 0.07, justifyContent: 'space-around', marginBottom: 8, transform: [{ translateY: 10 }] }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to onboarding" onPress={returnToOnboarding} style={[styles.backButton, { borderColor: '#FAA464', borderRadius: 22, borderWidth: 2, height: 44, transform: [{ scale: 1.265 }], width: 44 }]}>
          <Text style={[styles.backText, { color: '#FAA464' }]}>‹</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !checked }}
          onPress={() => router.push('/login')}
          disabled={!checked}
          style={{
            alignItems: 'center',
            backgroundColor: checked ? '#FAA464' : '#BDBDBD',
            borderColor: checked ? '#FAA464' : '#BDBDBD',
            borderRadius: 28,
            borderWidth: 1,
            elevation: checked ? 4 : 0,
            justifyContent: 'center',
            minHeight: 56,
            shadowColor: '#000',
            shadowOffset: { height: 3, width: 0 },
            shadowOpacity: checked ? 0.25 : 0,
            shadowRadius: 3,
            width: 158.76,
          }}
        >
          <Text style={{ color: colors.white, fontFamily: fontFamilies.semibold, fontSize: 15, lineHeight: 20 }}>
            Proceed to login
          </Text>
        </Pressable>
      </View>
    </Page>
  );
}
