import { useLocalSearchParams } from 'expo-router';
import WorkflowPage from '../../components/WorkflowPage';

export default function AdministratorWorkflowRoute() {
  const { screen } = useLocalSearchParams();
  return <WorkflowPage role="administrator" screen={Array.isArray(screen) ? screen[0] : screen || 'details'} />;
}
