import { Stack } from 'expo-router';
import { ManagerProvider } from '../../context/ManagerContext';

export default function ManagerLayout() {
  return <ManagerProvider><Stack id="manager-stack" screenOptions={{ headerShown: false }}><Stack.Screen name="(tabs)" /><Stack.Screen name="[screen]" /></Stack></ManagerProvider>;
}
