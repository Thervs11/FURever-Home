import { useLocalSearchParams } from 'expo-router';
import SignupProfileForm from '../components/SignupProfileForm';

export default function CompleteProfileScreen() {
  const { role } = useLocalSearchParams();
  return <SignupProfileForm googleProfile initialRole={Array.isArray(role) ? role[0] : role} />;
}
