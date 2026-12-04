import { useEffect } from 'react';
import { Stack, router, usePathname } from 'expo-router';
import { AdopterProvider, useAdopter } from '../../context/AdopterContext';

function AdopterStack() {
  const pathname = usePathname();
  const { introComplete } = useAdopter();

  useEffect(() => {
    if (!introComplete && pathname.startsWith('/adopter') && !pathname.endsWith('/before-you-adopt')) {
      router.replace('/adopter/before-you-adopt');
    }
  }, [introComplete, pathname]);

  return <Stack id="adopter-stack" screenOptions={{ headerShown: false }}>
    <Stack.Screen name="(tabs)" />
    <Stack.Screen name="[screen]" />
  </Stack>;
}

export default function AdopterLayout() {
  return <AdopterProvider><AdopterStack /></AdopterProvider>;
}
