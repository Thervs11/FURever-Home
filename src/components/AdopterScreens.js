import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useAdopter } from '../context/AdopterContext';
import { normalizeWorkflowName, useSharedWorkflow } from '../context/SharedWorkflowContext';
import { Badge, BrandLogo, Button, Card, Chips, EmptyState, Field, Heading, Page, SectionTitle, TopBar, colors, fontFamilies, styles } from './ui';

const pets = [
  { id: 'milo', name: 'Milo', species: 'Dog', breed: 'Mixed breed', age: '3 years', gender: 'Male', weight: '15 lb', location: 'Imus', barangay: 'Alapan I-A', distance: '4 km', image: require('../../assets/images/Dogs/dog-1-bg.jpg'), about: 'Milo is a gentle, people-loving companion who enjoys relaxed walks and sunny naps.', health: 'Vaccinated', energy: 'Playful', traits: ['Friendly', 'Vaccinated', 'Medium size'], lister: 'Jordan Lee', verified: true },
  { id: 'luna', name: 'Luna', species: 'Cat', breed: 'Domestic shorthair', age: '1 year', gender: 'Female', weight: '8 lb', location: 'Dasmariñas', barangay: 'Salitran', distance: '8 km', image: require('../../assets/images/Cats/cat-1-bg.jpg'), about: 'Luna is a curious, affectionate cat who likes quiet rooms and gentle play.', health: 'Vaccinated', energy: 'Calm', traits: ['Affectionate', 'Indoor', 'Gentle'], lister: 'Sam Morgan', verified: true },
  { id: 'clover', name: 'Clover', species: 'Rabbit', breed: 'Lionhead mix', age: '8 months', gender: 'Female', weight: '4 lb', location: 'Bacoor', barangay: 'Molino III', distance: '15 km', image: require('../../assets/images/Rabbits/rabbit-1-bg.jpg'), about: 'Clover is a sweet rabbit who enjoys a safe enclosure and daily enrichment.', health: 'Healthy', energy: 'Curious', traits: ['Curious', 'Small', 'Gentle'], lister: 'Taylor Cruz', verified: false },
  { id: 'pippin', name: 'Pippin', species: 'Bird', breed: 'Cockatiel', age: '2 years', gender: 'Male', weight: '90 g', location: 'General Trias', barangay: 'Manggahan', distance: '19 km', image: require('../../assets/images/Birds/bird-1-bg.jpg'), about: 'Pippin is an alert cockatiel who enjoys company, patient handling, and enrichment.', health: 'Healthy', energy: 'Active', traits: ['Social', 'Active', 'Small'], lister: 'Jamie Santos', verified: true },
];

const slides = [
  { title: 'Find your FURever friend', subtitle: 'Meet adoptable companions near your home.', image: require('../../assets/Component assets/banner animals.png') },
  { title: 'A new friend is waiting', subtitle: 'Discover dogs, cats, rabbits, birds, and more.', image: require('../../assets/Component assets/meet our rabbits.png') },
  { title: 'Give a pet a loving home', subtitle: 'Start with a profile and a thoughtful application.', image: require('../../assets/Component assets/banner girl.png') },
];

const species = ['All', 'Dog', 'Cat', 'Rabbit', 'Bird', 'Other'];
const galleryImages = {
  Dog: [require('../../assets/images/Dogs/dog-1-bg.jpg'), require('../../assets/images/Dogs/dog-2-bg.jpg'), require('../../assets/images/Dogs/dog-3-bg.jpg'), require('../../assets/images/Dogs/dog-4-bg.jpg')],
  Cat: [require('../../assets/images/Cats/cat-1-bg.jpg'), require('../../assets/images/Cats/cat-2-bg.jpg'), require('../../assets/images/Cats/cat-3-bg.jpg'), require('../../assets/images/Cats/cat-4-bg.jpg')],
  Rabbit: [require('../../assets/images/Rabbits/rabbit-1-bg.jpg'), require('../../assets/images/Rabbits/rabbit-2-bg.jpg'), require('../../assets/images/Rabbits/rabbit-3-bg.jpg'), require('../../assets/images/Rabbits/rabbit-1-bg.jpg')],
  Bird: [require('../../assets/images/Birds/bird-1-bg.jpg'), require('../../assets/images/Birds/bird-2-bg.jpg'), require('../../assets/images/Birds/bird-3-bg.jpg'), require('../../assets/images/Birds/bird-4-bg.jpg')],
};
const petById = (id) => pets.find((pet) => pet.id === id) || pets[0];
const fullName = (profile) => `${profile.firstName} ${profile.middleInitial ? `${profile.middleInitial} ` : ''}${profile.lastName}`.trim();

function PetTile({ pet, favorite, onToggleFavorite, compact = false }) {
  return <Card style={{ padding: 12 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`View ${pet.name}`} onPress={() => router.push({ pathname: '/adopter/pet-detail', params: { pet: pet.id } })}>
      <Image source={pet.image} resizeMode="cover" style={{ width: '100%', height: compact ? 138 : 188, borderRadius: 10 }} />
    </Pressable>
    <View style={styles.inlineBetween}>
      <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{pet.name}</Text><Text style={styles.bodySmall}>{pet.gender} · {pet.breed}</Text><Text style={styles.bodySmall}>{pet.age} · {pet.location}, Cavite</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel={favorite ? `Remove ${pet.name} from favorites` : `Add ${pet.name} to favorites`} onPress={() => onToggleFavorite(pet.id)} hitSlop={10} style={{ padding: 8 }}><Text style={{ color: favorite ? colors.coral : colors.muted, fontSize: 24 }}>{favorite ? '♥' : '♡'}</Text></Pressable>
    </View>
    <Button label="View details" variant="outline" onPress={() => router.push({ pathname: '/adopter/pet-detail', params: { pet: pet.id } })} />
  </Card>;
}

function PetGrid({ list, favoriteIds, toggleFavorite, compact = false }) {
  return <View style={{ gap: 12 }}>{list.map((pet) => <PetTile key={pet.id} pet={pet} favorite={favoriteIds.includes(pet.id)} onToggleFavorite={toggleFavorite} compact={compact} />)}</View>;
}

function HomeScreen() {
  const [slide, setSlide] = useState(0);
  const adopter = useAdopter();
  useEffect(() => {
    const timer = setInterval(() => setSlide((value) => (value + 1) % slides.length), 5000);
    return () => clearInterval(timer);
  }, []);
  const active = slides[slide];
  return <Page>
    <View style={styles.inlineBetween}>
      <View><Text style={styles.bodySmall}>Welcome, {adopter.profile.firstName}</Text><Text style={{ color: colors.muted, fontFamily: fontFamilies.regular, fontSize: 12 }}>{adopter.profile.municipality}, Cavite</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.push('/adopter/notifications')} style={{ backgroundColor: colors.white, borderColor: colors.line, borderRadius: 22, borderWidth: 1, padding: 10 }}><Text style={{ color: colors.deep, fontSize: 18 }}>🔔</Text></Pressable>
    </View>
    <Pressable accessibilityRole="button" onPress={() => router.push('/adopter/pets')}><View style={[styles.field, { justifyContent: 'center' }]}><Text style={styles.bodySmall}>Search pets by name, breed, or location</Text></View></Pressable>
    <Card style={{ padding: 14, backgroundColor: colors.sand, overflow: 'hidden' }}>
      <View style={{ gap: 4 }}><Text style={{ color: colors.deep, fontFamily: fontFamilies.bold, fontSize: 20 }}>{active.title}</Text><Text style={styles.bodyText}>{active.subtitle}</Text></View>
      <Image source={active.image} resizeMode="contain" style={{ width: '100%', height: 146, marginTop: 2 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 7 }}>{slides.map((item, index) => <Pressable accessibilityRole="button" accessibilityLabel={`Show slide ${index + 1}`} key={item.title} onPress={() => setSlide(index)} style={{ width: index === slide ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: index === slide ? colors.coral : '#D8B99C' }} />)}</View>
      <Button label="Browse pets" onPress={() => router.push('/adopter/pets')} />
    </Card>
    <View style={styles.inlineBetween}><SectionTitle title="Recently added" /><Pressable onPress={() => router.push('/adopter/pets')}><Text style={styles.linkText}>See more</Text></Pressable></View>
    <PetGrid list={pets.slice(0, 2)} favoriteIds={adopter.favoriteIds} toggleFavorite={adopter.toggleFavorite} compact />
  </Page>;
}

function PetListScreen() {
  const adopter = useAdopter();
  const [selected, setSelected] = useState('All');
  const [search, setSearch] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [gender, setGender] = useState('Any');
  const [municipality, setMunicipality] = useState('All Cavite');
  const [ageRange, setAgeRange] = useState('Any age');
  const filtered = pets.filter((pet) => (selected === 'All' || pet.species === selected || (selected === 'Other' && !species.includes(pet.species)))
    && (gender === 'Any' || pet.gender === gender)
    && (municipality === 'All Cavite' || pet.location === municipality)
    && (ageRange === 'Any age' || (ageRange === 'Under 1 year' && pet.age.includes('months')) || (ageRange === '1–3 years' && ['1 year', '2 years', '3 years'].includes(pet.age)) || (ageRange === 'Over 3 years' && Number.parseInt(pet.age, 10) > 3))
    && `${pet.name} ${pet.breed} ${pet.location}`.toLowerCase().includes(search.toLowerCase()));
  return <Page>
    <TopBar title="Pets" back />
    <Heading title="Find a companion" subtitle="Browse pets available for adoption around Cavite." />
    <Field label="Search pets" placeholder="Name, breed, or municipality" value={search} onChangeText={setSearch} />
    <View style={styles.inlineBetween}><Text style={styles.bodySmall}>{filtered.length} pets found in Cavite</Text><Button label="Filter" variant="outline" onPress={() => setFilterVisible(true)} style={{ minHeight: 40 }} /></View>
    <Chips items={species} active={selected} onSelect={setSelected} />
    <PetGrid list={filtered} favoriteIds={adopter.favoriteIds} toggleFavorite={adopter.toggleFavorite} />
    <Modal transparent animationType="slide" visible={filterVisible} onRequestClose={() => setFilterVisible(false)}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0007' }}><View style={{ maxHeight: '75%', backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 16 }}>
        <View style={styles.inlineBetween}><Text style={styles.heading}>Filter pets</Text><Pressable accessibilityRole="button" onPress={() => setFilterVisible(false)}><Text style={styles.linkText}>Close</Text></Pressable></View>
        <Text style={styles.fieldLabel}>Gender</Text><Chips items={['Any', 'Male', 'Female']} active={gender} onSelect={setGender} />
        <Text style={styles.fieldLabel}>Age range</Text><Chips items={['Any age', 'Under 1 year', '1–3 years', 'Over 3 years']} active={ageRange} onSelect={setAgeRange} />
        <Text style={styles.fieldLabel}>Municipality</Text><Chips items={['All Cavite', 'Imus', 'Dasmariñas', 'Bacoor', 'General Trias']} active={municipality} onSelect={setMunicipality} />
        <Button label="Show pets" onPress={() => setFilterVisible(false)} /><Button label="Clear filters" variant="text" onPress={() => { setGender('Any'); setMunicipality('All Cavite'); setAgeRange('Any age'); setSelected('All'); setFilterVisible(false); }} />
      </View></View>
    </Modal>
  </Page>;
}

function PetDetailScreen({ pet }) {
  const adopter = useAdopter();
  const item = petById(pet);
  const favorite = adopter.favoriteIds.includes(item.id);
  const [photoIndex, setPhotoIndex] = useState(0);
  const photos = galleryImages[item.species] || [item.image];
  return <Page>
    <TopBar title="Pet details" back right={<Pressable onPress={() => adopter.toggleFavorite(item.id)}><Text style={{ color: favorite ? colors.coral : colors.deep, fontSize: 23 }}>{favorite ? '♥' : '♡'}</Text></Pressable>} />
    <View><ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(event) => setPhotoIndex(Math.round(event.nativeEvent.contentOffset.x / event.nativeEvent.layoutMeasurement.width))} style={{ width: '100%' }}>{photos.map((photo, index) => <Image key={`${item.id}-${index}`} source={photo} resizeMode="cover" style={{ width: '100%', height: 250, borderRadius: 14 }} />)}</ScrollView><Text style={[styles.bodySmall, { textAlign: 'center', marginTop: 4 }]}>{photoIndex + 1} / {photos.length}</Text></View>
    <View style={styles.inlineBetween}><Heading title={item.name} subtitle={`${item.gender} · ${item.species} · ${item.breed} · ${item.age} · ${item.weight}`} /><Badge label="Available" tone="success" /></View>
    <Chips items={item.traits} active={item.traits[0]} />
    <Card title={`About ${item.name}`}><Text style={styles.bodyText}>{item.about}</Text></Card>
    <Card title="Health"><Text style={styles.bodyText}>Vaccination: {item.health}</Text><Text style={styles.bodyText}>Energy level: {item.energy}</Text><Text style={styles.bodyText}>Traits: {item.traits.join(', ')}</Text></Card>
    <Card title="Pet Lister"><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{item.lister}</Text>{item.verified ? <Badge label="ID verified" tone="success" /> : <Badge label="Not verified" />}</View><Button label="Message lister" variant="outline" onPress={() => { adopter.startConversation(item.id); router.push({ pathname: '/adopter/chat', params: { pet: item.id } }); }} /></Card>
    <Card title="Location"><View style={{ height: 130, borderRadius: 10, overflow: 'hidden' }}><MapArt selectedPet={item} /></View><Text style={styles.bodyText}>{item.barangay}, {item.location}, Cavite</Text><Button label="View full map" variant="outline" onPress={() => router.push({ pathname: '/adopter/pet-location', params: { pet: item.id } })} /></Card>
    <Button label="Adopt me" onPress={() => router.push({ pathname: '/adopter/application', params: { pet: item.id } })} />
    <Button label="Report this listing" variant="text" onPress={() => router.push({ pathname: '/adopter/report', params: { pet: item.id } })} />
  </Page>;
}

function FavoritesScreen() {
  const adopter = useAdopter();
  const items = pets.filter((pet) => adopter.favoriteIds.includes(pet.id));
  return <Page><TopBar title="Favorite companions" />{items.length ? <PetGrid list={items} favoriteIds={adopter.favoriteIds} toggleFavorite={adopter.toggleFavorite} /> : <EmptyState title="No favorites yet" detail="Save pets you like and they will appear here."><Button label="Browse pets" onPress={() => router.push('/adopter/pets')} /></EmptyState>}</Page>;
}

function MapArt({ selectedPet = null }) {
  return <View accessibilityLabel="Illustrated map preview for Cavite pet listings" style={{ flex: 1, overflow: 'hidden', borderRadius: 10, backgroundColor: '#E9E2D4' }}>
    <View style={{ position: 'absolute', left: '8%', top: '21%', width: '88%', height: 25, borderTopColor: '#F9F6EF', borderTopWidth: 10, transform: [{ rotate: '-18deg' }] }} />
    <View style={{ position: 'absolute', left: '12%', top: '52%', width: '90%', height: 24, borderTopColor: '#F9F6EF', borderTopWidth: 9, transform: [{ rotate: '22deg' }] }} />
    <View style={{ position: 'absolute', left: '38%', top: '8%', height: '100%', width: 22, borderLeftColor: '#F9F6EF', borderLeftWidth: 9, transform: [{ rotate: '23deg' }] }} />
    <View style={{ position: 'absolute', left: '30%', top: '27%' }}><Badge label={selectedPet?.name || 'Milo'} tone="brand" /></View>
    <View style={{ position: 'absolute', right: '15%', top: '59%' }}><Badge label={selectedPet ? selectedPet.location : 'Luna'} tone="brand" /></View>
    <View style={{ position: 'absolute', left: '60%', top: '22%', width: 13, height: 13, backgroundColor: '#538D6A', borderRadius: 7, borderWidth: 2, borderColor: colors.white }} />
  </View>;
}

function MapScreen() {
  const [selectedId, setSelectedId] = useState(pets[0].id);
  const [filterSpecies, setFilterSpecies] = useState('All');
  const [filterGender, setFilterGender] = useState('Any');
  const [filterMunicipality, setFilterMunicipality] = useState('All Cavite');
  const [filterOpen, setFilterOpen] = useState(false);
  const visiblePets = pets.filter((pet) => (filterSpecies === 'All' || pet.species === filterSpecies) && (filterGender === 'Any' || pet.gender === filterGender) && (filterMunicipality === 'All Cavite' || pet.location === filterMunicipality));
  const selected = visiblePets.find((pet) => pet.id === selectedId) || visiblePets[0] || pets[0];
  return <Page>
    <TopBar title="Explore nearby" />
    <Heading title="Pets around Cavite" subtitle="Select a listing marker to preview a pet. Map data is a local prototype." />
    <View style={styles.inlineBetween}><Text style={styles.bodySmall}>Cavite, Philippines</Text><Button label="Filter" variant="outline" onPress={() => setFilterOpen(true)} style={{ minHeight: 40 }} /></View>
    <View style={{ height: 370 }}><MapArt selectedPet={selected} /></View>
    <Card><View style={{ flexDirection: 'row', gap: 12 }}><Image source={selected.image} resizeMode="cover" style={{ width: 82, height: 82, borderRadius: 10 }} /><View style={{ flex: 1, gap: 4 }}><Text style={styles.cardTitle}>{selected.name}</Text><Text style={styles.bodySmall}>{selected.breed} · {selected.age} · {selected.distance} away</Text><Text style={styles.bodySmall}>{selected.location}, Cavite</Text></View></View><Button label="View details" variant="outline" onPress={() => router.push({ pathname: '/adopter/pet-detail', params: { pet: selected.id } })} /></Card>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{visiblePets.map((pet) => <Pressable key={pet.id} onPress={() => setSelectedId(pet.id)}><Badge label={pet.name} tone={selected.id === pet.id ? 'brand' : 'neutral'} /></Pressable>)}</ScrollView>
    <Modal transparent animationType="slide" visible={filterOpen} onRequestClose={() => setFilterOpen(false)}><View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0007' }}><View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 16 }}><Text style={styles.heading}>Filter map</Text><Text style={styles.fieldLabel}>Species</Text><Chips items={species} active={filterSpecies} onSelect={setFilterSpecies} /><Text style={styles.fieldLabel}>Gender</Text><Chips items={['Any', 'Male', 'Female']} active={filterGender} onSelect={setFilterGender} /><Text style={styles.fieldLabel}>Municipality</Text><Chips items={['All Cavite', 'Imus', 'Dasmariñas', 'Bacoor', 'General Trias']} active={filterMunicipality} onSelect={setFilterMunicipality} /><Button label="Apply filters" onPress={() => setFilterOpen(false)} /></View></View></Modal>
  </Page>;
}

function ApplicationsScreen() {
  const adopter = useAdopter();
  if (!adopter.applications.length) return <Page><TopBar title="My applications" back /><EmptyState title="No applications yet" detail="When you apply to adopt a pet, its progress will appear here."><Button label="Browse pets" onPress={() => router.push('/adopter/pets')} /></EmptyState></Page>;
  return <Page><TopBar title="My applications" back /><Heading title="Application history" subtitle="Follow each request through the adoption process." />{adopter.applications.map((application) => { const pet = petById(application.petId); return <Card key={application.id}><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{pet.name} · {pet.breed}</Text><Badge label={application.status} tone="brand" /></View><Text style={styles.bodySmall}>Submitted {application.submittedAt}</Text><Button label="View status" variant="outline" onPress={() => router.push({ pathname: '/adopter/application-status', params: { application: application.id, pet: pet.id } })} /></Card>; })}</Page>;
}

function AdoptionApplicationScreen({ pet: petId }) {
  const adopter = useAdopter();
  const pet = petById(petId);
  const [values, setValues] = useState({ otherPets: '', typeOfHome: '', reason: '' });
  const [agreement, setAgreement] = useState([false, false, false]);
  const [hasPets, setHasPets] = useState('');
  const [error, setError] = useState('');
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  function toggleAgreement(index) { setAgreement((current) => current.map((value, currentIndex) => currentIndex === index ? !value : value)); }
  function submit() {
    if (!values.reason.trim() || !values.typeOfHome || agreement.some((value) => !value)) { setError('Add your reason, select your home type, and accept all agreements.'); return; }
    adopter.submitApplication({ petId: pet.id, petName: pet.name, applicantName: fullName(adopter.profile), reason: values.reason.trim(), status: 'Under review' });
    router.replace({ pathname: '/adopter/application-submitted', params: { pet: pet.id } });
  }
  return <Page><TopBar title="Adoption application" back /><Heading title="Apply to adopt" subtitle="Tell the Pet Lister a little about your home and care plans." />
    <Card><Text style={styles.cardTitle}>Identity verification</Text><Text style={styles.bodyText}>You can submit before ID verification. Approval requires a verified identity.</Text><Button label="Verify now" variant="outline" onPress={() => router.push('/verification')} /></Card>
    <Card title="Pet"><View style={{ flexDirection: 'row', gap: 12 }}><Image source={pet.image} style={{ width: 74, height: 74, borderRadius: 10 }} /><View><Text style={styles.cardTitle}>{pet.name}</Text><Text style={styles.bodySmall}>{pet.breed} · {pet.location}, Cavite</Text></View></View></Card>
    <Card title="Applicant"><Text style={styles.bodyText}>{fullName(adopter.profile)}</Text><Text style={styles.bodyText}>{adopter.profile.contact} · {adopter.profile.email}</Text><Text style={styles.bodyText}>{adopter.profile.barangay}, {adopter.profile.municipality}, Cavite</Text><Button label="Edit profile" variant="text" onPress={() => router.push('/adopter/edit-profile')} /></Card>
    <Card title="Lifestyle"><Text style={styles.fieldLabel}>Other pets at home?</Text><Chips items={['Yes', 'No']} active={hasPets} onSelect={setHasPets} />{hasPets === 'Yes' ? <Field label="Tell us about them" placeholder="Type and temperament" value={values.otherPets} onChangeText={(value) => set('otherPets', value)} /> : null}<Text style={styles.fieldLabel}>Type of home</Text><Chips items={['House', 'Apartment', 'Other']} active={values.typeOfHome} onSelect={(value) => set('typeOfHome', value)} /><Field label={`Why do you want to adopt ${pet.name}?`} placeholder="Share your reason" value={values.reason} onChangeText={(value) => set('reason', value)} multiline /></Card>
    <Card title="Agreement">{['I will provide proper care and love.', 'I understand the adoption process.', 'I will follow the adoption requirements.'].map((item, index) => <Pressable key={item} accessibilityRole="checkbox" accessibilityState={{ checked: agreement[index] }} onPress={() => toggleAgreement(index)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 44 }}><View style={{ width: 22, height: 22, borderWidth: 1, borderColor: agreement[index] ? colors.deep : colors.line, borderRadius: 5, backgroundColor: agreement[index] ? colors.brand : colors.white, alignItems: 'center', justifyContent: 'center' }}>{agreement[index] ? <Text>✓</Text> : null}</View><Text style={[styles.bodyText, { flex: 1 }]}>{item}</Text></Pressable>)}</Card>
    {error ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontFamily: fontFamilies.regular }}>{error}</Text> : null}<Button label="Submit application" onPress={submit} />
  </Page>;
}

function ApplicationStatusScreen({ application: applicationId, pet: petId }) {
  const adopter = useAdopter();
  const workflow = useSharedWorkflow();
  const application = adopter.applications.find((item) => item.id === applicationId) || adopter.applications[0];
  const pet = petById(petId || application?.petId);
  const status = application?.status || 'Under review';
  const proposal = workflow.meetupProposals.find((item) => normalizeWorkflowName(item.pet) === normalizeWorkflowName(application?.petName || pet.name) && normalizeWorkflowName(item.adopter) === normalizeWorkflowName(application?.applicantName || fullName(adopter.profile)));
  const meetup = proposal || application?.meetup;
  const [suggestVisible, setSuggestVisible] = useState(false);
  const [suggestedDate, setSuggestedDate] = useState(proposal?.date || '');
  const [suggestedTime, setSuggestedTime] = useState(proposal?.time || '');
  const [suggestedPlace, setSuggestedPlace] = useState(proposal?.place || '');
  const [suggestError, setSuggestError] = useState('');
  const meetupLabel = proposal ? `${proposal.response ? `${proposal.response.date}, ${proposal.response.time} at ${proposal.response.place} · Your suggestion` : `${proposal.date}, ${proposal.time} at ${proposal.place} · ${proposal.status}`}` : application?.meetup;
  function confirmMeetup() {
    workflow.respondToMeetup(proposal.meetupId, { status: 'Confirmed' });
    adopter.updateApplication(application.id, { meetup: `${proposal.date}, ${proposal.time} at ${proposal.place}`, meetupResponse: 'Confirmed' });
  }
  function submitSuggestion() {
    if (!suggestedDate.trim() || !suggestedTime.trim() || !suggestedPlace.trim()) { setSuggestError('Enter a date, time, and place.'); return; }
    workflow.respondToMeetup(proposal.meetupId, { status: 'Counter-proposed', date: suggestedDate.trim(), time: suggestedTime.trim(), place: suggestedPlace.trim() });
    adopter.updateApplication(application.id, { meetupResponse: 'Counter-proposed' });
    setSuggestVisible(false);
    setSuggestError('');
  }
  return <Page><TopBar title="Application status" back />
    <Card><View style={{ flexDirection: 'row', gap: 12 }}><Image source={pet.image} style={{ width: 82, height: 82, borderRadius: 10 }} /><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{pet.name} · {pet.breed}</Text><Text style={styles.bodySmall}>{pet.lister}</Text><Badge label={status} tone={status === 'Rejected' ? 'danger' : 'brand'} /></View></View></Card>
    <Card title="Progress"><Text style={styles.bodyText}>✓ Submitted · {application?.submittedAt || 'Today'}</Text><Text style={styles.bodyText}>{status === 'Under review' ? '● Lister is reviewing' : '✓ Lister review'}</Text><Text style={styles.bodyText}>{meetup ? `● Meetup · ${meetupLabel}` : '○ Meetup · Not scheduled yet'}</Text><Text style={styles.bodyText}>{status === 'Rejected' ? 'Decision · Rejected' : '○ Decision · Pending'}</Text><Text style={styles.bodyText}>○ Adopted</Text></Card>
    {status === 'Rejected' ? <Card title="Decision"><Text style={styles.bodyText}>{application?.reasonRejected || 'The Pet Lister has not added a reason yet.'}</Text></Card> : null}
    {meetup ? <Card title="Proposed meetup"><Text style={styles.bodyText}>{meetupLabel}</Text>{proposal ? <Text style={styles.bodySmall}>{proposal.status === 'Confirmed' ? 'You confirmed this time.' : proposal.status === 'Counter-proposed' ? 'Your suggested time was sent to the Manager and Pet Lister.' : 'The Manager proposed this time on behalf of the Pet Lister.'}</Text> : null}<Button label="View meetup location" variant="outline" onPress={() => router.push({ pathname: '/adopter/pet-location', params: { pet: pet.id } })} />{proposal?.status === 'Proposed' ? <><Button label="Confirm meetup" onPress={confirmMeetup} /><Button label="Suggest other time" variant="text" onPress={() => setSuggestVisible(true)} /></> : null}</Card> : null}
    <Modal transparent animationType="slide" visible={suggestVisible} onRequestClose={() => setSuggestVisible(false)}><View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0007' }}><Card title="Suggest another time" style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}><Text style={styles.bodyText}>Your suggestion will be sent to the Manager and Pet Lister.</Text><Field label="Date" placeholder="MM / DD / YYYY" value={suggestedDate} onChangeText={setSuggestedDate} /><Field label="Time" placeholder="e.g. 2:00 PM" value={suggestedTime} onChangeText={setSuggestedTime} /><Field label="Public place" placeholder="Meetup place" value={suggestedPlace} onChangeText={setSuggestedPlace} />{suggestError ? <Text style={{ color: colors.danger }}>{suggestError}</Text> : null}<Button label="Send suggestion" onPress={submitSuggestion} /><Button label="Cancel" variant="text" onPress={() => setSuggestVisible(false)} /></Card></View></Modal>
    <Button label="Message lister" onPress={() => router.push({ pathname: '/adopter/chat', params: { pet: pet.id } })} />
    {status === 'Under review' ? <Button label="Cancel application" variant="outline" onPress={() => adopter.updateApplication(application?.id, { status: 'Cancelled' })} /> : null}
  </Page>;
}

function MessagesScreen() {
  const adopter = useAdopter();
  const conversationPets = pets.filter((pet) => adopter.conversationPetIds.includes(pet.id) || adopter.applications.some((application) => application.petId === pet.id));
  return <Page><TopBar title="Messages" /><Heading title="Messages" subtitle="Conversations stay connected to a pet listing." />{conversationPets.map((pet) => <Pressable key={pet.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/adopter/chat', params: { pet: pet.id } })}><Card style={{ flexDirection: 'row', alignItems: 'center' }}><Image source={pet.image} style={{ height: 54, width: 54, borderRadius: 27 }} /><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{pet.lister} · {pet.name}</Text><Text style={styles.bodySmall}>Last message preview · recently</Text></View><Badge label="New" tone="brand" /></Card></Pressable>)}{conversationPets.length === 0 ? <EmptyState title="No conversations yet" detail="Message a Pet Lister from a pet page to start a conversation." /> : null}</Page>;
}

function ChatScreen({ pet: petId }) {
  const adopter = useAdopter();
  const pet = petById(petId);
  const [message, setMessage] = useState('');
  const conversation = adopter.messages[pet.id] || [{ id: 'hello', text: `Hi! Thanks for your interest in ${pet.name}.`, outgoing: false, time: '10:15 AM' }];
  function send() { if (!message.trim()) return; adopter.sendMessage(pet.id, message.trim()); setMessage(''); }
  return <Page><TopBar title={pet.lister} back right={<Badge label="ID verified" tone="success" />} />
    <Card><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Image source={pet.image} style={{ height: 56, width: 56, borderRadius: 10 }} /><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{pet.name}</Text><Text style={styles.bodySmall}>{pet.breed} · Available</Text></View><Button label="View pet" variant="outline" onPress={() => router.push({ pathname: '/adopter/pet-detail', params: { pet: pet.id } })} /></View></Card>
    {conversation.map((item) => <View key={item.id} style={{ alignItems: item.outgoing ? 'flex-end' : 'flex-start' }}><Card style={{ maxWidth: '86%', backgroundColor: item.outgoing ? colors.peach : colors.white }}><Text style={styles.bodyText}>{item.text}</Text><Text style={styles.bodySmall}>{item.time}{item.outgoing ? ' · Sent' : ''}</Text></Card></View>)}
    <Field label="Message" placeholder="Write a message" value={message} onChangeText={setMessage} multiline /><Button label="Send" onPress={send} /><Text style={styles.bodySmall}>Messages are stored on this device in the prototype. Supabase Realtime is not connected.</Text>
  </Page>;
}

function NotificationsScreen() {
  const adopter = useAdopter();
  function open(item) {
    if (item.type === 'application') router.push('/adopter/applications');
    else if (item.type === 'message') router.push('/adopter/messages');
    else if (item.type === 'meetup') router.push('/adopter/application-status');
    else router.push('/verification-status');
  }
  return <Page><TopBar title="Notifications" back right={<Pressable onPress={adopter.markAllRead}><Text style={styles.linkText}>Mark all read</Text></Pressable>} /><Heading title="Notifications" subtitle="Application, message, meetup, and verification updates." />
    {adopter.notifications.length ? adopter.notifications.map((item, index) => <Pressable key={item.id} onPress={() => open(item)}><Card style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.deep, fontFamily: fontFamilies.semibold }}>{item.type[0].toUpperCase()}</Text></View><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.bodySmall}>{item.time}</Text></View>{!item.read ? <Badge label="New" tone="brand" /> : null}</Card></Pressable>) : <EmptyState title="No notifications yet" detail="Updates about your applications and messages will show here." />}
  </Page>;
}

function LocationScreen({ pet: petId }) {
  const pet = petById(petId);
  return <Page><TopBar title="Pet location" back /><Heading title={`${pet.name}'s location`} subtitle="The listing area and exact meetup pin are shared with participants." /><View style={{ height: 310 }}><MapArt selectedPet={pet} /></View><Card title="Address"><Text style={styles.bodyText}>{pet.barangay}, {pet.location}, Cavite</Text><Text style={styles.bodySmall}>{pet.distance} from your profile location · approximate</Text></Card><Card title="Meetup place"><Text style={styles.bodyText}>Shown after the Pet Lister proposes a public place.</Text></Card><Button label="Get directions" onPress={() => router.push({ pathname: '/adopter/route', params: { pet: pet.id } })} /><Button label="Message lister" variant="outline" onPress={() => router.push({ pathname: '/adopter/chat', params: { pet: pet.id } })} /></Page>;
}

function RouteScreen({ pet: petId }) {
  const pet = petById(petId);
  const [mode, setMode] = useState('Drive');
  const [started, setStarted] = useState(false);
  return <Page><TopBar title="Directions" back /><Heading title="Route preview" subtitle={`From your location to ${pet.name}, ${pet.barangay}.`} /><View style={{ height: 310 }}><MapArt selectedPet={pet} /></View><Card><Text style={styles.cardTitle}>From · My location</Text><Text style={styles.bodyText}>To · {pet.name}, {pet.barangay}, Cavite</Text></Card><Chips items={['Drive', 'Walk']} active={mode} onSelect={setMode} /><Card title={mode === 'Drive' ? '47 min · 19 km' : '3 hr 20 min · 18 km'}><Text style={styles.bodyText}>Alternative · {mode === 'Drive' ? '53 min · 21 km' : '3 hr 45 min · 20 km'}</Text><Text style={styles.bodySmall}>Route estimate is a prototype preview. OpenRouteService is not connected.</Text></Card><Button label={started ? 'Guidance preview started' : 'Start'} onPress={() => setStarted(true)} /></Page>;
}

function ProfileScreen() {
  const adopter = useAdopter();
  const status = 'Pending';
  return <Page><View style={styles.inlineBetween}><Heading title="My profile" subtitle="Adopter" /><Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/adopter/settings')}><Text style={{ color: colors.deep, fontSize: 22 }}>⚙</Text></Pressable></View>
    <Card><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ backgroundColor: colors.sand, borderRadius: 34, width: 68, height: 68, alignItems: 'center', justifyContent: 'center' }}><Text style={styles.cardTitle}>{adopter.profile.firstName[0]}{adopter.profile.lastName[0]}</Text></View><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{fullName(adopter.profile)}</Text><Text style={styles.bodySmall}>{adopter.profile.email}</Text></View></View><View style={styles.inlineBetween}><Badge label={`ID: ${status}`} tone="brand" /><Button label="Verify my ID" variant="outline" onPress={() => router.push('/verification')} style={{ minHeight: 40 }} /></View></Card>
    <Card title="Personal information"><Text style={styles.bodyText}>Contact: {adopter.profile.contact}</Text><Text style={styles.bodyText}>Birthday: {adopter.profile.birthday}</Text><Text style={styles.bodyText}>Address: {adopter.profile.barangay}, {adopter.profile.municipality}, Cavite</Text></Card>
    <Card><Button label="My applications" variant="outline" onPress={() => router.push('/adopter/applications')} /><Button label="Edit profile" variant="outline" onPress={() => router.push('/adopter/edit-profile')} /></Card>
    <SectionTitle title="Adopted pets" /><EmptyState title="Your adopted pets will appear here" detail="Completed adoptions will be collected in this section." />
  </Page>;
}

function EditProfileScreen() {
  const adopter = useAdopter();
  const [values, setValues] = useState(adopter.profile);
  const [photo, setPhoto] = useState(null);
  const [notice, setNotice] = useState('');
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  async function choosePhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.85 });
    if (!result.canceled && result.assets?.[0]?.uri) setPhoto(result.assets[0].uri);
  }
  return <Page><TopBar title="Edit profile" back /><Heading title="Personal information" subtitle="Keep your details up to date for adoption applications." />
    <Card><View style={{ alignItems: 'center', gap: 12 }}><View style={{ width: 88, height: 88, borderRadius: 44, overflow: 'hidden', backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}>{photo ? <Image source={{ uri: photo }} style={{ width: 88, height: 88 }} /> : <Text style={styles.cardTitle}>{values.firstName[0]}{values.lastName[0]}</Text>}</View><Button label="Change photo" variant="outline" onPress={choosePhoto} /></View></Card>
    <Card><View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Field label="First name" placeholder="First name" value={values.firstName} onChangeText={(value) => set('firstName', value)} /></View><View style={{ width: 72 }}><Field label="M.I." placeholder="M.I." value={values.middleInitial} onChangeText={(value) => set('middleInitial', value)} /></View></View><Field label="Last name" placeholder="Last name" value={values.lastName} onChangeText={(value) => set('lastName', value)} /><Field label="Birthday" placeholder="MM / DD / YYYY" value={values.birthday} onChangeText={(value) => set('birthday', value)} /><Field label="Contact number" placeholder="Contact number" value={values.contact} onChangeText={(value) => set('contact', value)} /><Field label="Municipality (Cavite)" placeholder="Municipality" value={values.municipality} onChangeText={(value) => set('municipality', value)} /><Field label="Barangay" placeholder="Barangay" value={values.barangay} onChangeText={(value) => set('barangay', value)} /><Field editable={false} label="Email (cannot be changed here)" placeholder="Email" value={values.email} /></Card>
    {notice ? <Text style={{ color: colors.success, fontFamily: fontFamilies.semibold }}>{notice}</Text> : null}<Button label="Save changes" onPress={() => { adopter.updateProfile(values); setNotice('Profile changes saved on this device.'); }} />
  </Page>;
}

function SettingsScreen() {
  const [confirmLogout, setConfirmLogout] = useState(false);
  return <Page><TopBar title="Settings" back /><Card title="Account"><Button label="Change password" variant="outline" onPress={() => router.push('/forgot-password')} /><Button label="ID verification status" variant="outline" onPress={() => router.push('/verification-status')} /></Card><Card title="About"><Button label="Terms and Privacy" variant="outline" onPress={() => router.push('/terms')} /></Card>{confirmLogout ? <Card title="Log out?"><Text style={styles.bodyText}>Are you sure you want to log out of FURever Home?</Text><Button label="Log out" onPress={() => { setConfirmLogout(false); router.replace('/welcome'); }} /><Button label="Cancel" variant="text" onPress={() => setConfirmLogout(false)} /></Card> : <Button label="Log out" variant="outline" onPress={() => setConfirmLogout(true)} />}</Page>;
}

function BeforeYouAdoptScreen() {
  const adopter = useAdopter();
  const [checked, setChecked] = useState(false);
  const guidelines = [
    ['Daily food and care', 'Plan for nutritious food, clean water, exercise, grooming, and a safe place to rest.'],
    ['Keep them healthy', 'Budget for routine veterinary visits, vaccinations, parasite prevention, and unexpected care.'],
    ['A safe, active home', 'Make your home secure and give your companion time, attention, and enrichment.'],
    ['A lifelong commitment', 'Adoption is a long-term responsibility through life changes and every season.'],
  ];
  return <Page><BrandLogo style={{ alignSelf: 'center' }} /><Heading title="Before You Adopt" subtitle="Please read these guidelines first." />{guidelines.map(([title, detail], index) => <Card key={title} style={{ flexDirection: 'row', gap: 12 }}><View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.deep, fontFamily: fontFamilies.bold }}>{index + 1}</Text></View><View style={{ flex: 1, gap: 4 }}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.bodyText}>{detail}</Text></View></Card>)}<Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => setChecked((value) => !value)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 48 }}><View style={{ width: 22, height: 22, borderRadius: 5, borderWidth: 1.5, borderColor: checked ? colors.deep : colors.line, backgroundColor: checked ? colors.brand : colors.white, alignItems: 'center', justifyContent: 'center' }}>{checked ? <Text>✓</Text> : null}</View><Text style={[styles.bodyText, { flex: 1 }]}>I have read and am ready to take on this responsibility</Text></Pressable><Button label="Continue" disabled={!checked} onPress={() => { adopter.completeIntro(); router.replace('/adopter'); }} /></Page>;
}

function ApplicationSubmittedScreen({ pet: petId }) {
  const pet = petById(petId);
  return <Page><TopBar title="Application submitted" back /><EmptyState title="Your application was submitted" detail={`${pet.name}'s Pet Lister will review your application. You can follow its status from My applications.`} /><Button label="View application status" onPress={() => router.replace('/adopter/applications')} /><Button label="Return to home" variant="outline" onPress={() => router.replace('/adopter')} /></Page>;
}

function ReportScreen({ pet: petId }) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [sent, setSent] = useState(false);
  const pet = petById(petId);
  return <Page><TopBar title="Report listing" back /><Heading title={`Report ${pet.name}`} subtitle="Reports are reviewed by an administrator." />{sent ? <EmptyState title="Report received" detail="Thank you. Your report is saved as a prototype preview." /> : <><Card><Field label="Reason" placeholder="Select a reason" value={reason} onChangeText={setReason} /><Field label="Details" placeholder="Tell us what happened" value={details} onChangeText={setDetails} multiline /></Card><Button label="Submit report" disabled={!reason || !details.trim()} onPress={() => setSent(true)} /></>}</Page>;
}

/** @param {{ screen?: string }} props */
export default function AdopterScreens({ screen: screenProp }) {
  const params = useLocalSearchParams();
  const pathParam = Array.isArray(params.screen) ? params.screen[0] : params.screen;
  const screen = screenProp || pathParam || 'home';
  const petParam = Array.isArray(params.pet) ? params.pet[0] : params.pet;
  const applicationParam = Array.isArray(params.application) ? params.application[0] : params.application;
  if (screen === 'home') return <HomeScreen />;
  if (screen === 'pets') return <PetListScreen />;
  if (screen === 'pet-detail') return <PetDetailScreen pet={petParam} />;
  if (screen === 'favorites') return <FavoritesScreen />;
  if (screen === 'map') return <MapScreen />;
  if (screen === 'applications') return <ApplicationsScreen />;
  if (screen === 'application') return <AdoptionApplicationScreen pet={petParam} />;
  if (screen === 'application-status') return <ApplicationStatusScreen application={applicationParam} pet={petParam} />;
  if (screen === 'application-submitted') return <ApplicationSubmittedScreen pet={petParam} />;
  if (screen === 'messages') return <MessagesScreen />;
  if (screen === 'chat') return <ChatScreen pet={petParam} />;
  if (screen === 'notifications') return <NotificationsScreen />;
  if (screen === 'pet-location') return <LocationScreen pet={petParam} />;
  if (screen === 'route') return <RouteScreen pet={petParam} />;
  if (screen === 'profile') return <ProfileScreen />;
  if (screen === 'edit-profile') return <EditProfileScreen />;
  if (screen === 'settings') return <SettingsScreen />;
  if (screen === 'before-you-adopt') return <BeforeYouAdoptScreen />;
  if (screen === 'report') return <ReportScreen pet={petParam} />;
  return <Page><TopBar title="Adopter" back /><EmptyState title="Screen unavailable" detail="This adopter screen is not part of the current prototype." /><Button label="Return home" onPress={() => router.replace('/adopter')} /></Page>;
}
