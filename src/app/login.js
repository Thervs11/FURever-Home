import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Page, colors, fontFamilies } from '../components/ui';

export default function LoginScreen() {
  const { height } = useWindowDimensions();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');

  function submit() {
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }
    setError('');
    // Authentication is still a prototype placeholder.
    router.replace('/adopter');
  }

  return (
    <Page
      style={{ backgroundColor: '#F2F2F2' }}
      contentStyle={{ paddingTop: 0, paddingBottom: 20, rowGap: 12 }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => router.back()}
        style={{ alignItems: 'center', alignSelf: 'flex-start', height: 38, justifyContent: 'center', transform: [{ scale: 1.1025 }], width: 38 }}
      >
        <Text style={{ color: '#777777', fontSize: 32, lineHeight: 36 }}>‹</Text>
      </Pressable>

      <Image
        accessibilityLabel="FURever Home"
        accessibilityIgnoresInvertColors
        resizeMode="contain"
        source={require('../../assets/Component assets/logo text.png')}
        style={{ alignSelf: 'center', height: 116, width: 230 }}
      />

      <View style={{ gap: 16, marginTop: 88, position: 'relative', transform: [{ translateY: height * 0.07 }] }}>
        <Image
          accessibilityLabel="Sleeping cat"
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          source={require('../../assets/Component assets/catOverlay.png')}
          style={{ height: 98, left: '50%', position: 'absolute', top: -84, transform: [{ translateX: -155 }], width: 310, zIndex: 2 }}
        />
        <TextInput
          accessibilityLabel="User Name"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          onChangeText={setEmail}
          placeholder="User Name"
          placeholderTextColor="#222222"
          returnKeyType="next"
          style={inputStyle}
          value={email}
        />
        <View style={{ position: 'relative' }}>
          <TextInput
            accessibilityLabel="Password"
            autoCapitalize="none"
            autoComplete="current-password"
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor="#222222"
            returnKeyType="done"
            secureTextEntry={!showPassword}
            style={[inputStyle, { paddingRight: 58 }]}
            value={password}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            accessibilityState={{ checked: showPassword }}
            onPress={() => setShowPassword((visible) => !visible)}
            style={{ alignItems: 'center', height: 54, justifyContent: 'center', position: 'absolute', right: 12, top: 0, width: 36 }}
          >
            <View style={{ alignItems: 'center', borderColor: '#555555', borderRadius: 12, borderWidth: 1.5, height: 15, justifyContent: 'center', width: 23 }}>
              <View style={{ backgroundColor: '#555555', borderRadius: 4, height: 7, width: 7 }} />
            </View>
            {!showPassword ? <View style={{ backgroundColor: '#555555', height: 2, position: 'absolute', transform: [{ rotate: '-45deg' }], width: 28 }} /> : null}
          </Pressable>
        </View>
      </View>

      <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, transform: [{ translateY: height * 0.06 }] }}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: remember }}
          onPress={() => setRemember((value) => !value)}
          style={{ alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: 44 }}
        >
          <View style={{ alignItems: 'center', borderColor: '#FF7043', borderRadius: 14, borderWidth: 2, height: 28, justifyContent: 'center', width: 28 }}>
            {remember ? <View style={{ backgroundColor: '#FF7043', borderRadius: 8, height: 16, width: 16 }} /> : null}
          </View>
          <Text style={smallText}>Remember me</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/forgot-password')} style={{ justifyContent: 'center', minHeight: 44 }}>
          <Text style={smallText}>Forgot Password?</Text>
        </Pressable>
      </View>

      {error ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontFamily: fontFamilies.regular, fontSize: 12, textAlign: 'center', transform: [{ translateY: height * 0.06 }] }}>{error}</Text> : null}

      <View style={{ alignItems: 'center', gap: 16, marginTop: 4, transform: [{ translateY: height * 0.05 }] }}>
        <Pressable accessibilityRole="button" onPress={submit} style={primaryButtonStyle}>
          <Text style={primaryButtonText}>Login</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/signup')} style={secondaryButtonStyle}>
          <Text style={secondaryButtonText}>Sign in</Text>
        </Pressable>
      </View>

      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10, marginTop: 2, transform: [{ translateY: height * 0.12 }] }}>
        <View style={{ backgroundColor: '#FF7043', flex: 1, height: 2 }} />
        <Text style={{ color: '#FF7043', fontFamily: fontFamilies.semibold, fontSize: 13 }}>Or Sign in With</Text>
        <View style={{ backgroundColor: '#FF7043', flex: 1, height: 2 }} />
      </View>

      <View accessibilityLabel="Google sign-in option" style={{ alignItems: 'center', flexDirection: 'row', gap: 20, justifyContent: 'center', transform: [{ translateY: height * 0.12 }] }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Continue with Google" onPress={() => router.replace('/adopter')} style={{ alignItems: 'center', borderColor: '#FAA464', borderRadius: 18, borderWidth: 2, height: 36, justifyContent: 'center', width: 36 }}>
          <Text style={{ color: '#FAA464', fontFamily: fontFamilies.bold, fontSize: 30, lineHeight: 32, transform: [{ scale: 1.03 }] }}>G</Text>
        </Pressable>
      </View>
    </Page>
  );
}

const inputStyle = {
  backgroundColor: '#D9D9D9',
  borderColor: '#D9D9D9',
  borderRadius: 28,
  borderWidth: 1,
  color: '#222222',
  elevation: 3,
  fontFamily: fontFamilies.regular,
  fontSize: 14,
  height: 54,
  paddingHorizontal: 22,
  shadowColor: '#000000',
  shadowOffset: { height: 3, width: 0 },
  shadowOpacity: 0.22,
  shadowRadius: 3,
};

const primaryButtonStyle = StyleSheet.create({
  button: {
  alignItems: 'center',
  backgroundColor: '#FAA464',
  borderRadius: 28,
  elevation: 3,
  height: 50,
  justifyContent: 'center',
  shadowColor: '#000000',
  shadowOffset: { height: 2, width: 0 },
  shadowOpacity: 0.18,
  shadowRadius: 3,
    width: 170,
  },
}).button;

const primaryButtonText = {
  color: colors.white,
  fontFamily: fontFamilies.semibold,
  fontSize: 18,
};

const secondaryButtonStyle = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: '#F2F2F2',
    borderColor: '#FAA464',
    borderRadius: 28,
    borderWidth: 2,
    elevation: 3,
    height: 50,
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { height: 2, width: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
    width: 170,
  },
}).button;

const secondaryButtonText = {
  color: '#FAA464',
  fontFamily: fontFamilies.semibold,
  fontSize: 18,
};

const smallText = {
  color: '#222222',
  fontFamily: fontFamilies.regular,
  fontSize: 12,
};
