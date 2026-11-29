import { Stack } from 'expo-router';

export default function AdopterLayout() {
  return <Stack id="adopter-stack" screenOptions={{ headerShown: false }}><Stack.Screen name="(tabs)" /><Stack.Screen name="[screen]" /></Stack>;
}
