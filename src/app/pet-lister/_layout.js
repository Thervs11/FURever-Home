import { Stack } from 'expo-router';
import { ListerProvider } from '../../context/ListerContext';

export default function PetListerLayout() {
  return <ListerProvider><Stack id="pet-lister-stack" screenOptions={{ headerShown: false }}><Stack.Screen name="(tabs)" /><Stack.Screen name="[screen]" /></Stack></ListerProvider>;
}
