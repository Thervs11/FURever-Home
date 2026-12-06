import AdopterScreens from '../../../components/AdopterScreens';
import { useLocalSearchParams } from 'expo-router';

export default function HomeRoute() {
  const { view } = useLocalSearchParams();
  return <AdopterScreens screen={view === 'pets' ? 'pets' : 'home'} />;
}
