import { Stack } from 'expo-router';

export default function AdministratorLayout() {
  return <Stack id="administrator-stack" screenOptions={{ headerShown: false }}><Stack.Screen name="(tabs)" /><Stack.Screen name="[screen]" /></Stack>;
}
