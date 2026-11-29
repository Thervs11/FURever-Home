import { Stack } from 'expo-router';
import { AgreementProvider } from '../context/AgreementContext';

export default function RootLayout() {
  return (
    <AgreementProvider>
      <Stack id="root-stack" screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FAFAF7' } }} />
    </AgreementProvider>
  );
}
