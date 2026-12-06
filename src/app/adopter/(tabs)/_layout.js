import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors, fontFamilies } from '../../../components/ui';

function TabIcon({ glyph, color, size = 20 }) {
  return <Text style={{ color, fontSize: size, lineHeight: size + 2 }}>{glyph}</Text>;
}

export default function AdopterTabs() {
  return <Tabs id="adopter-tabs" screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: colors.deep,
    tabBarInactiveTintColor: colors.muted,
    tabBarLabelStyle: { fontFamily: fontFamilies.semibold, fontSize: 10, marginBottom: 3 },
    tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line, height: 64, paddingTop: 6 },
  }}>
    <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => <TabIcon color={color} glyph="⌂" /> }} />
    <Tabs.Screen name="map" options={{ title: 'Map', tabBarIcon: ({ color }) => <TabIcon color={color} glyph="⌖" /> }} />
    <Tabs.Screen name="favorites" options={{ title: 'Favorites', tabBarIcon: ({ color }) => <TabIcon color={color} glyph="♥" /> }} />
    <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarIcon: ({ color }) => <TabIcon color={color} glyph="✉" /> }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color }) => <TabIcon color={color} glyph="○" /> }} />
  </Tabs>;
}
