import '../../global.css';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useFonts } from 'expo-font';
import { Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import { NavigationBar } from 'expo-navigation-bar';
import { Stack } from 'expo-router';
import { AgreementProvider } from '../context/AgreementContext';
import { SharedWorkflowProvider } from '../context/SharedWorkflowContext';
import StartupVideoSplash from '../components/StartupVideoSplash';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  useEffect(() => {
    if (Platform.OS === 'android') {
      NavigationBar.setHidden(true);
    }
  }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <AgreementProvider>
      <SharedWorkflowProvider>
        <Stack id="root-stack" screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FAFAF7' } }} />
        <StartupVideoSplash />
      </SharedWorkflowProvider>
    </AgreementProvider>
  );
}
