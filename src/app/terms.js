import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAgreement } from '../context/AgreementContext';
import { Button, Card, Heading, Page, TopBar, colors, styles } from '../components/ui';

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
  const [active, setActive] = useState('Terms');
  const [read, setRead] = useState({ Terms: false, Privacy: false });
  const [checked, setChecked] = useState(false);
  const scrollRef = useRef(null);
  const offsets = useRef({ Terms: 0, Privacy: 0 });
  const agreement = useAgreement();
  function switchSection(section) {
    setActive(section);
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: offsets.current[section], animated: false }));
  }
  return <Page>
    <TopBar title="Terms and Privacy" back />
    <Heading title="Terms and Privacy" subtitle="Please review both sections before accepting." />
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {Object.keys(sections).map((section) => <Pressable key={section} onPress={() => switchSection(section)} style={{ flex: 1, minHeight: 42, justifyContent: 'center', alignItems: 'center', borderRadius: 24, backgroundColor: active === section ? colors.brand : colors.white, borderWidth: 1, borderColor: active === section ? colors.brand : colors.line }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{section}{read[section] ? ' ✓' : ''}</Text></Pressable>)}
    </View>
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <ScrollView ref={scrollRef} style={{ height: 410 }} contentContainerStyle={{ padding: 16, gap: 18 }} onScroll={(event) => {
        const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
        offsets.current[active] = contentOffset.y;
        if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 12 && !read[active]) setRead((current) => ({ ...current, [active]: true }));
      }} scrollEventThrottle={100}>
        {sections[active].map(([title, body]) => <View key={title} style={{ gap: 5 }}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.bodyText}>{body}</Text></View>)}
        <Text style={styles.bodySmall}>End of {active}.</Text>
      </ScrollView>
    </Card>
    <Text style={styles.bodySmall}>{read.Terms ? 'Terms read' : 'Read Terms to the bottom'} · {read.Privacy ? 'Privacy read' : 'Read Privacy to the bottom'}</Text>
    <Pressable disabled={!read.Terms || !read.Privacy} accessibilityRole="checkbox" accessibilityState={{ checked, disabled: !read.Terms || !read.Privacy }} onPress={() => setChecked((value) => !value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, opacity: read.Terms && read.Privacy ? 1 : 0.55 }}>
      <View style={{ width: 22, height: 22, borderRadius: 5, borderWidth: 1, borderColor: checked ? colors.deep : '#8B9099', backgroundColor: checked ? colors.brand : colors.white, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontWeight: '700', color: colors.deep }}>{checked ? '✓' : ''}</Text></View>
      <Text style={styles.bodyText}>I agree to these Terms and Conditions and Privacy Policy.</Text>
    </Pressable>
    <Button label="Accept and continue" disabled={!checked || !read.Terms || !read.Privacy} onPress={() => { agreement.setAccepted(true); router.back(); }} />
  </Page>;
}
