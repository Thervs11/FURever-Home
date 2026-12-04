import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors, fontFamilies } from '../../../components/ui';

export default function AdopterTabs() {
  return <Tabs id="adopter-tabs" screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: colors.deep,
    tabBarInactiveTintColor: colors.muted,
    tabBarLabelStyle: { fontFamily: fontFamilies.semibold, fontSize: 10, marginBottom: 3 },
    tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line, height: 64, paddingTop: 6 },
  }}>
    <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 21 }}>⌂</Text> }} />
    <Tabs.Screen name="map" options={{ title: 'Map', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 21 }}>⌖</Text> }} />
    <Tabs.Screen name="favorites" options={{ title: 'Favorites', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 21 }}>♡</Text> }} />
    <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 19 }}>▤</Text> }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color, focused }) => <Text style={{ color: focused ? colors.deep : color, fontSize: 20 }}>○</Text> }} />
  </Tabs>;
}
