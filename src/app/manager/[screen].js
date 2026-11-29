import { useLocalSearchParams } from 'expo-router';
import WorkflowPage from '../../components/WorkflowPage';

export default function ManagerWorkflowRoute() {
  const { screen } = useLocalSearchParams();
  return <WorkflowPage role="manager" screen={Array.isArray(screen) ? screen[0] : screen || 'details'} />;
}
