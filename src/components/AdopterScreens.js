import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { WebView } from 'react-native-webview';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { Path, Svg } from 'react-native-svg';
import { useAdopter } from '../context/AdopterContext';
import { normalizeWorkflowName, useSharedWorkflow } from '../context/SharedWorkflowContext';
import { Badge, Button, Card, Chips, EmptyState, Field, Heading, Page, SectionTitle, TopBar, colors, fontFamilies, styles } from './ui';
import { supabase } from '../../utils/supabase';

const pets = [
  { id: 'milo', name: 'Milo', species: 'Dog', breed: 'Mixed breed', age: '3 years', gender: 'Male', weight: '15 lb', location: 'Imus', barangay: 'Alapan I-A', distance: '4 km', image: require('../../assets/images/Dogs/dog-1-bg.jpg'), about: 'Milo is a gentle, people-loving companion who enjoys relaxed walks and sunny naps.', health: 'Vaccinated', energy: 'Playful', traits: ['Friendly', 'Vaccinated', 'Medium size'], lister: 'Jordan Lee', verified: true },
  { id: 'luna', name: 'Luna', species: 'Cat', breed: 'Domestic shorthair', age: '1 year', gender: 'Female', weight: '8 lb', location: 'Dasmariñas', barangay: 'Salitran', distance: '8 km', image: require('../../assets/images/Cats/cat-1-bg.jpg'), about: 'Luna is a curious, affectionate cat who likes quiet rooms and gentle play.', health: 'Vaccinated', energy: 'Calm', traits: ['Affectionate', 'Indoor', 'Gentle'], lister: 'Sam Morgan', verified: true },
  { id: 'clover', name: 'Clover', species: 'Rabbit', breed: 'Lionhead mix', age: '8 months', gender: 'Female', weight: '4 lb', location: 'Bacoor', barangay: 'Molino III', distance: '15 km', image: require('../../assets/images/Rabbits/rabbit-1-bg.jpg'), about: 'Clover is a sweet rabbit who enjoys a safe enclosure and daily enrichment.', health: 'Healthy', energy: 'Curious', traits: ['Curious', 'Small', 'Gentle'], lister: 'Taylor Cruz', verified: false },
  { id: 'pippin', name: 'Pippin', species: 'Bird', breed: 'Cockatiel', age: '2 years', gender: 'Male', weight: '90 g', location: 'General Trias', barangay: 'Manggahan', distance: '19 km', image: require('../../assets/images/Birds/bird-1-bg.jpg'), about: 'Pippin is an alert cockatiel who enjoys company, patient handling, and enrichment.', health: 'Healthy', energy: 'Active', traits: ['Social', 'Active', 'Small'], lister: 'Jamie Santos', verified: true },
];

const species = ['All', 'Dog', 'Cat', 'Rabbit', 'Bird', 'Other'];
const promoSlides = [
  { title: 'Join our animal lovers Community', button: 'Join Now', image: require('../../assets/Component assets/banner girl.png'), background: colors.deep, imageSide: 'right' },
  { title: 'Find your Perfect Companion', button: 'Adopt Now', image: require('../../assets/Component assets/banner animals.png'), background: colors.coral, imageSide: 'left' },
  { title: 'Pet Care tips', subtitle: 'Learn the basics of pet care.', button: 'Watch Now', image: require('../../assets/Component assets/care 1.png'), background: colors.deep, imageSide: 'right' },
];
const galleryImages = {
  Dog: [require('../../assets/images/Dogs/dog-1-bg.jpg'), require('../../assets/images/Dogs/dog-2-bg.jpg'), require('../../assets/images/Dogs/dog-3-bg.jpg'), require('../../assets/images/Dogs/dog-4-bg.jpg')],
  Cat: [require('../../assets/images/Cats/cat-1-bg.jpg'), require('../../assets/images/Cats/cat-2-bg.jpg'), require('../../assets/images/Cats/cat-3-bg.jpg'), require('../../assets/images/Cats/cat-4-bg.jpg')],
  Rabbit: [require('../../assets/images/Rabbits/rabbit-1-bg.jpg'), require('../../assets/images/Rabbits/rabbit-2-bg.jpg'), require('../../assets/images/Rabbits/rabbit-3-bg.jpg'), require('../../assets/images/Rabbits/rabbit-1-bg.jpg')],
  Bird: [require('../../assets/images/Birds/bird-1-bg.jpg'), require('../../assets/images/Birds/bird-2-bg.jpg'), require('../../assets/images/Birds/bird-3-bg.jpg'), require('../../assets/images/Birds/bird-4-bg.jpg')],
};
const petById = (id) => pets.find((pet) => pet.id === id) || pets[0];
const fullName = (profile) => `${profile.firstName} ${profile.middleInitial ? `${profile.middleInitial} ` : ''}${profile.lastName}`.trim();

function mapListingToPet(listing) {
  const petPhotos = [...(listing.pet_images || [])]
    .filter((photo) => photo.image_url)
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || String(a.created_at).localeCompare(String(b.created_at)))
    .map((photo) => ({ uri: photo.image_url }));
  const ageMonths = Number(listing.age_months);
  const age = Number.isFinite(ageMonths) && ageMonths > 0
    ? ageMonths >= 12
      ? `${Math.floor(ageMonths / 12)} ${Math.floor(ageMonths / 12) === 1 ? 'year' : 'years'}`
      : `${ageMonths} months`
    : 'Age not listed';
  const fallbackImages = galleryImages[listing.species] || [require('../../assets/images/Dogs/dog-1-bg.jpg')];
  return {
    id: listing.id,
    name: listing.name || 'Pet listing',
    species: listing.species || 'Other',
    breed: listing.breed || 'Mixed breed',
    age,
    gender: listing.gender || 'Not listed',
    weight: '',
    location: listing.city || listing.province || 'Cavite',
    barangay: listing.address || '',
    distance: '',
    image: petPhotos[0] || fallbackImages[0],
    photos: petPhotos.length ? petPhotos : fallbackImages,
    about: listing.description || 'More information will be shared by the Pet Lister.',
    health: listing.vaccination_status || listing.health_status || 'Not specified',
    energy: 'Not specified',
    traits: [listing.vaccination_status || 'Available'],
    lister: 'Pet Lister',
    verified: false,
  };
}

function useApprovedPetListings() {
  const [listings, setListings] = useState([]);
  useEffect(() => {
    let active = true;
    async function loadListings() {
      try {
        const { data, error } = await supabase
          .from('pet_listings')
          .select('id,name,species,breed,age_months,gender,description,health_status,vaccination_status,address,city,province,created_at,pet_images(image_url,is_primary,created_at)')
          .eq('status', 'approved')
          .order('created_at', { ascending: false });
        if (!active || error || !data) return;
        setListings(data.map(mapListingToPet));
      } catch { }
    }
    loadListings();
    return () => { active = false; };
  }, []);
  return listings;
}

function PetTile({ pet, favorite, onToggleFavorite, compact = false }) {
  return <Card style={{ padding: 12 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`View ${pet.name}`} onPress={() => router.push({ pathname: '/adopter/pet-detail', params: { pet: pet.id } })}>
      <Image source={pet.image} resizeMode="cover" style={{ width: '100%', height: compact ? 150 : 188, borderRadius: 10 }} />
    </Pressable>
    <View style={styles.inlineBetween}>
      <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{pet.name}</Text><Text style={styles.bodySmall}>{pet.gender} · {pet.breed}</Text><Text style={styles.bodySmall}>{pet.age} · {pet.location}, Cavite{pet.weight ? ` · ${pet.weight}` : ''}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel={favorite ? `Remove ${pet.name} from favorites` : `Add ${pet.name} to favorites`} onPress={() => onToggleFavorite(pet.id)} hitSlop={10} style={{ padding: 8 }}><Text style={{ color: favorite ? colors.deep : colors.muted, fontSize: 24 }}>{favorite ? '♥' : '♡'}</Text></Pressable>
    </View>
    <Button label="View details" variant="outline" onPress={() => router.push({ pathname: '/adopter/pet-detail', params: { pet: pet.id } })} />
  </Card>;
}

function PetGrid({ list, favoriteIds, toggleFavorite, compact = false }) {
  return <View style={{ gap: 12 }}>{list.map((pet) => <PetTile key={pet.id} pet={pet} favorite={favoriteIds.includes(pet.id)} onToggleFavorite={toggleFavorite} compact={compact} />)}</View>;
}

function HomeScreen() {
  const [selectedSpecies, setSelectedSpecies] = useState('All');
  const [welcomeName, setWelcomeName] = useState('');
  const [municipality, setMunicipality] = useState('');
  const [activePromo, setActivePromo] = useState(0);
  const [carouselWidth, setCarouselWidth] = useState(0);
  const [maintenanceVisible, setMaintenanceVisible] = useState(false);
  const carouselRef = useRef(null);
  const adopter = useAdopter();
  const approvedListings = useApprovedPetListings();
  const catalog = approvedListings.length ? approvedListings : pets;
  useEffect(() => {
    let isActive = true;

    async function loadWelcomeProfile(user) {
      if (!user) {
        if (isActive) {
          setWelcomeName('');
          setMunicipality('');
        }
        return;
      }

      let profile = null;
      try {
        const { data } = await supabase
          .from('profiles')
          .select('full_name, municipality')
          .eq('id', user.id)
          .maybeSingle();
        profile = data;
      } catch {
        // Use the authenticated user's metadata if profile access is unavailable.
      }

      if (!isActive) return;
      const fullName = profile?.full_name
        || user.user_metadata?.full_name
        || user.user_metadata?.name
        || user.email?.split('@')[0]
        || '';
      setWelcomeName(fullName.trim().split(/\s+/)[0] || '');
      setMunicipality(profile?.municipality || '');
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return;
      Promise.resolve().then(() => loadWelcomeProfile(session?.user || null));
    });

    supabase.auth.getUser()
      .then(({ data, error }) => {
        if (!error) return loadWelcomeProfile(data.user);
        return undefined;
      })
      .catch(() => {});

    return () => {
      isActive = false;
      authListener.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (!carouselWidth) return undefined;
    const timer = setInterval(() => {
      const next = (activePromo + 1) % promoSlides.length;
      carouselRef.current?.scrollTo({ x: carouselWidth * next, animated: true });
      setActivePromo(next);
    }, 6000);
    return () => clearInterval(timer);
  }, [activePromo, carouselWidth]);
  const filteredPets = catalog.filter((pet) => selectedSpecies === 'All'
    || pet.species === selectedSpecies
    || (selectedSpecies === 'Other' && !species.includes(pet.species)));

  return <Page>
    <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
      <View style={{ gap: 1 }}>
          <Text style={styles.bodySmall}>Welcome</Text>
          <Text style={styles.cardTitle}>{welcomeName || 'there'}</Text>
        <Text style={styles.bodySmall}>
          ⌖ {municipality ? `${municipality}, Cavite, Philippines` : 'Cavite, Philippines'}
        </Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.push('/adopter/notifications')} style={{ padding: 6 }}>
        <Text style={{ color: colors.deep, fontSize: 20 }}>🔔</Text>
      </Pressable>
    </View>

    <Pressable accessibilityRole="button" accessibilityLabel="Search adoptable pets" onPress={() => router.push('/adopter?view=pets')} style={{ alignItems: 'center', flexDirection: 'row', gap: 5 }}>
      <View style={[styles.field, { flex: 1, justifyContent: 'center' }]}>
        <Text style={styles.bodySmall}>Search pets</Text>
      </View>
      <View style={{ alignItems: 'center', backgroundColor: colors.brand, borderRadius: 24, height: 48, justifyContent: 'center', width: 48 }}>
        <Text style={{ color: colors.ink, fontFamily: fontFamilies.semibold, fontSize: 24, lineHeight: 28 }}>⌕</Text>
      </View>
    </Pressable>

    <View onLayout={(event) => setCarouselWidth(event.nativeEvent.layout.width)} style={{ width: '100%' }}>
      <ScrollView
        horizontal
        pagingEnabled
        ref={carouselRef}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => {
          const pageWidth = event.nativeEvent.layoutMeasurement.width;
          if (pageWidth > 0) setActivePromo(Math.round(event.nativeEvent.contentOffset.x / pageWidth));
        }}
      >
        {promoSlides.map((slide, index) => {
          const textOnRight = slide.imageSide === 'left';
          return <View key={slide.title} style={{ width: carouselWidth || '100%' }}>
            <View style={{ backgroundColor: slide.background, borderRadius: 12, height: 132, overflow: 'hidden', position: 'relative' }}>
              <Image accessibilityIgnoresInvertColors source={slide.image} resizeMode="contain" style={{ bottom: 0, height: 126, left: slide.imageSide === 'left' ? 0 : undefined, position: 'absolute', right: slide.imageSide === 'right' ? 0 : undefined, width: slide.imageSide === 'left' ? '42%' : '40%' }} />
              <View style={{ alignItems: textOnRight ? 'flex-end' : 'flex-start', bottom: 10, justifyContent: 'space-between', left: textOnRight ? undefined : 11, position: 'absolute', right: textOnRight ? 11 : undefined, top: 10, width: '55%', zIndex: 1 }}>
                <View style={{ alignItems: textOnRight ? 'flex-end' : 'flex-start' }}>
                  <Text style={{ color: colors.white, fontFamily: fontFamilies.semibold, fontSize: 16.8, lineHeight: 19.95, textAlign: textOnRight ? 'right' : 'left' }}>{slide.title}</Text>
                  {slide.subtitle ? <Text style={{ color: colors.white, fontFamily: fontFamilies.semibold, fontSize: 12.6, lineHeight: 16.8, marginTop: 3, textAlign: textOnRight ? 'right' : 'left' }}>{slide.subtitle}</Text> : null}
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={slide.button} onPress={() => setMaintenanceVisible(true)} style={{ backgroundColor: colors.white, borderRadius: 7, paddingHorizontal: 11, paddingVertical: 5 }}>
                  <Text style={{ color: colors.deep, fontFamily: fontFamilies.semibold, fontSize: 12 }}>{slide.button}</Text>
                </Pressable>
              </View>
            </View>
          </View>;
        })}
      </ScrollView>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 7 }}>
        {promoSlides.map((slide, index) => <Pressable key={slide.title} accessibilityRole="button" accessibilityLabel={`Show promotion ${index + 1}`} accessibilityState={{ selected: activePromo === index }} onPress={() => {
          carouselRef.current?.scrollTo({ x: carouselWidth * index, animated: true });
          setActivePromo(index);
        }} style={{ alignItems: 'center', height: 14, justifyContent: 'center', width: 14 }}>
      <View style={{ backgroundColor: activePromo === index ? colors.deep : colors.peach, borderRadius: 4, height: activePromo === index ? 7 : 6, width: activePromo === index ? 7 : 6 }} />
        </Pressable>)}
      </View>
    </View>

    <View style={{ gap: 8 }}>
      <SectionTitle title="Categories" />
      <Chips items={species} active={selectedSpecies} onSelect={setSelectedSpecies} />
    </View>

    <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginLeft: -16, marginTop: 3, paddingRight: 16 }}>
      <View style={{ alignItems: 'center', backgroundColor: colors.brand, borderBottomRightRadius: 12, borderTopRightRadius: 12, justifyContent: 'center', minHeight: 44, paddingHorizontal: 12, width: '48%' }}>
        <Text style={{ color: colors.white, fontFamily: fontFamilies.semibold, fontSize: 15.45 }}>For Adoption</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push('/adopter?view=pets')} style={{ alignItems: 'center', flexDirection: 'row', gap: 3, minHeight: 32 }}>
        <Text style={styles.linkText}>See more</Text>
        <Text style={{ color: colors.deep, fontSize: 19 }}>›</Text>
      </Pressable>
    </View>

    {filteredPets.length ? <PetGrid list={filteredPets} favoriteIds={adopter.favoriteIds} toggleFavorite={adopter.toggleFavorite} compact /> : <EmptyState title="No pets in this category" detail="Try another category to see available companions." />}
    <Modal transparent animationType="fade" visible={maintenanceVisible} onRequestClose={() => setMaintenanceVisible(false)}>
      <View style={{ backgroundColor: '#0007', flex: 1, justifyContent: 'center', padding: 24 }}>
        <Card title="Coming soon" style={{ alignItems: 'center', maxWidth: 420, width: '100%', alignSelf: 'center' }}>
          <Image accessibilityLabel="A cat, dog, and parrot" accessibilityIgnoresInvertColors source={require('../../assets/Component assets/hayop 1.png')} resizeMode="contain" style={{ height: 150, width: '86%' }} />
          <Text style={[styles.bodyText, { textAlign: 'center' }]}>Sorry, this operation is under maintenance.</Text>
          <Button label="Back" onPress={() => setMaintenanceVisible(false)} />
          <Button label="Close" variant="text" onPress={() => setMaintenanceVisible(false)} />
        </Card>
      </View>
    </Modal>
  </Page>;
}

function PetListScreen() {
  const adopter = useAdopter();
  const approvedListings = useApprovedPetListings();
  const catalog = approvedListings.length ? approvedListings : pets;
  const [selected, setSelected] = useState('All');
  const [search, setSearch] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [gender, setGender] = useState('Any');
  const [municipality, setMunicipality] = useState('All Cavite');
  const [ageRange, setAgeRange] = useState('Any age');
  const [welcomeName, setWelcomeName] = useState('');
  const [profileMunicipality, setProfileMunicipality] = useState('');
  useEffect(() => {
    let isActive = true;
    const loadHeaderProfile = async (user) => {
      if (!user) {
        if (isActive) {
          setWelcomeName('');
          setProfileMunicipality('');
        }
        return;
      }

      let profile = null;
      try {
        const { data } = await supabase.from('profiles').select('full_name, municipality').eq('id', user.id).maybeSingle();
        profile = data;
      } catch {
        // Fall back to the signed-in user's auth metadata when profile access is unavailable.
      }
      if (!isActive) return;
      const fullNameValue = profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || '';
      setWelcomeName(fullNameValue.trim().split(/\s+/)[0] || '');
      setProfileMunicipality(profile?.municipality || '');
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== 'INITIAL_SESSION') Promise.resolve().then(() => loadHeaderProfile(session?.user || null));
    });
    supabase.auth.getUser().then(({ data, error }) => {
      if (!error) return loadHeaderProfile(data.user);
      return undefined;
    }).catch(() => {});

    return () => {
      isActive = false;
      authListener.subscription.unsubscribe();
    };
  }, []);
  const filtered = catalog.filter((pet) => (selected === 'All' || pet.species === selected || (selected === 'Other' && !species.includes(pet.species)))
    && (gender === 'Any' || pet.gender === gender)
    && (municipality === 'All Cavite' || pet.location === municipality)
    && (ageRange === 'Any age' || (ageRange === 'Under 1 year' && pet.age.includes('months')) || (ageRange === '1–3 years' && ['1 year', '2 years', '3 years'].includes(pet.age)) || (ageRange === 'Over 3 years' && Number.parseInt(pet.age, 10) > 3))
    && `${pet.name} ${pet.breed} ${pet.location}`.toLowerCase().includes(search.toLowerCase()));
  return <Page>
    <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
      <View style={{ gap: 2 }}>
        <Text style={styles.bodySmall}>Welcome</Text>
        <Text style={styles.cardTitle}>{welcomeName || 'there'}</Text>
        <Text style={styles.bodySmall}>⌖ {profileMunicipality ? `${profileMunicipality}, Cavite, Philippines` : 'Cavite, Philippines'}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.push('/adopter/notifications')} style={{ padding: 6 }}><Text style={{ color: colors.deep, fontSize: 20 }}>🔔</Text></Pressable>
    </View>

    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 5 }}>
      <View style={[styles.field, { alignItems: 'center', flex: 1, flexDirection: 'row', paddingRight: 4 }]}>
        <TextInput accessibilityLabel="Search pets" onChangeText={setSearch} onSubmitEditing={() => Keyboard.dismiss()} placeholder="Search pets" placeholderTextColor="#858B94" returnKeyType="search" style={{ color: colors.ink, flex: 1, fontFamily: fontFamilies.regular, fontSize: 14, height: '100%', padding: 0 }} value={search} />
        <Pressable accessibilityRole="button" accessibilityLabel="Search pets" onPress={() => Keyboard.dismiss()} style={{ alignItems: 'center', backgroundColor: colors.brand, borderRadius: 24, height: 40, justifyContent: 'center', width: 40 }}>
          <Text style={{ color: colors.ink, fontFamily: fontFamilies.semibold, fontSize: 22, lineHeight: 26 }}>⌕</Text>
        </Pressable>
      </View>
    </View>

      <View style={{ alignItems: 'center', flexDirection: 'row', height: 42, justifyContent: 'space-between' }}>
      <Image accessibilityLabel="Pets ready to find a home" accessibilityIgnoresInvertColors source={require('../../assets/Component assets/hayop 1.png')} resizeMode="contain" style={{ height: 42, width: 120 }} />
      <Pressable accessibilityRole="button" accessibilityLabel="Filter pets" onPress={() => setFilterVisible(true)} style={{ alignItems: 'center', height: 40, justifyContent: 'center', width: 34 }}>
        <Svg height={24} viewBox="0 0 22 26" width={22}><Path d="M4 2.5h14v21l-7-4.5-7 4.5v-21Z" fill={colors.deep} /></Svg>
      </Pressable>
    </View>

    <View style={{ gap: 8 }}>
      <SectionTitle title="Categories" />
      <Chips items={species} active={selected} onSelect={setSelected} />
    </View>

    {filtered.length ? <PetGrid list={filtered} favoriteIds={adopter.favoriteIds} toggleFavorite={adopter.toggleFavorite} compact /> : <EmptyState title="No pets found" detail="Try another search term or category." />}
    <Modal transparent animationType="slide" visible={filterVisible} onRequestClose={() => setFilterVisible(false)}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0007' }}><View style={{ maxHeight: '75%', backgroundColor: colors.surface, borderTopLeftRadius: 12, borderTopRightRadius: 12, padding: 16, gap: 16 }}>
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
  const [remoteItem, setRemoteItem] = useState(null);
  useEffect(() => {
    let active = true;
    if (!pet || pets.some((sample) => sample.id === pet)) return () => { active = false; };
    async function loadListing() {
      try {
        const { data, error } = await supabase
          .from('pet_listings')
          .select('id,name,species,breed,age_months,gender,description,health_status,vaccination_status,address,city,province,pet_images(image_url,is_primary,created_at)')
          .eq('id', pet)
          .eq('status', 'approved')
          .maybeSingle();
        if (active && !error && data) setRemoteItem(mapListingToPet(data));
      } catch { }
    }
    loadListing();
    return () => { active = false; };
  }, [pet]);
  const item = remoteItem || petById(pet);
  const favorite = adopter.favoriteIds.includes(item.id);
  const [photoIndex, setPhotoIndex] = useState(0);
  const photos = item.photos || galleryImages[item.species] || [item.image];
  return <Page>
    <TopBar title="Pet details" back right={<Pressable onPress={() => adopter.toggleFavorite(item.id)}><Text style={{ color: favorite ? colors.deep : colors.muted, fontSize: 23 }}>{favorite ? '♥' : '♡'}</Text></Pressable>} />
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
  const approvedListings = useApprovedPetListings();
  const catalog = approvedListings.length ? approvedListings : pets;
  const items = catalog.filter((pet) => adopter.favoriteIds.includes(pet.id));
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

const demonstrationCoordinates = [
  { latitude: 14.20, longitude: 120.94 },
  { latitude: 14.24, longitude: 120.98 },
  { latitude: 14.17, longitude: 120.90 },
  { latitude: 14.27, longitude: 120.92 },
];

const leafletHtml = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><style>html,body,#map{height:100%;width:100%;margin:0;background:#E9E2D4} .leaflet-control-attribution{font-size:10px}</style><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script></head><body><div id="map"></div><script>
let map; const markers = new Map(); let firstUpdate = true;
function send(message){ if(window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message)); }
function initialize(){
  if(!window.L){ send({type:'error'}); return; }
  map=L.map('map',{zoomControl:true, attributionControl:true}).setView([14.20,120.94],10);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map);
  window.updatePets=function(items, selectedId){
    const ids=new Set(items.map(item=>String(item.id)));
    markers.forEach((marker,id)=>{if(!ids.has(id)){map.removeLayer(marker);markers.delete(id);}});
    items.forEach(item=>{
      const id=String(item.id); let marker=markers.get(id);
      if(!marker){ marker=L.circleMarker([item.latitude,item.longitude],{radius:8,color:'#9A3412',weight:2,fillColor:'#EB7347',fillOpacity:0.95}).addTo(map); marker.on('click',()=>send({type:'select',id})); markers.set(id,marker); }
      marker.setStyle({radius:id===String(selectedId)?10:8,fillColor:id===String(selectedId)?'#9A3412':'#EB7347'});
      marker.bindTooltip(String(item.name||'Pet').replace(/[<>]/g,''),{direction:'top',offset:[0,-7]});
    });
    const selected=markers.get(String(selectedId));
    if(firstUpdate&&items.length){const bounds=L.latLngBounds(items.map(item=>[item.latitude,item.longitude]));map.fitBounds(bounds,{padding:[28,28],maxZoom:13});}
    else if(selected){map.panTo(selected.getLatLng(),{animate:true});}
    firstUpdate=false;
  };
  send({type:'ready'});
}
initialize(); setTimeout(()=>{if(!map)send({type:'error'});},12000);
</script></body></html>`;

function MapView({ pets: mapPets, selectedId, onSelect, onError }) {
  const webViewRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);
  const serializedPets = JSON.stringify(mapPets.map(({ id, name, latitude, longitude }) => ({ id, name, latitude, longitude })));

  useEffect(() => {
    if (!mapReady) return;
    const safePets = serializedPets.replace(/</g, '\\u003c');
    webViewRef.current?.injectJavaScript(`window.updatePets&&window.updatePets(${safePets},${JSON.stringify(String(selectedId))});true;`);
  }, [mapReady, selectedId, serializedPets]);

  return <View style={{ flex: 1, overflow: 'hidden', borderRadius: 10, backgroundColor: '#E9E2D4' }}>
    <WebView
      ref={webViewRef}
      source={{ html: leafletHtml }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled={false}
      setSupportMultipleWindows={false}
      onLoadEnd={() => {
        const safePets = serializedPets.replace(/</g, '\\u003c');
        webViewRef.current?.injectJavaScript(`window.updatePets&&window.updatePets(${safePets},${JSON.stringify(String(selectedId))});true;`);
      }}
      onMessage={(event) => {
        try {
          const message = JSON.parse(event.nativeEvent.data);
          if (message.type === 'ready') setMapReady(true);
          else if (message.type === 'select') onSelect(String(message.id));
          else if (message.type === 'error') onError();
        } catch { onError(); }
      }}
      onError={onError}
      onHttpError={onError}
      style={{ flex: 1, backgroundColor: '#E9E2D4' }}
    />
    {!mapReady ? <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E9E2D4' }}>
      <ActivityIndicator color={colors.deep} />
    </View> : null}
  </View>;
}

function MapScreen() {
  const [mapPets, setMapPets] = useState([]);
  const [usingDemoPets, setUsingDemoPets] = useState(false);
  const [listingsError, setListingsError] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [selectedId, setSelectedId] = useState(pets[0].id);
  const [filterSpecies, setFilterSpecies] = useState('All');
  const [filterGender, setFilterGender] = useState('Any');
  const [filterMunicipality, setFilterMunicipality] = useState('All Cavite');
  const [filterOpen, setFilterOpen] = useState(false);
  useEffect(() => {
    let active = true;
    async function loadMapListings() {
      try {
        const { data, error } = await supabase
          .from('pet_listings')
          .select('id,name,species,breed,age_months,gender,city,province,latitude,longitude,status,pet_images(image_url,is_primary)')
          .eq('status', 'approved');
        if (error) throw error;
        const actualPets = (data || []).filter((item) => {
          if (item.latitude == null || item.longitude == null || String(item.latitude).trim() === '' || String(item.longitude).trim() === '') return false;
          const latitude = Number(item.latitude);
          const longitude = Number(item.longitude);
          return Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
        }).map((item) => {
          const image = [...(item.pet_images || [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary))[0]?.image_url;
          const ageMonths = Number(item.age_months);
          return {
            id: item.id,
            name: item.name || 'Pet listing',
            species: item.species || 'Other',
            breed: item.breed || 'Mixed breed',
            age: Number.isFinite(ageMonths) && ageMonths > 0 ? (ageMonths >= 12 ? `${Math.floor(ageMonths / 12)} ${Math.floor(ageMonths / 12) === 1 ? 'year' : 'years'}` : `${ageMonths} months`) : 'Age not listed',
            gender: item.gender || 'Not listed',
            location: [item.city, item.province].filter(Boolean).join(', ') || 'Location not listed',
            distance: 'Map location',
            image: image ? { uri: image } : require('../../assets/brand-mark.png'),
            latitude: Number(item.latitude),
            longitude: Number(item.longitude),
          };
        });
        if (!active) return;
        setListingsError(false);
        if (actualPets.length) {
          setMapPets(actualPets);
          setUsingDemoPets(false);
          setSelectedId(String(actualPets[0].id));
        } else {
          setMapPets(pets.map((pet, index) => ({ ...pet, id: `demo-${pet.id}`, latitude: demonstrationCoordinates[index].latitude, longitude: demonstrationCoordinates[index].longitude })));
          setUsingDemoPets(true);
          setSelectedId(`demo-${pets[0].id}`);
        }
      } catch {
        if (!active) return;
        setListingsError(true);
        setMapPets(pets.map((pet, index) => ({ ...pet, id: `demo-${pet.id}`, latitude: demonstrationCoordinates[index].latitude, longitude: demonstrationCoordinates[index].longitude })));
        setUsingDemoPets(true);
        setSelectedId(`demo-${pets[0].id}`);
      }
    }
    loadMapListings();
    return () => { active = false; };
  }, []);
  const visiblePets = mapPets.filter((pet) => (filterSpecies === 'All' || pet.species === filterSpecies) && (filterGender === 'Any' || pet.gender === filterGender) && (filterMunicipality === 'All Cavite' || pet.location.toLowerCase().includes(filterMunicipality.toLowerCase())));
  const selected = visiblePets.find((pet) => String(pet.id) === String(selectedId)) || visiblePets[0] || mapPets[0] || pets[0];
  const selectPet = (id) => setSelectedId(String(id));
  return <Page>
    <TopBar title="Explore nearby" />
    <Heading title="Pets around Cavite" subtitle="Select a listing marker to preview a pet." />
    <View style={styles.inlineBetween}><Text style={styles.bodySmall}>Cavite, Philippines</Text><Button label="Filter" variant="outline" onPress={() => setFilterOpen(true)} style={{ minHeight: 40 }} /></View>
    <View style={{ height: 370 }}><MapView pets={visiblePets} selectedId={selected.id} onSelect={selectPet} onError={() => setMapError(true)} />{mapError ? <View style={{ position: 'absolute', left: 12, right: 12, top: 12, padding: 10, borderRadius: 10, backgroundColor: colors.white }}><Text style={styles.bodySmall}>The map could not load. Check your connection and try again.</Text></View> : null}</View>
    {usingDemoPets ? <Text accessibilityRole="text" style={styles.bodySmall}>{listingsError ? 'Listings unavailable. ' : ''}Demonstration pins only; these are not pet locations.</Text> : null}
    {!visiblePets.length ? <Text style={styles.bodySmall}>No pets match these filters.</Text> : null}
    <Card><View style={{ flexDirection: 'row', gap: 12 }}><Image source={selected.image} resizeMode="cover" style={{ width: 82, height: 82, borderRadius: 10 }} /><View style={{ flex: 1, gap: 4 }}><Text style={styles.cardTitle}>{selected.name}</Text><Text style={styles.bodySmall}>{selected.breed} · {selected.age}{usingDemoPets ? ` · ${selected.distance} (demo)` : ''}</Text><Text style={styles.bodySmall}>{selected.location}{usingDemoPets ? ', Cavite' : ''}</Text></View></View><Button label="View details" variant="outline" onPress={() => router.push({ pathname: '/adopter/pet-detail', params: { pet: selected.id.replace(/^demo-/, '') } })} /></Card>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{visiblePets.map((pet) => <Pressable key={pet.id} onPress={() => selectPet(pet.id)}><Badge label={pet.name} tone={String(selected.id) === String(pet.id) ? 'brand' : 'neutral'} /></Pressable>)}</ScrollView>
    <Modal transparent animationType="slide" visible={filterOpen} onRequestClose={() => setFilterOpen(false)}><View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0007' }}><View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 12, borderTopRightRadius: 12, padding: 16, gap: 16 }}><Text style={styles.heading}>Filter map</Text><Text style={styles.fieldLabel}>Species</Text><Chips items={species} active={filterSpecies} onSelect={setFilterSpecies} /><Text style={styles.fieldLabel}>Gender</Text><Chips items={['Any', 'Male', 'Female']} active={filterGender} onSelect={setFilterGender} /><Text style={styles.fieldLabel}>Municipality</Text><Chips items={['All Cavite', 'Imus', 'Dasmariñas', 'Bacoor', 'General Trias']} active={filterMunicipality} onSelect={setFilterMunicipality} /><Button label="Apply filters" onPress={() => setFilterOpen(false)} /></View></View></Modal>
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

function AdoptionGuidelineIcon({ type, color }) {
  if (type === 'paw') {
    return (
      <View style={{ height: 24, width: 24 }}>
        <View style={{ backgroundColor: color, borderRadius: 4, height: 7, left: 3, position: 'absolute', top: 2, transform: [{ rotate: '-24deg' }], width: 5 }} />
        <View style={{ backgroundColor: color, borderRadius: 4, height: 7, left: 10, position: 'absolute', top: 0, width: 5 }} />
        <View style={{ backgroundColor: color, borderRadius: 4, height: 7, position: 'absolute', right: 2, top: 3, transform: [{ rotate: '24deg' }], width: 5 }} />
        <View style={{ backgroundColor: color, borderRadius: 7, bottom: 1, height: 11, left: 5, position: 'absolute', transform: [{ rotate: '-8deg' }], width: 14 }} />
      </View>
    );
  }

  if (type === 'health') {
    return (
      <View style={{ height: 22, width: 22 }}>
        <View style={{ backgroundColor: color, borderRadius: 1, height: 6, left: 1, position: 'absolute', top: 8, width: 20 }} />
        <View style={{ backgroundColor: color, borderRadius: 1, height: 20, left: 8, position: 'absolute', top: 1, width: 6 }} />
      </View>
    );
  }

  if (type === 'home') {
    return (
      <View style={{ height: 24, width: 24 }}>
        <View style={{ backgroundColor: color, height: 2, left: 3, position: 'absolute', top: 6, transform: [{ rotate: '-42deg' }], width: 12 }} />
        <View style={{ backgroundColor: color, height: 2, position: 'absolute', right: 2, top: 6, transform: [{ rotate: '42deg' }], width: 12 }} />
        <View style={{ borderColor: color, borderLeftWidth: 2, borderRightWidth: 2, borderTopWidth: 2, bottom: 1, height: 13, left: 5, position: 'absolute', width: 14 }} />
        <View style={{ borderColor: color, borderLeftWidth: 1.5, borderRightWidth: 1.5, borderTopWidth: 1.5, bottom: 1, height: 7, left: 10, position: 'absolute', width: 5 }} />
      </View>
    );
  }

  return <Text style={{ color, fontFamily: fontFamilies.semibold, fontSize: 19.5, lineHeight: 22 }}>♥</Text>;
}

function BeforeYouAdoptScreen() {
  const adopter = useAdopter();
  const [checked, setChecked] = useState(false);
  const guidelines = [
    {
      title: 'Daily food & care',
      detail: 'Provide fresh water, balanced meals,\nand a clean, comfortable resting place.',
      icon: 'paw',
      background: colors.surface,
      color: colors.deep,
    },
    {
      title: 'Keep them healthy',
      detail: 'Arrange vet visits, vaccinations, and\nparasite prevention with your vet.',
      icon: 'health',
      background: colors.white,
      color: colors.deep,
    },
    {
      title: 'A safe, active home',
      detail: 'Offer a secure home, daily exercise,\nplaytime, and gentle training.',
      icon: 'home',
      background: colors.surface,
      color: colors.deep,
    },
    {
      title: 'A lifelong commitment',
      detail: 'Plan for time and costs. Never abandon\nyour pet; seek help if care gets difficult.',
      icon: 'heart',
      background: colors.white,
      color: colors.deep,
    },
  ];

  return (
    <Page
      contentStyle={{ paddingBottom: 32, paddingHorizontal: 24, paddingTop: 20, rowGap: 18 }}
    >
      <View style={{ alignItems: 'center' }}>
        <Image
          accessibilityLabel="FURever Home logo"
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          source={require('../../assets/Component assets/logo.png')}
          style={{ height: 54, width: 54 }}
        />
        <Image
          accessibilityLabel="FURever Home"
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          source={require('../../assets/Component assets/logo text.png')}
          style={{ height: 38, marginTop: 1, width: 100 }}
        />
      </View>

      <Heading title="Before You Adopt" subtitle="Please read these responsible pet ownership rules." />

      <Image
        accessibilityLabel="A group of pets"
        accessibilityIgnoresInvertColors
        resizeMode="contain"
        source={require('../../assets/Component assets/hayop 1.png')}
        style={{ alignSelf: 'center', height: 56, marginTop: 14, width: 112 }}
      />

      <View style={{ gap: 12 }}>
        {guidelines.map((item) => (
          <View
            key={item.title}
            style={{ alignItems: 'center', backgroundColor: item.background, borderColor: colors.line, borderRadius: 12, borderWidth: 1, flexDirection: 'row', gap: 13, minHeight: 72, paddingHorizontal: 16, paddingVertical: 12 }}
          >
            <View style={{ alignItems: 'center', justifyContent: 'center', width: 24 }}>
              <AdoptionGuidelineIcon color={item.color} type={item.icon} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.bodySmall}>{item.detail}</Text>
            </View>
          </View>
        ))}
      </View>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        onPress={() => setChecked((value) => !value)}
        style={{ alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 12, borderWidth: 1, flexDirection: 'row', gap: 12, minHeight: 54, paddingHorizontal: 16, paddingVertical: 10 }}
      >
        <View style={{ alignItems: 'center', backgroundColor: checked ? colors.brand : colors.white, borderColor: checked ? colors.deep : colors.line, borderRadius: 5, borderWidth: 1, height: 22, justifyContent: 'center', width: 22 }}>
          {checked ? <Text style={{ color: colors.deep, fontFamily: fontFamilies.bold, fontSize: 14, lineHeight: 18 }}>✓</Text> : null}
        </View>
        <Text style={[styles.bodyText, { flex: 1 }]}>
          I have read and agree to follow{ '\n' }these responsibilities.
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !checked }}
        disabled={!checked}
        onPress={() => { adopter.completeIntro(); router.replace('/adopter'); }}
        style={{ alignItems: 'center', alignSelf: 'center', backgroundColor: checked ? colors.brand : '#E5E7EB', borderRadius: 24, elevation: checked ? 2 : 0, height: 48, justifyContent: 'center', marginTop: 0, shadowColor: '#000000', shadowOffset: { height: 2, width: 0 }, shadowOpacity: checked ? 0.14 : 0, shadowRadius: 2, width: 180 }}
      >
        <Text style={{ color: checked ? colors.ink : '#6B7280', fontFamily: fontFamilies.semibold, fontSize: 14 }}>Continue</Text>
      </Pressable>

      <Text style={[styles.bodySmall, { textAlign: 'center' }]}>
        This is a general guide, not legal advice. Check your local{ '\n' }veterinary office for local rules.
      </Text>
    </Page>
  );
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
