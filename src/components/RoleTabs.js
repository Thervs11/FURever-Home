import { Tabs } from 'expo-router';
import { colors } from './ui';

const tabStyle = {
  headerShown: false,
  tabBarActiveTintColor: colors.deep,
  tabBarInactiveTintColor: '#707782',
  tabBarLabelStyle: { fontSize: 10, fontWeight: /** @type {'600'} */ ('600'), marginBottom: 3 },
  tabBarStyle: { backgroundColor: '#FFFFFF', borderTopColor: colors.line, height: 62, paddingTop: 7 },
};

export function AdopterTabs() {
  return <Tabs id="adopter-tabs" screenOptions={tabStyle}>
    <Tabs.Screen name="index" options={{ title: 'Home' }} />
    <Tabs.Screen name="map" options={{ title: 'Map' }} />
    <Tabs.Screen name="favorites" options={{ title: 'Favorites' }} />
    <Tabs.Screen name="messages" options={{ title: 'Messages' }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
  </Tabs>;
}

export function PetListerTabs() {
  return <Tabs id="pet-lister-tabs" screenOptions={tabStyle}>
    <Tabs.Screen name="index" options={{ title: 'Dashboard' }} />
    <Tabs.Screen name="listings" options={{ title: 'My listings' }} />
    <Tabs.Screen name="add-pet" options={{ title: 'Add pet' }} />
    <Tabs.Screen name="messages" options={{ title: 'Messages' }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
  </Tabs>;
}

export function AdministratorTabs() {
  return <Tabs id="administrator-tabs" screenOptions={tabStyle}>
    <Tabs.Screen name="index" options={{ title: 'Overview' }} />
    <Tabs.Screen name="users" options={{ title: 'Users' }} />
    <Tabs.Screen name="verify" options={{ title: 'Verify' }} />
    <Tabs.Screen name="listings" options={{ title: 'Listings' }} />
    <Tabs.Screen name="more" options={{ title: 'More' }} />
  </Tabs>;
}

export function ManagerTabs() {
  return <Tabs id="manager-tabs" screenOptions={tabStyle}>
    <Tabs.Screen name="index" options={{ title: 'Overview' }} />
    <Tabs.Screen name="adoptions" options={{ title: 'Adoptions' }} />
    <Tabs.Screen name="meetups" options={{ title: 'Meetups' }} />
    <Tabs.Screen name="listings" options={{ title: 'Listings' }} />
    <Tabs.Screen name="more" options={{ title: 'More' }} />
  </Tabs>;
}
