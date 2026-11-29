import { Stack } from 'expo-router';

export default function ManagerLayout() {
  return <Stack id="manager-stack" screenOptions={{ headerShown: false }}><Stack.Screen name="(tabs)" /><Stack.Screen name="[screen]" /></Stack>;
}
