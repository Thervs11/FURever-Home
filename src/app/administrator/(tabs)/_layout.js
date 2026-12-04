import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useAdmin } from '../../../context/AdminContext';
import { colors, fontFamilies } from '../../../components/ui';

export default function AdministratorTabs() {
  const { verifications } = useAdmin();
  const pending = verifications.filter((item) => item.status === 'Pending').length;
  const common = { headerShown: false, tabBarActiveTintColor: colors.deep, tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { fontFamily: fontFamilies.semibold, fontSize: 10, marginBottom: 3 }, tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line, height: 64, paddingTop: 6 } };
  return <Tabs id="administrator-tabs" screenOptions={common}>
    <Tabs.Screen name="index" options={{ title: 'Overview', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 20 }}>⌂</Text> }} />
    <Tabs.Screen name="users" options={{ title: 'Users', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 19 }}>◎</Text> }} />
    <Tabs.Screen name="verify" options={{ title: 'Verify', tabBarBadge: pending || undefined, tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 19 }}>✓</Text> }} />
    <Tabs.Screen name="listings" options={{ title: 'Listings', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 19 }}>▤</Text> }} />
    <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 20 }}>•••</Text> }} />
  </Tabs>;
}
