import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors, fontFamilies } from '../../../components/ui';

export default function ManagerTabs() {
  const common = { headerShown: false, tabBarActiveTintColor: colors.deep, tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { fontFamily: fontFamilies.semibold, fontSize: 10, marginBottom: 3 }, tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line, height: 64, paddingTop: 6 } };
  return <Tabs id="manager-tabs" screenOptions={common}>
    <Tabs.Screen name="index" options={{ title: 'Overview', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 20 }}>⌂</Text> }} />
    <Tabs.Screen name="adoptions" options={{ title: 'Adoptions', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 19 }}>↗</Text> }} />
    <Tabs.Screen name="meetups" options={{ title: 'Meetups', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 19 }}>⌖</Text> }} />
    <Tabs.Screen name="listings" options={{ title: 'Listings', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 19 }}>▤</Text> }} />
    <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 20 }}>•••</Text> }} />
  </Tabs>;
}
