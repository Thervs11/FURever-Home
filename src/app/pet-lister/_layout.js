import { Stack } from 'expo-router';

export default function PetListerLayout() {
  return <Stack id="pet-lister-stack" screenOptions={{ headerShown: false }}><Stack.Screen name="(tabs)" /><Stack.Screen name="[screen]" /></Stack>;
}
