import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Badge, Button, Card, Chips, EmptyState, Heading, Page, PetCard, PhotoPlaceholder, SectionTitle, colors, styles } from './ui';

const pets = [
  { name: 'Milo', species: 'Dog', details: '2 years · Male · Imus' },
  { name: 'Luna', species: 'Cat', details: '1 year · Female · Dasmariñas' },
  { name: 'Clover', species: 'Rabbit', details: '8 months · Female · Bacoor' },
];

const actions = {
  adopter: {
    home: [['Browse pets', '/adopter/pets'], ['My applications', '/adopter/applications'], ['Notifications', '/adopter/notifications']],
    map: [['View pet location', '/adopter/pet-location']],
    profile: [['My applications', '/adopter/applications'], ['ID verification', '/verification'], ['Edit profile', '/adopter/edit-profile'], ['Settings', '/adopter/settings']],
  },
  'pet-lister': {
    dashboard: [['My listings', '/pet-lister/listings'], ['Applications', '/pet-lister/applications'], ['Meetups', '/pet-lister/meetups']],
    listings: [['Add a pet', '/pet-lister/add-pet']],
    profile: [['ID verification', '/verification'], ['Edit profile', '/pet-lister/edit-profile'], ['Settings', '/pet-lister/settings']],
  },
  administrator: {
    overview: [['Users', '/administrator/users'], ['ID verification', '/administrator/verify'], ['Listing review', '/administrator/listings'], ['More tools', '/administrator/more']],
    more: [['Adoption monitoring', '/administrator/adoption-monitoring'], ['Reports and complaints', '/administrator/reports'], ['Analytics', '/administrator/analytics'], ['Audit logs', '/administrator/audit'], ['Create staff account', '/administrator/create-staff'], ['Profile and security', '/administrator/settings']],
  },
  manager: {
    overview: [['Adoptions', '/manager/adoptions'], ['Meetups', '/manager/meetups'], ['Listing monitor', '/manager/listings'], ['Operational issues', '/manager/issues']],
    more: [['Summaries and statistics', '/manager/summaries'], ['User activity', '/manager/activity'], ['Profile and security', '/manager/settings']],
  },
};

const roleCopy = {
  adopter: { name: 'Adopter', greeting: 'Welcome, Alex', location: 'Cavite · Philippines' },
  'pet-lister': { name: 'Pet Lister', greeting: 'Hello, Jordan', location: 'Your listing workspace' },
  administrator: { name: 'Administrator', greeting: 'Admin overview', location: 'System activity at a glance' },
  manager: { name: 'Manager', greeting: 'Hello, Taylor', location: 'Adoption operations' },
};

function Metric({ count, label, onPress }) {
  return <Pressable onPress={onPress} style={{ flex: 1 }}><Card style={{ minHeight: 80, justifyContent: 'center' }}><Text style={{ color: colors.ink, fontSize: 22, fontWeight: '700' }}>{count}</Text><Text style={styles.bodySmall}>{label}</Text></Card></Pressable>;
}

function ActionCards({ items = [] }) {
  return items.map(([label, path]) => <Pressable key={path} accessibilityRole="button" onPress={() => router.push(path)}><Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={styles.cardTitle}>{label}</Text><Text style={{ color: colors.deep, fontSize: 20 }}>›</Text></Card></Pressable>);
}

function PetRows({ onPetPress }) {
  return pets.map((pet) => <PetCard key={pet.name} {...pet} onPress={onPetPress} />);
}

function Dashboard({ role }) {
  const data = roleCopy[role];
  const roleActions = actions[role]?.[role === 'pet-lister' ? 'dashboard' : 'home'] || actions[role]?.overview || [];
  return (
    <>
      <Heading eyebrow={data.name} title={data.greeting} subtitle={data.location} />
      {role === 'adopter' ? <Card><Text style={styles.cardTitle}>Find your FURever Home</Text><Text style={styles.bodyText}>Browse pets and meet the companion that fits your home.</Text><Button label="Search pets" onPress={() => router.push('/adopter/pets')} /></Card> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Metric count={role === 'administrator' ? '24' : '3'} label={role === 'administrator' ? 'Users' : role === 'manager' ? 'Open tasks' : role === 'pet-lister' ? 'Active listings' : 'Pets nearby'} onPress={() => router.push(role === 'administrator' ? '/administrator/users' : role === 'manager' ? '/manager/issues' : role === 'pet-lister' ? '/pet-lister/listings' : '/adopter/pets')} />
        <Metric count={role === 'administrator' ? '6' : '2'} label={role === 'administrator' ? 'Pending IDs' : role === 'manager' ? 'Upcoming meetups' : role === 'pet-lister' ? 'Pending applications' : 'Applications'} onPress={() => router.push(role === 'administrator' ? '/administrator/verify' : role === 'manager' ? '/manager/meetups' : role === 'pet-lister' ? '/pet-lister/applications' : '/adopter/applications')} />
      </View>
      {role === 'adopter' ? <>
        <PhotoPlaceholder label="Banner image placeholder" style={{ minHeight: 112, backgroundColor: '#FFF0E2' }} />
        <SectionTitle title="Recently added" action="See all" onPress={() => router.push('/adopter/pets')} />
        <PetRows onPetPress={() => router.push('/adopter/pet-detail')} />
      </> : <>
        <SectionTitle title={role === 'administrator' ? 'Recent system activity' : role === 'manager' ? 'Upcoming meetups' : 'Recent activity'} />
        <Card><Text style={styles.bodyText}>{role === 'administrator' ? 'ID verification and listing review items are ready for review.' : role === 'manager' ? 'Two meetups need coordination this week.' : 'A new application and an upcoming meetup need your attention.'}</Text></Card>
      </>}
      <ActionCards items={roleActions} />
      {role !== 'administrator' && role !== 'manager' && role !== 'adopter' ? <ActionCards items={actions[role].listings} /> : null}
    </>
  );
}

function ListScreen({ role, page }) {
  const isAdmin = role === 'administrator';
  const isManager = role === 'manager';
  const isLister = role === 'pet-lister';
  const title = page === 'pets' ? 'Pets' : page === 'favorites' ? 'Favorite companions' : page === 'listings' ? 'My listings' : page === 'users' ? 'Users' : page === 'verify' ? 'ID verification' : page === 'adoptions' ? 'Adoptions' : page === 'meetups' ? 'Meetups' : isLister ? 'Applications' : 'Listings';
  const filters = page === 'pets' ? ['All', 'Dog', 'Cat', 'Rabbit', 'Bird', 'Other'] : page === 'listings' && isLister ? ['Under review', 'Active', 'Reserved', 'Adopted'] : page === 'verify' ? ['Pending', 'Approved', 'Rejected'] : page === 'meetups' ? ['Proposed', 'Scheduled', 'Done'] : page === 'applications' ? ['All', 'Pending', 'Approved', 'Rejected'] : ['All', 'Active', 'Needs review'];
  return <>
    <Heading title={title} subtitle={isAdmin ? 'Search and review account records.' : isManager ? 'Monitor progress and coordinate next steps.' : undefined} />
    {page === 'pets' || page === 'users' || page === 'listings' ? <Card><Text style={styles.bodySmall}>{page === 'pets' ? 'Search pets and filter by species, age, gender, and municipality.' : 'Search by name or email.'}</Text></Card> : null}
    <Chips items={filters} active={filters[0]} />
    {page === 'pets' || page === 'favorites' || (page === 'listings' && !isAdmin && !isManager) ? <PetRows onPetPress={() => router.push(isLister ? '/pet-lister/listing-detail' : '/adopter/pet-detail')} /> : null}
    {page === 'users' ? ['Alex Rivera · Adopter', 'Jordan Lee · Pet Lister', 'Morgan Cruz · Manager'].map((user) => <Card key={user}><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{user}</Text><Badge label="Active" tone="success" /></View><Text style={styles.bodySmall}>Verified profile · Joined recently</Text><Button label="View user" variant="outline" onPress={() => router.push('/administrator/user-detail')} /></Card>) : null}
    {page === 'verify' ? ['Alex Rivera · Adopter', 'Jordan Lee · Pet Lister'].map((user) => <Card key={user}><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{user}</Text><Badge label="Pending" /></View><Text style={styles.bodySmall}>ID submitted · Photos visible only to administrators.</Text><Button label="Review ID" variant="outline" onPress={() => router.push('/administrator/id-review')} /></Card>) : null}
    {page === 'applications' ? ['Milo · Alex Rivera', 'Luna · Sam Morgan'].map((row) => <Card key={row}><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{row}</Text><Badge label="Pending" /></View><Text style={styles.bodySmall}>Applicant verification status is shown before a decision.</Text><Button label="Review application" variant="outline" onPress={() => router.push('/pet-lister/application-review')} /></Card>) : null}
    {page === 'adoptions' ? ['Milo · Application under review', 'Luna · Meet-up proposed'].map((row) => <Card key={row}><Text style={styles.cardTitle}>{row}</Text><Text style={styles.bodySmall}>Read-only adoption record. Decisions remain with the Pet Lister.</Text><Button label="View record" variant="outline" onPress={() => router.push('/manager/adoption-detail')} /></Card>) : null}
    {page === 'meetups' ? ['Milo · Friday, 3:00 PM', 'Clover · Time to be confirmed'].map((row) => <Card key={row}><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{row}</Text><Badge label="Proposed" tone="brand" /></View><Text style={styles.bodySmall}>Public meetup place · Coordinate with both participants.</Text><Button label="View meetup" variant="outline" onPress={() => router.push(isManager ? '/manager/meetup-detail' : '/pet-lister/propose-meetup')} /></Card>) : null}
    {(page === 'listings' && (isAdmin || isManager)) ? ['Milo · Under review', 'Luna · Active'].map((row) => <Card key={row}><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{row}</Text><Badge label={isAdmin ? 'Needs review' : 'Active'} /></View><Button label={isAdmin ? 'Review listing' : 'View listing'} variant="outline" onPress={() => router.push(isAdmin ? '/administrator/listing-review' : '/manager/listing-monitor')} /></Card>) : null}
    {!['pets', 'favorites', 'listings', 'users', 'verify', 'applications', 'adoptions', 'meetups'].includes(page) ? <EmptyState title="Nothing here yet" detail="New activity will appear in this list." /> : null}
  </>;
}

function MapScreen() {
  return <>
    <Heading title="Explore nearby" subtitle="Browse pet listings around Cavite." />
    <Card><Text style={styles.bodySmall}>Search municipality or place</Text><View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Text style={styles.bodyText}>Cavite, Philippines</Text></View><Badge label="Filter" tone="brand" /></View></Card>
    <View style={{ height: 360, position: 'relative' }}><PhotoPlaceholder label="Map preview placeholder · approximate listing areas" style={{ height: '100%', backgroundColor: '#E9ECEF' }} /><View style={{ position: 'absolute', top: '28%', left: '25%' }}><Badge label="Milo" tone="brand" /></View><View style={{ position: 'absolute', top: '55%', right: '18%' }}><Badge label="Luna" tone="brand" /></View></View>
    <Card><Text style={styles.cardTitle}>Nearby pet</Text><Text style={styles.bodyText}>Milo · Imus, Cavite</Text><Button label="Preview listing" variant="outline" onPress={() => router.push('/adopter/pet-detail')} /></Card>
  </>;
}

function MessagesScreen({ role }) {
  return <>
    <Heading title="Messages" subtitle="Conversations stay connected to a pet listing." />
    {['Jordan Lee · Milo', 'Sam Morgan · Luna'].map((item) => <Pressable key={item} onPress={() => router.push(role === 'pet-lister' ? '/pet-lister/chat' : '/adopter/chat')}><Card style={{ flexDirection: 'row', alignItems: 'center' }}><View style={styles.emptyMark}><Text style={styles.emptyMarkText}>FH</Text></View><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{item}</Text><Text style={styles.bodySmall}>Last message preview · recently</Text></View><Badge label="New" tone="brand" /></Card></Pressable>)}
    <EmptyState title="Chat preview" detail="Open a conversation to view messages and the related pet." />
  </>;
}

function ProfileScreen({ role }) {
  const who = roleCopy[role];
  return <>
    <Heading title="My profile" subtitle={who.name} />
    <Card><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={styles.emptyMark}><Text style={styles.emptyMarkText}>AR</Text></View><View><Text style={styles.cardTitle}>Alex Rivera</Text><Text style={styles.bodySmall}>alex@example.com</Text></View></View><Badge label="ID verification: Pending" /></Card>
    {role === 'adopter' ? <Card title="Personal information"><Text style={styles.bodyText}>Contact: (000) 000 0000</Text><Text style={styles.bodyText}>Address: Imus, Cavite</Text><ActionCards items={actions.adopter.profile} /></Card> : <ActionCards items={actions[role]?.profile || [['Settings', `/${role}/settings`]]} />}
  </>;
}

/** @param {{ role: 'adopter' | 'pet-lister' | 'administrator' | 'manager', page: string }} props */
export default function RoleScreen({ role, page }) {
  return <Page>
    <Heading eyebrow="FURever Home" title={roleCopy[role].name} />
    {page === 'home' || page === 'dashboard' || page === 'overview' ? <Dashboard role={role} /> : null}
    {['pets', 'favorites', 'listings', 'users', 'verify', 'applications', 'adoptions', 'meetups'].includes(page) ? <ListScreen role={role} page={page} /> : null}
    {page === 'map' ? <MapScreen /> : null}
    {page === 'messages' ? <MessagesScreen role={role} /> : null}
    {page === 'profile' ? <ProfileScreen role={role} /> : null}
    {page === 'more' ? <><Heading title="More tools" subtitle="Additional workspace modules" /><ActionCards items={actions[role].more} /></> : null}
  </Page>;
}
