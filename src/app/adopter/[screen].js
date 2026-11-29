import { useLocalSearchParams } from 'expo-router';
import WorkflowPage from '../../components/WorkflowPage';

export default function AdopterWorkflowRoute() {
  const { screen } = useLocalSearchParams();
  return <WorkflowPage role="adopter" screen={Array.isArray(screen) ? screen[0] : screen || 'details'} />;
}
