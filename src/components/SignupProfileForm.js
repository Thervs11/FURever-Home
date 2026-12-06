import { useEffect, useRef, useState } from 'react';
import { Image, Keyboard, Modal, Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { useAgreement } from '../context/AgreementContext';
import { barangaysByMunicipality, caviteMunicipalities } from '../data/caviteLocations';
import { BrandLogo, Button, Card, Field, Heading, Page, TopBar, colors, fontFamilies, styles } from './ui';
import SignupDropdownField from './SignupDropdownField';
import SuccessNotification from './SuccessNotification';
import { getEmailAuthErrorMessage, signUpWithEmail } from '../../utils/emailAuth';

const emptyProfile = {
  firstName: '',
  middleInitial: '',
  lastName: '',
  birthday: '',
  email: '',
  contactNumber: '',
  houseBuildingNumber: '',
  streetName: '',
  subdivisionVillage: '',
  zipCode: '',
  municipality: '',
  barangay: '',
  password: '',
  confirmPassword: '',
};

const zipCodeByMunicipality = {
  Alfonso: '4123',
  Amadeo: '4119',
  Bacoor: '4102',
  Carmona: '4116',
  'Cavite City': '4100',
  Dasmariñas: '4114',
  'General Emilio Aguinaldo': '4124',
  'General Mariano Alvarez': '4117',
  'General Trias': '4107',
  Imus: '4103',
  Indang: '4122',
  Kawit: '4104',
  Magallanes: '4113',
  Maragondon: '4112',
  Mendez: '4121',
  Naic: '4110',
  Noveleta: '4105',
  Rosario: '4106',
  Silang: '4118',
  Tagaytay: '4120',
  Tanza: '4108',
  Ternate: '4111',
  'Trece Martires': '4109',
};

const signupRequiredFields = ['firstName', 'lastName', 'birthday', 'email', 'contactNumber', 'municipality', 'barangay', 'password', 'confirmPassword'];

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

function PasswordVisibilityToggle({ visible, onPress }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'} accessibilityState={{ checked: visible }} onPress={onPress} style={{ alignItems: 'center', height: 34, justifyContent: 'center', width: 34 }}>
      <View style={{ alignItems: 'center', borderColor: '#555555', borderRadius: 12, borderWidth: 1.5, height: 15, justifyContent: 'center', width: 23 }}>
        <View style={{ backgroundColor: '#555555', borderRadius: 4, height: 7, width: 7 }} />
      </View>
      {!visible ? <View style={{ backgroundColor: '#555555', height: 2, position: 'absolute', transform: [{ rotate: '-45deg' }], width: 28 }} /> : null}
    </Pressable>
  );
}

/** @param {{ googleProfile?: boolean, initialRole?: string }} props */
export default function SignupProfileForm({ googleProfile = false, initialRole = 'Adopter' }) {
  const [role, setRole] = useState(initialRole === 'pet-lister' ? 'Pet Lister' : initialRole);
  const [fields, setFields] = useState(emptyProfile);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [birthdayPickerVisible, setBirthdayPickerVisible] = useState(false);
  const [pendingBirthday, setPendingBirthday] = useState(new Date());
  const pageScrollRef = useRef(null);
  const focusedField = useRef(null);
  const submitInProgress = useRef(false);
  const fieldRefs = useRef(/** @type {Record<string, any>} */ ({}));
  const agreement = useAgreement();
  const hasAccepted = agreement.accepted;
  const canSubmit = signupRequiredFields.every((key) => String(fields[key] || '').trim());
  const signupButtonColor = submitting ? '#2E7D32' : canSubmit ? '#FAA464' : '#D0D0D0';
  const passwordStrength = fields.password.length === 0
    ? null
    : fields.password.length < 8
      ? { label: 'Weak', color: '#D9534F' }
      : /[A-Za-z]/.test(fields.password) && /\d/.test(fields.password)
        ? { label: 'Strong', color: '#388E3C' }
        : { label: 'Fair', color: '#D6A000' };
  const confirmPasswordStatus = fields.confirmPassword.length === 0
    ? null
    : fields.confirmPassword === fields.password
      ? { label: 'Passwords match', color: '#388E3C' }
      : { label: 'Passwords do not match', color: '#D9534F' };

  function updateField(name, value) {
    setFields((current) => ({ ...current, [name]: value }));
    setError('');
  }

  function inputStyleFor(name) {
    const missing = submitAttempted && !String(fields[name] || '').trim();
    const invalidEmail = name === 'email' && submitAttempted && fields.email && !/^\S+@\S+\.\S+$/.test(fields.email.trim());
    return [signupFieldInputStyle, (missing || invalidEmail) ? signupFieldErrorStyle : null];
  }

  function scrollToField(name, offset = 48) {
    const field = fieldRefs.current[name];
    const scrollView = pageScrollRef.current;
    if (!field?.measureLayout || !scrollView?.scrollTo) return;
    field.measureLayout(
      scrollView,
      (_x, y) => scrollView.scrollTo({ y: Math.max(0, y - offset), animated: true }),
      () => {},
    );
  }

  function focusField(name) {
    focusedField.current = name;
    requestAnimationFrame(() => scrollToField(name, 150));
  }

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
      const name = focusedField.current;
      if (name) requestAnimationFrame(() => {
        const field = fieldRefs.current[name];
        const scrollView = pageScrollRef.current;
        if (!field?.measureLayout || !scrollView?.scrollTo) return;
        field.measureLayout(
          scrollView,
          (_x, y) => scrollView.scrollTo({ y: Math.max(0, y - 150), animated: true }),
          () => {},
        );
      });
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
      focusedField.current = null;
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  function selectMunicipality(value) {
    setError('');
    setFields((current) => ({ ...current, municipality: value, barangay: '', zipCode: '' }));
  }

  function selectBarangay(value) {
    setError('');
    setFields((current) => ({
      ...current,
      barangay: value,
      zipCode: zipCodeByMunicipality[current.municipality] || '',
    }));
  }

  function openBirthdayPicker() {
    const initialDate = parseBirthday(fields.birthday) || new Date();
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

  async function submit() {
    if (submitInProgress.current) return;

    setError('');
    const required = ['firstName', 'lastName', 'birthday', 'contactNumber', 'municipality', 'barangay'];
    if (!googleProfile) required.push('email', 'password', 'confirmPassword');
    const firstMissing = required.find((key) => !String(fields[key] || '').trim());
    if (firstMissing) {
      if (!googleProfile) {
        setSubmitAttempted(true);
        requestAnimationFrame(() => scrollToField(firstMissing));
      }
      setError('Complete all required fields.');
      return;
    }
    if (!googleProfile && !/^\S+@\S+\.\S+$/.test(fields.email.trim())) {
      setSubmitAttempted(true);
      requestAnimationFrame(() => scrollToField('email'));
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
    if (googleProfile) {
      agreement.setAccepted(false);
      router.replace({ pathname: '/verification', params: { role: roleValue } });
      return;
    }

    submitInProgress.current = true;
    setSubmitting(true);
    const middleInitial = fields.middleInitial.trim().replace(/\.$/, '');
    const profile = {
      full_name: [fields.firstName.trim(), middleInitial ? `${middleInitial}.` : '', fields.lastName.trim()].filter(Boolean).join(' '),
      phone: fields.contactNumber.trim(),
      municipality: fields.municipality.trim(),
      barangay: fields.barangay.trim(),
      house: fields.houseBuildingNumber.trim() || null,
      street: fields.streetName.trim() || null,
      subdivision: fields.subdivisionVillage.trim() || null,
      zipcode: fields.zipCode.trim() || null,
    };

    try {
      const result = await signUpWithEmail({ email: fields.email, password: fields.password, profile });
      agreement.setAccepted(false);
      if (result.needsEmailConfirmation) {
        router.replace({ pathname: '/verify-email', params: { email: fields.email.trim(), role: roleValue } });
      } else if (roleValue === 'pet-lister') {
        router.replace({ pathname: '/verification', params: { role: roleValue } });
      } else {
        setSuccessVisible(true);
      }
    } catch (signupError) {
      setError(getEmailAuthErrorMessage(signupError));
    } finally {
      submitInProgress.current = false;
      setSubmitting(false);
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
          <Field autoCapitalize="words" label="City/Municipality (Cavite)" placeholder="Select municipality" value={fields.municipality} onChangeText={(value) => updateField('municipality', value)} />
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
    <Page scrollRef={pageScrollRef} style={{ backgroundColor: '#F2F2F2' }} contentStyle={{ flexGrow: 1, paddingTop: 0, paddingBottom: keyboardVisible ? 320 : 20, rowGap: 0 }}>
      <TopBar title="" back />
      <Image accessibilityLabel="FURever Home" accessibilityIgnoresInvertColors resizeMode="contain" source={require('../../assets/Component assets/logo text.png')} style={{ alignSelf: 'center', height: 86, width: 178 }} />

      <View style={{ height: 128, marginTop: 12, position: 'relative' }}>
        <View style={{ backgroundImage: 'radial-gradient(ellipse, rgba(255,145,45,0.98) 0%, rgba(250,150,75,0.78) 35%, rgba(250,164,100,0.12) 58%, rgba(250,164,100,0) 70%)', bottom: 0, height: 238.57, left: -64, position: 'absolute', right: -64, transform: [{ scaleX: 1.177 }, { translateY: 90.598 }] }} />
        <Image accessibilityLabel="Dog peeking over the sign-up form" accessibilityIgnoresInvertColors resizeMode="contain" source={require('../../assets/Component assets/dogOverlay.png')} style={{ bottom: -10.5, height: 92, left: '50%', position: 'absolute', transform: [{ translateX: -90 }], width: 180, zIndex: 2 }} />
      </View>

      <View style={{ backgroundColor: '#F8F8F8', borderTopLeftRadius: 50, borderTopRightRadius: 50, flexGrow: 1, marginHorizontal: -24, marginTop: -10, overflow: 'visible', paddingBottom: 22, paddingHorizontal: 20, paddingTop: 12, position: 'relative' }}>
        <Text style={{ color: '#FF7043', fontFamily: fontFamilies.bold, fontSize: 29, marginBottom: 12.222, textAlign: 'center' }}>Sign Up</Text>
        <Image accessibilityLabel="Paw decoration" accessibilityIgnoresInvertColors pointerEvents="none" resizeMode="contain" source={require('../../assets/Component assets/paws left.png')} style={{ height: 48.96, left: -2, position: 'absolute', top: 104.48, width: 48.96, zIndex: 2 }} />
        <Image accessibilityLabel="Paw decoration" accessibilityIgnoresInvertColors pointerEvents="none" resizeMode="contain" source={require('../../assets/Component assets/paws right.png')} style={{ height: 48, position: 'absolute', right: -2, top: 107.52, width: 48, zIndex: 2 }} />
        <Image accessibilityLabel="Paw decoration" accessibilityIgnoresInvertColors pointerEvents="none" resizeMode="contain" source={require('../../assets/Component assets/paws left.png')} style={{ height: 48.96, left: -2, position: 'absolute', top: 337.48, width: 48.96, zIndex: 2 }} />
        <Image accessibilityLabel="Paw decoration" accessibilityIgnoresInvertColors pointerEvents="none" resizeMode="contain" source={require('../../assets/Component assets/paws right.png')} style={{ height: 48, position: 'absolute', right: -2, top: 342.52, width: 48, zIndex: 2 }} />
        <Image accessibilityLabel="Paw decoration" accessibilityIgnoresInvertColors pointerEvents="none" resizeMode="contain" source={require('../../assets/Component assets/paws left.png')} style={{ height: 48.96, left: -2, position: 'absolute', top: 587, width: 48.96, zIndex: 2 }} />
        <Image accessibilityLabel="Paw decoration" accessibilityIgnoresInvertColors pointerEvents="none" resizeMode="contain" source={require('../../assets/Component assets/paws right.png')} style={{ height: 48, position: 'absolute', right: -2, top: 587, width: 48, zIndex: 2 }} />

        <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 }}>
          <Text style={[styles.fieldLabel, { flexShrink: 0, transform: [{ translateY: 2 }] }]}>I am signing up as</Text>
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8, marginLeft: 8 }}>
            {['Adopter', 'Pet Lister'].map((option) => {
              const selected = role === option;
              return (
                <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={() => setRole(option)} style={{ alignItems: 'center', flexDirection: 'row', gap: 4 }}>
                  <View style={{ alignItems: 'center', borderColor: '#FF7043', borderRadius: 9.45, borderWidth: 1.5, height: 18.9, justifyContent: 'center', width: 18.9 }}>
                    {selected ? <View style={{ backgroundColor: '#FF7043', borderRadius: 5.25, height: 10.5, width: 10.5 }} /> : null}
                  </View>
                  <Text style={[styles.fieldLabel, { transform: [{ translateY: 2 }] }]}>{option}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Text style={[styles.fieldLabel, { fontSize: 14, marginBottom: 7, marginTop: 7, textAlign: 'center', transform: [{ translateY: 16 }] }]}>Fill in your details</Text>

        <Card style={{ backgroundColor: 'transparent', borderColor: 'transparent', borderRadius: 0, borderWidth: 0, gap: 11, marginTop: '10%', padding: 0 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View collapsable={false} ref={(node) => { fieldRefs.current.firstName = node; }} style={{ flex: 1 }}><Field inputStyle={inputStyleFor('firstName')} autoCapitalize="words" autoComplete="off" importantForAutofill="no" label="First name" placeholder="First name" value={fields.firstName} onChangeText={(value) => updateField('firstName', value)} /></View>
            <View style={{ width: 70 }}><Field inputStyle={signupFieldInputStyle} autoCapitalize="characters" label="M.I." placeholder="M.I." value={fields.middleInitial} onChangeText={(value) => updateField('middleInitial', value)} /></View>
          </View>
          <View collapsable={false} ref={(node) => { fieldRefs.current.lastName = node; }} style={{ marginBottom: 40 }}>
            <Field inputStyle={inputStyleFor('lastName')} autoCapitalize="words" autoComplete="off" importantForAutofill="no" label="Last name" placeholder="Last name" value={fields.lastName} onChangeText={(value) => updateField('lastName', value)} />
          </View>
          <View collapsable={false} ref={(node) => { fieldRefs.current.birthday = node; }} style={{ gap: 8 }}>
            <Text style={styles.fieldLabel}>Birthday</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Choose birthday" onPress={openBirthdayPicker} style={[inputStyleFor('birthday'), { alignItems: 'center', flexDirection: 'row', height: 36, justifyContent: 'space-between' }]}>
              <Text style={{ color: fields.birthday ? colors.ink : '#858B94', fontFamily: fontFamilies.regular, fontSize: 12 }}>{fields.birthday || 'MM / DD / YYYY'}</Text>
              <Text style={{ color: colors.deep, fontSize: 18 }}>▾</Text>
            </Pressable>
          </View>
          <View collapsable={false} ref={(node) => { fieldRefs.current.contactNumber = node; }} style={{ marginBottom: 47 }}>
            <Field inputStyle={inputStyleFor('contactNumber')} autoComplete="tel" keyboardType="phone-pad" label="Contact number" placeholder="Contact number" value={fields.contactNumber} onChangeText={(value) => updateField('contactNumber', value)} />
          </View>
          <View collapsable={false} ref={(node) => { fieldRefs.current.municipality = node; }}>
            <SignupDropdownField inputStyle={inputStyleFor('municipality')} label="City/Municipality (Cavite)" placeholder="Select municipality" value={fields.municipality} options={caviteMunicipalities} onSelect={selectMunicipality} />
          </View>
          <View collapsable={false} ref={(node) => { fieldRefs.current.barangay = node; }}>
            <SignupDropdownField inputStyle={inputStyleFor('barangay')} label="Barangay" placeholder={fields.municipality ? 'Select barangay' : 'Select a municipality first'} value={fields.barangay} options={barangaysByMunicipality[fields.municipality] || []} onSelect={selectBarangay} disabled={!fields.municipality} allowCustom />
          </View>
          <Field inputStyle={signupFieldInputStyle} label="House/Building Number (if applicable)" placeholder="House or building number" value={fields.houseBuildingNumber} onChangeText={(value) => updateField('houseBuildingNumber', value)} />
          <Field inputStyle={signupFieldInputStyle} label="Street Name (optional)" placeholder="Street name" value={fields.streetName} onChangeText={(value) => updateField('streetName', value)} />
          <Field inputStyle={signupFieldInputStyle} label="Subdivision/Village (optional)" placeholder="Subdivision or village" value={fields.subdivisionVillage} onChangeText={(value) => updateField('subdivisionVillage', value)} />
          <Field inputStyle={signupFieldInputStyle} keyboardType="number-pad" label="ZIP Code (optional)" placeholder="Auto-filled after selecting barangay" value={fields.zipCode} onChangeText={(value) => updateField('zipCode', value)} />
          <View collapsable={false} ref={(node) => { fieldRefs.current.email = node; }}>
            <Field inputStyle={inputStyleFor('email')} autoCapitalize="none" autoComplete="off" importantForAutofill="no" keyboardType="email-address" label="Email" placeholder="you@example.com" value={fields.email} onChangeText={(value) => updateField('email', value)} />
          </View>
          <View collapsable={false} ref={(node) => { fieldRefs.current.password = node; }}>
            <Field inputStyle={inputStyleFor('password')} autoComplete="new-password" label="Password" labelRight={passwordStrength ? <View style={{ alignItems: 'center', flexDirection: 'row', gap: 4 }}><View style={{ backgroundColor: passwordStrength.color, borderRadius: 4, height: 8, width: 8 }} /><Text style={{ color: passwordStrength.color, fontFamily: fontFamilies.semibold, fontSize: 10 }}>{passwordStrength.label}</Text></View> : <Text style={{ color: '#858B94', fontFamily: fontFamilies.regular, fontSize: 12 }}>At least 8 alphanumeric characters.</Text>} rightAccessory={<PasswordVisibilityToggle visible={showPassword} onPress={() => setShowPassword((visible) => !visible)} />} onFocus={() => focusField('password')} placeholder="Create a password" value={fields.password} onChangeText={(value) => updateField('password', value)} secureTextEntry={!showPassword} />
          </View>
          <View collapsable={false} ref={(node) => { fieldRefs.current.confirmPassword = node; }}>
            <Field inputStyle={inputStyleFor('confirmPassword')} autoComplete="new-password" label="Confirm password" labelRight={confirmPasswordStatus ? <Text style={{ color: confirmPasswordStatus.color, fontFamily: fontFamilies.semibold, fontSize: 10 }}>{confirmPasswordStatus.label}</Text> : null} rightAccessory={<PasswordVisibilityToggle visible={showConfirmPassword} onPress={() => setShowConfirmPassword((visible) => !visible)} />} onFocus={() => focusField('confirmPassword')} placeholder="Confirm password" value={fields.confirmPassword} onChangeText={(value) => updateField('confirmPassword', value)} secureTextEntry={!showConfirmPassword} />
          </View>
          {error ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontFamily: fontFamilies.regular, fontSize: 12 }}>{error}</Text> : null}
          <View style={{ alignItems: 'center', marginTop: 17 }}>
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: submitting, busy: submitting }} accessibilityHint={canSubmit ? 'Submit your signup details.' : 'Tap to find the required fields that are missing.'} disabled={submitting} onPress={submit} style={{ alignItems: 'center', backgroundColor: signupButtonColor, borderColor: signupButtonColor, borderRadius: 28, borderWidth: 1, elevation: canSubmit || submitting ? 3 : 0, height: 50, justifyContent: 'center', shadowColor: '#000000', shadowOffset: { height: 2, width: 0 }, shadowOpacity: canSubmit || submitting ? 0.18 : 0, shadowRadius: 3, width: 170 }}>
              <Text style={{ color: canSubmit || submitting ? '#FFFFFF' : '#666666', fontFamily: fontFamilies.semibold, fontSize: submitting ? 16 : 18 }}>{submitting ? 'Creating account…' : 'Sign Up'}</Text>
            </Pressable>
          </View>
        </Card>
      </View>
      <SuccessNotification
        visible={successVisible}
        title="Sign in"
        onClose={() => setSuccessVisible(false)}
        onGoHome={() => router.replace('/adopter')}
      />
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

const signupFieldInputStyle = {
  backgroundColor: '#FFFFFF',
  borderColor: '#A6A6A6',
  borderRadius: 3,
  borderWidth: 1,
  fontSize: 12,
  minHeight: 36,
  paddingHorizontal: 9,
};

const signupFieldErrorStyle = {
  borderColor: '#C62828',
  borderWidth: 2,
};

/** @type {import('react-native').ViewStyle} */
