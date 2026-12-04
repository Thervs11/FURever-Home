import { Stack } from 'expo-router';
import { AdminProvider } from '../../context/AdminContext';

export default function AdministratorLayout() {
  return <AdminProvider><Stack id="administrator-stack" screenOptions={{ headerShown: false }}><Stack.Screen name="(tabs)" /><Stack.Screen name="[screen]" /></Stack></AdminProvider>;
}
