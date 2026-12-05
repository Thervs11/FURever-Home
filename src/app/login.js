import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Page, colors, fontFamilies } from '../components/ui';
import SuccessNotification from '../components/SuccessNotification';

export default function LoginScreen() {
  const { height } = useWindowDimensions();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [successVisible, setSuccessVisible] = useState(false);
  const canLogin = Boolean(username.trim() && password);

  function submit() {
    const nextUsernameError = username.trim() ? '' : 'Username is required.';
    const nextPasswordError = password ? '' : 'Password is required.';
    setUsernameError(nextUsernameError);
    setPasswordError(nextPasswordError);
    if (nextUsernameError || nextPasswordError) {
      return;
    }
    // Authentication is still a prototype placeholder.
    setSuccessVisible(true);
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
        <View style={{ gap: 4 }}>
          <TextInput
            accessibilityLabel="Username"
            autoCapitalize="none"
            autoComplete="username"
            autoCorrect={false}
            onChangeText={(value) => { setUsername(value); setUsernameError(''); }}
            placeholder="Username"
            placeholderTextColor="#222222"
            returnKeyType="next"
            style={[inputStyle, usernameError ? { borderColor: colors.danger, borderWidth: 1.5 } : null]}
            value={username}
          />
          {usernameError ? <Text accessibilityRole="alert" style={fieldErrorStyle}>{usernameError}</Text> : null}
        </View>
        <View style={{ position: 'relative' }}>
          <View style={{ gap: 4 }}>
            <TextInput
              accessibilityLabel="Password"
              autoCapitalize="none"
              autoComplete="current-password"
              onChangeText={(value) => { setPassword(value); setPasswordError(''); }}
              placeholder="Password"
              placeholderTextColor="#222222"
              returnKeyType="done"
              secureTextEntry={!showPassword}
              style={[inputStyle, { paddingRight: 58 }, passwordError ? { borderColor: colors.danger, borderWidth: 1.5 } : null]}
              value={password}
            />
            {passwordError ? <Text accessibilityRole="alert" style={fieldErrorStyle}>{passwordError}</Text> : null}
          </View>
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

      <View style={{ alignItems: 'center', gap: 16, marginTop: 4, transform: [{ translateY: height * 0.05 }] }}>
        <Pressable accessibilityRole="button" accessibilityHint="Enter your username and password to enable Login." onPress={submit} style={[primaryButtonStyle, !canLogin && disabledLoginButtonStyle]}>
          <Text style={[primaryButtonText, !canLogin && disabledLoginButtonTextStyle]}>Login</Text>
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
      <SuccessNotification visible={successVisible} title="Login" onClose={() => setSuccessVisible(false)} onGoHome={() => router.replace('/adopter')} />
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

const disabledLoginButtonStyle = {
  backgroundColor: '#BDBDBD',
  elevation: 0,
  shadowOpacity: 0,
};

const disabledLoginButtonTextStyle = {
  color: '#F5F5F5',
};

const fieldErrorStyle = {
  color: colors.danger,
  fontFamily: fontFamilies.regular,
  fontSize: 11,
  marginLeft: 22,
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
