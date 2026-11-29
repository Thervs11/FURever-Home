import { useLocalSearchParams } from 'expo-router';
import WorkflowPage from '../../components/WorkflowPage';

export default function PetListerWorkflowRoute() {
  const { screen } = useLocalSearchParams();
  return <WorkflowPage role="pet-lister" screen={Array.isArray(screen) ? screen[0] : screen || 'details'} />;
}
