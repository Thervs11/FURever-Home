import { useState } from 'react';
import { Image, Modal, Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { useAgreement } from '../context/AgreementContext';
import { BrandLogo, Button, Card, Chips, Field, Heading, Page, TopBar, colors, fontFamilies, styles } from './ui';
import SignupDropdownField from './SignupDropdownField';

const emptyProfile = {
  firstName: '',
  middleInitial: '',
  lastName: '',
  birthday: '',
  email: '',
  contactNumber: '',
  municipality: '',
  barangay: '',
  password: '',
  confirmPassword: '',
};

const caviteMunicipalities = [
  'Alfonso', 'Amadeo', 'Bacoor', 'Carmona', 'Cavite City', 'Dasmariñas',
  'General Emilio Aguinaldo', 'General Mariano Alvarez', 'General Trias',
  'Imus', 'Indang', 'Kawit', 'Magallanes', 'Maragondon', 'Mendez', 'Naic',
  'Noveleta', 'Rosario', 'Silang', 'Tagaytay', 'Tanza', 'Ternate', 'Trece Martires',
];

const barangaysByMunicipality = {
  Alfonso: ['Amuyong', 'Luksuhin', 'Marahan I', 'Pajo'],
  Amadeo: ['Barangay 1', 'Banaybanay', 'Dagatan', 'Poblacion'],
  Bacoor: ['Molino III', 'Molino IV', 'Queens Row Central', 'Talaba VII'],
  Carmona: ['Lantic', 'Maduya', 'Mabuhay', 'Poblacion 1'],
  'Cavite City': ['Caridad', 'San Antonio', 'San Roque', 'Barangay 1'],
  'Dasmariñas': ['Dasmariñas Bagong Bayan', 'Paliparan I', 'Salitran', 'Zone I'],
  'General Emilio Aguinaldo': ['Lumipa', 'Poblacion I', 'Poblacion II', 'Taywanak Ibaba'],
  'General Mariano Alvarez': ['Poblacion 1', 'San Gabriel', 'San Jose', 'Seoul'],
  'General Trias': ['Manggahan', 'San Francisco', 'Santiago', 'Tejero'],
  Imus: ['Alapan I-A', 'Anabu I-A', 'Buhay na Tubig', 'Malagasang I-A'],
  Indang: ['Kaytapos', 'Lumampong Halayhay', 'Poblacion I', 'Tambo Balagbag'],
  Kawit: ['Binakayan-Aplaya', 'Gahak', 'Poblacion', 'Wakas I'],
  Magallanes: ['Pacheco', 'Ramirez', 'Tua', 'Urdaneta'],
  Maragondon: ['Bucal I', 'Caingin', 'Layong Mabilog', 'Poblacion I'],
  Mendez: ['Anuling Lejos I', 'Asis I', 'Poblacion I', 'Palocpoc I'],
  Naic: ['Bucana Malaki', 'Halang', 'Labac', 'Poblacion'],
  Noveleta: ['Magdiwang', 'San Antonio', 'San Rafael I', 'Poblacion'],
  Rosario: ['Bagbag I', 'Kanluran', 'Ligtong I', 'Wawa II'],
  Silang: ['Biga I', 'Lalaan I', 'Poblacion I', 'Sabutan'],
  Tagaytay: ['Kaybagal North', 'Kaybagal South', 'Maharlika East', 'Silang Junction North'],
  Tanza: ['Amaya I', 'Bagtas', 'Sahud Ulan', 'Tanza'],
  Ternate: ['Bucana', 'Poblacion I', 'San Jose', 'San Juan I'],
  'Trece Martires': ['Aguado', 'Cabezas', 'Cabuco', 'San Agustin'],
};

function formatBirthday(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month} / ${day} / ${date.getFullYear()}`;
}

function parseBirthday(value) {
  const parts = value.split('/').map((part) => Number(part.trim()));
  if (parts.length !== 3 || parts.some((part) => !part)) return null;
  const [month, day, year] = parts;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** @param {{ googleProfile?: boolean, initialRole?: string }} props */
export default function SignupProfileForm({ googleProfile = false, initialRole = 'Adopter' }) {
  const [role, setRole] = useState(initialRole === 'pet-lister' ? 'Pet Lister' : initialRole);
  const [fields, setFields] = useState(emptyProfile);
  const [error, setError] = useState('');
  const [birthdayPickerVisible, setBirthdayPickerVisible] = useState(false);
  const [pendingBirthday, setPendingBirthday] = useState(new Date(2000, 0, 1));
  const agreement = useAgreement();
  const hasAccepted = agreement.accepted;

  function updateField(name, value) {
    setFields((current) => ({ ...current, [name]: value }));
  }

  function selectMunicipality(value) {
    setFields((current) => ({ ...current, municipality: value, barangay: '' }));
  }

  function openBirthdayPicker() {
    const initialDate = parseBirthday(fields.birthday) || new Date(2000, 0, 1);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: initialDate,
        mode: 'date',
        display: 'calendar',
        maximumDate: new Date(),
        onValueChange: (_event, date) => {
          if (date) updateField('birthday', formatBirthday(date));
        },
      });
      return;
    }
    setPendingBirthday(initialDate);
    setBirthdayPickerVisible(true);
  }

  function handleTerms() {
    if (hasAccepted) agreement.setAccepted(false);
    else router.push('/terms');
  }

  function submit() {
    setError('');
    const required = ['firstName', 'lastName', 'birthday', 'contactNumber', 'municipality', 'barangay'];
    if (!googleProfile) required.push('email', 'password', 'confirmPassword');
    if (required.some((key) => !String(fields[key] || '').trim())) {
      setError('Complete all required fields.');
      return;
    }
    if (!googleProfile && !/^\S+@\S+\.\S+$/.test(fields.email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    const digits = fields.contactNumber.replace(/\D/g, '').length;
    if (digits < 7 || digits > 15) {
      setError('Enter a contact number with 7 to 15 digits.');
      return;
    }
    if (!googleProfile && fields.password.length < 8) {
      setError('Use at least 8 characters for your password.');
      return;
    }
    if (!googleProfile && fields.password !== fields.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (googleProfile && !hasAccepted) {
      setError('Review and accept the Terms and Privacy Policy to continue.');
      return;
    }

    const roleValue = role === 'Pet Lister' ? 'pet-lister' : 'adopter';
    agreement.setAccepted(false);
    if (googleProfile) {
      router.replace({ pathname: '/verification', params: { role: roleValue } });
    } else {
      router.replace({ pathname: '/verify-email', params: { email: fields.email.trim(), role: roleValue } });
    }
  }

  if (googleProfile) {
    return (
      <Page>
        <TopBar title="Complete profile" back />
        <BrandLogo style={{ alignSelf: 'center' }} markSize={42} />
        <Heading title="Complete your profile" subtitle="A few more details are needed to continue." />
        <Card style={{ gap: 10 }}>
          <Text style={styles.cardTitle}>Signed in with Google</Text>
          <Field editable={false} label="Google name" placeholder="Provided by Google after sign-in" />
          <Field editable={false} label="Google email" placeholder="Provided by Google after sign-in" />
          <Text style={styles.bodySmall}>Google sign-in is a prototype preview; account details will be filled by the provider when connected.</Text>
        </Card>
        <Card style={{ gap: 13 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field autoCapitalize="words" label="First name" placeholder="First name" value={fields.firstName} onChangeText={(value) => updateField('firstName', value)} /></View>
            <View style={{ width: 78 }}><Field autoCapitalize="characters" label="M.I." placeholder="M.I." value={fields.middleInitial} onChangeText={(value) => updateField('middleInitial', value)} /></View>
          </View>
          <Field autoCapitalize="words" label="Last name" placeholder="Last name" value={fields.lastName} onChangeText={(value) => updateField('lastName', value)} />
          <Field label="Birthday" placeholder="MM / DD / YYYY" value={fields.birthday} onChangeText={(value) => updateField('birthday', value)} />
          <Field autoComplete="tel" keyboardType="phone-pad" label="Contact number" placeholder="Contact number" value={fields.contactNumber} onChangeText={(value) => updateField('contactNumber', value)} />
          <Field autoCapitalize="words" label="Municipality (Cavite)" placeholder="Select municipality" value={fields.municipality} onChangeText={(value) => updateField('municipality', value)} />
          <Field autoCapitalize="words" label="Barangay" placeholder="Select barangay" value={fields.barangay} onChangeText={(value) => updateField('barangay', value)} />
        </Card>
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: hasAccepted }} onPress={handleTerms} style={{ alignItems: 'flex-start', flexDirection: 'row', gap: 10, minHeight: 48, paddingVertical: 8 }}>
          <View style={{ alignItems: 'center', backgroundColor: hasAccepted ? colors.brand : colors.white, borderColor: hasAccepted ? colors.deep : '#8B9099', borderRadius: 5, borderWidth: 1.5, height: 22, justifyContent: 'center', marginTop: 1, width: 22 }}>
            {hasAccepted ? <Text style={{ color: colors.ink, fontFamily: fontFamilies.bold }}>✓</Text> : null}
          </View>
          <Text style={[styles.bodyText, { flex: 1 }]}>I accept the <Text onPress={() => router.push('/terms')} style={{ color: colors.deep, fontFamily: fontFamilies.semibold }}>Terms and Privacy Policy</Text>.</Text>
        </Pressable>
        {!hasAccepted ? <Text style={styles.bodySmall}>Review both sections before you can accept.</Text> : null}
        {error ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontFamily: fontFamilies.regular, fontSize: 12 }}>{error}</Text> : null}
        <Button label="Continue to ID verification" disabled={!hasAccepted} onPress={submit} />
      </Page>
    );
  }

  return (
    <Page style={{ backgroundColor: '#F2F2F2' }} contentStyle={{ paddingTop: 0, paddingBottom: 20, rowGap: 0 }}>
      <TopBar title="" back />
      <Image accessibilityLabel="FURever Home" accessibilityIgnoresInvertColors resizeMode="contain" source={require('../../assets/Component assets/logo text.png')} style={{ alignSelf: 'center', height: 86, width: 178 }} />

      <View style={{ height: 128, marginTop: 12, position: 'relative' }}>
        <View style={{ backgroundImage: 'radial-gradient(ellipse, rgba(255,145,45,0.98) 0%, rgba(250,150,75,0.78) 35%, rgba(250,164,100,0.12) 58%, rgba(250,164,100,0) 70%)', bottom: 0, height: 227.21, left: -64, position: 'absolute', right: -64, transform: [{ scaleX: 1.1 }, { translateY: 78.669 }] }} />
        <Image accessibilityLabel="Dog peeking over the sign-up form" accessibilityIgnoresInvertColors resizeMode="contain" source={require('../../assets/Component assets/dogOverlay.png')} style={{ bottom: -8, height: 92, left: '50%', position: 'absolute', transform: [{ translateX: -90 }], width: 180, zIndex: 2 }} />
      </View>

      <View style={{ backgroundColor: '#F8F8F8', borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -10, overflow: 'visible', paddingBottom: 22, paddingHorizontal: 20, paddingTop: 12, position: 'relative' }}>
        <Text style={{ color: '#FF7043', fontFamily: fontFamilies.semibold, fontSize: 14, marginBottom: 12, textAlign: 'center' }}>Sign Up</Text>
        <PawPrint style={{ left: -18, top: 92 }} />
        <PawPrint style={{ right: -18, top: 96 }} />
        <PawPrint style={{ left: -18, top: 300 }} />
        <PawPrint style={{ right: -18, top: 306 }} />

        <Text style={styles.fieldLabel}>I am signing up as</Text>
        <Chips items={['Adopter', 'Pet Lister']} active={role} onSelect={setRole} />
        <Text style={[styles.bodySmall, { textAlign: 'center' }]}>Fill in your details</Text>

        <Card style={{ backgroundColor: 'transparent', borderColor: 'transparent', borderRadius: 0, borderWidth: 0, gap: 11, padding: 0 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field inputStyle={signupFieldInputStyle} autoCapitalize="words" label="First name" placeholder="First name" value={fields.firstName} onChangeText={(value) => updateField('firstName', value)} /></View>
            <View style={{ width: 70 }}><Field inputStyle={signupFieldInputStyle} autoCapitalize="characters" label="M.I." placeholder="M.I." value={fields.middleInitial} onChangeText={(value) => updateField('middleInitial', value)} /></View>
          </View>
          <Field inputStyle={signupFieldInputStyle} autoCapitalize="words" label="Last name" placeholder="Last name" value={fields.lastName} onChangeText={(value) => updateField('lastName', value)} />
          <View style={{ gap: 8 }}>
            <Text style={styles.fieldLabel}>Birthday</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Choose birthday" onPress={openBirthdayPicker} style={[signupFieldInputStyle, { alignItems: 'center', flexDirection: 'row', height: 36, justifyContent: 'space-between' }]}>
              <Text style={{ color: fields.birthday ? colors.ink : '#858B94', fontFamily: fontFamilies.regular, fontSize: 12 }}>{fields.birthday || 'MM / DD / YYYY'}</Text>
              <Text style={{ color: colors.deep, fontSize: 18 }}>▾</Text>
            </Pressable>
          </View>
          <Field inputStyle={signupFieldInputStyle} autoCapitalize="none" autoComplete="email" keyboardType="email-address" label="Email" placeholder="you@example.com" value={fields.email} onChangeText={(value) => updateField('email', value)} />
          <Field inputStyle={signupFieldInputStyle} autoComplete="tel" keyboardType="phone-pad" label="Contact number" placeholder="Contact number" value={fields.contactNumber} onChangeText={(value) => updateField('contactNumber', value)} />
          <SignupDropdownField inputStyle={signupFieldInputStyle} label="Municipality (Cavite)" placeholder="Select municipality" value={fields.municipality} options={caviteMunicipalities} onSelect={selectMunicipality} />
          <SignupDropdownField inputStyle={signupFieldInputStyle} label="Barangay" placeholder={fields.municipality ? 'Select barangay' : 'Select a municipality first'} value={fields.barangay} options={barangaysByMunicipality[fields.municipality] || []} onSelect={(value) => updateField('barangay', value)} disabled={!fields.municipality} allowCustom />
          <Field inputStyle={signupFieldInputStyle} autoComplete="new-password" label="Password" placeholder="Create a password" value={fields.password} onChangeText={(value) => updateField('password', value)} secureTextEntry />
          <Field inputStyle={signupFieldInputStyle} autoComplete="new-password" label="Confirm password" placeholder="Confirm password" value={fields.confirmPassword} onChangeText={(value) => updateField('confirmPassword', value)} secureTextEntry />
        </Card>

        {error ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontFamily: fontFamilies.regular, fontSize: 12 }}>{error}</Text> : null}
        <View style={{ alignItems: 'center', marginTop: 28, position: 'relative' }}>
          <Image accessibilityLabel="Cat decoration" accessibilityIgnoresInvertColors resizeMode="contain" source={require('../../assets/Component assets/catOverlay1.png')} style={{ height: 45, left: '50%', position: 'absolute', top: -27, transform: [{ translateX: -68 }], width: 136, zIndex: 2 }} />
          <Pressable accessibilityRole="button" onPress={submit} style={({ pressed }) => ({ alignItems: 'center', backgroundColor: '#FAA464', borderRadius: 28, elevation: 4, justifyContent: 'center', minHeight: 50, shadowColor: '#000', shadowOffset: { height: 3, width: 0 }, shadowOpacity: 0.22, shadowRadius: 3, transform: [{ scale: pressed ? 0.98 : 1 }], width: 118 })}>
            <Text style={{ color: colors.white, fontFamily: fontFamilies.semibold, fontSize: 16 }}>Sign Up</Text>
          </Pressable>
        </View>
      </View>
      {Platform.OS === 'ios' ? (
        <Modal animationType="slide" onRequestClose={() => setBirthdayPickerVisible(false)} transparent visible={birthdayPickerVisible}>
          <View style={{ backgroundColor: 'rgba(0,0,0,0.35)', flex: 1, justifyContent: 'flex-end' }}>
            <View style={{ backgroundColor: colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 28, paddingHorizontal: 18, paddingTop: 12 }}>
              <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
                <Pressable accessibilityRole="button" onPress={() => setBirthdayPickerVisible(false)}><Text style={{ color: colors.deep, fontFamily: fontFamilies.semibold, fontSize: 16 }}>Cancel</Text></Pressable>
                <Text style={styles.cardTitle}>Birthday</Text>
                <Pressable accessibilityRole="button" onPress={() => { updateField('birthday', formatBirthday(pendingBirthday)); setBirthdayPickerVisible(false); }}><Text style={{ color: colors.deep, fontFamily: fontFamilies.semibold, fontSize: 16 }}>Done</Text></Pressable>
              </View>
              <DateTimePicker display="spinner" maximumDate={new Date()} mode="date" onValueChange={(_event, date) => { if (date) setPendingBirthday(date); }} value={pendingBirthday} />
            </View>
          </View>
        </Modal>
      ) : null}
    </Page>
  );
}

function PawPrint({ style }) {
  return (
    <View pointerEvents="none" style={[{ height: 28, position: 'absolute', width: 28, zIndex: 2 }, style]}>
      <View style={{ backgroundColor: '#FFA85D', borderRadius: 8, height: 12, left: 7, position: 'absolute', top: 13, transform: [{ rotate: '-25deg' }], width: 15 }} />
      <View style={{ backgroundColor: '#FFA85D', borderRadius: 5, height: 8, left: 1, position: 'absolute', top: 6, width: 8 }} />
      <View style={{ backgroundColor: '#FFA85D', borderRadius: 5, height: 8, left: 9, position: 'absolute', top: 1, width: 8 }} />
      <View style={{ backgroundColor: '#FFA85D', borderRadius: 5, height: 8, left: 18, position: 'absolute', top: 4, width: 8 }} />
    </View>
  );
}

const signupFieldInputStyle = {
  backgroundColor: '#FFFFFF',
  borderColor: '#A6A6A6',
  borderRadius: 3,
  borderWidth: 1,
  fontSize: 12,
  minHeight: 36,
  paddingHorizontal: 9,
};
