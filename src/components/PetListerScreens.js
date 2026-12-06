import { useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useLister } from '../context/ListerContext';
import { Badge, Button, Card, Chips, EmptyState, Field, Heading, Page, SectionTitle, TopBar, colors, fontFamilies, styles } from './ui';
import { supabase } from '../../utils/supabase';
import { createPetImageFilename, uploadOptimizedPetImage } from '../../utils/imageUpload';

const species = ['Dog', 'Cat', 'Rabbit', 'Bird', 'Other'];
const listTabs = ['Under review', 'Active', 'Reserved', 'Adopted'];
const galleryBySpecies = {
  Dog: [require('../../assets/images/Dogs/dog-1-bg.jpg'), require('../../assets/images/Dogs/dog-2-bg.jpg'), require('../../assets/images/Dogs/dog-3-bg.jpg'), require('../../assets/images/Dogs/dog-4-bg.jpg')],
  Cat: [require('../../assets/images/Cats/cat-1-bg.jpg'), require('../../assets/images/Cats/cat-2-bg.jpg'), require('../../assets/images/Cats/cat-3-bg.jpg'), require('../../assets/images/Cats/cat-4-bg.jpg')],
  Rabbit: [require('../../assets/images/Rabbits/rabbit-1-bg.jpg'), require('../../assets/images/Rabbits/rabbit-2-bg.jpg'), require('../../assets/images/Rabbits/rabbit-3-bg.jpg')],
  Bird: [require('../../assets/images/Birds/bird-1-bg.jpg'), require('../../assets/images/Birds/bird-2-bg.jpg'), require('../../assets/images/Birds/bird-3-bg.jpg'), require('../../assets/images/Birds/bird-4-bg.jpg')],
};
const titleCase = (name = '') => name.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

function ListerHome() {
  const { listings, applications, meetups, verificationStatus, profile } = useLister();
  const active = listings.filter((item) => item.status === 'Active').length;
  const pendingApps = applications.filter((item) => item.status === 'Pending').length;
  const upcomingMeetups = meetups.filter((item) => ['Proposed', 'Scheduled'].includes(item.status)).length;
  const adopted = listings.filter((item) => item.status === 'Adopted').length;
  return <Page>
    <View style={styles.inlineBetween}><View><Text style={styles.bodySmall}>Hello, {profile.firstName}</Text><Text style={styles.cardTitle}>Pet Lister</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.push('/pet-lister/notifications')}><Text style={{ color: colors.deep, fontSize: 22 }}>🔔</Text></Pressable></View>
    {verificationStatus !== 'Verified' ? <Card style={{ backgroundColor: colors.sand }}><View style={styles.inlineBetween}><Text style={[styles.cardTitle, { flex: 1 }]}>Verify your ID to publish listings</Text><Badge label={verificationStatus} tone="brand" /></View><Text style={styles.bodyText}>Only verified Pet Listers can submit a pet listing for review.</Text><Button label="Verify now" onPress={() => router.push({ pathname: '/verification', params: { role: 'pet-lister' } })} /></Card> : null}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{[
      ['Active listings', active, '/pet-lister/listings?status=Active'], ['Pending applications', pendingApps, '/pet-lister/applications?status=Pending'], ['Upcoming meetups', upcomingMeetups, '/pet-lister/meetups'], ['Adopted', adopted, '/pet-lister/listings?status=Adopted'],
    ].map(([label, count, path]) => <Pressable key={label} onPress={() => router.push(path)} style={{ width: '48%', flexGrow: 1 }}><Card style={{ minHeight: 84, justifyContent: 'center' }}><Text style={{ color: colors.deep, fontFamily: fontFamilies.bold, fontSize: 23 }}>{count}</Text><Text style={styles.bodySmall}>{label}</Text></Card></Pressable>)}</View>
    <SectionTitle title="Recent activity" />
    {applications.slice(0, 2).map((application) => { const pet = listings.find((item) => item.id === application.listingId); return <Pressable key={application.id} onPress={() => router.push({ pathname: '/pet-lister/application-review', params: { application: application.id } })}><Card><Text style={styles.cardTitle}>New application for {pet?.name || 'your pet'}</Text><Text style={styles.bodySmall}>{application.applicant} · {application.date}</Text></Card></Pressable>; })}
    {meetups.slice(0, 1).map((meetup) => { const pet = listings.find((item) => item.id === meetup.listingId); return <Pressable key={meetup.id} onPress={() => router.push({ pathname: '/pet-lister/meetups', params: { meetup: meetup.id } })}><Card><Text style={styles.cardTitle}>Upcoming meetup · {pet?.name || 'Pet'} with {meetup.applicant}</Text><Text style={styles.bodySmall}>{meetup.date}, {meetup.time} · {meetup.place}</Text></Card></Pressable>; })}
  </Page>;
}

function ListingsScreen() {
  const { listings, applications } = useLister();
  const params = useLocalSearchParams();
  const [activeTab, setActiveTab] = useState(Array.isArray(params.status) ? params.status[0] : params.status || 'Under review');
  const visible = listings.filter((item) => activeTab === 'Under review' ? ['Under review', 'Rejected'].includes(item.status) : item.status === activeTab);
  return <Page><TopBar title="My listings" /><Heading title="My listings" subtitle="Review each pet’s listing status and activity." /><Chips items={listTabs} active={activeTab} onSelect={setActiveTab} />
    {visible.length ? visible.map((listing) => {
      const applicationCount = applications.filter((application) => application.listingId === listing.id).length;
      return <Card key={listing.id} style={{ padding: 12 }}><Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/pet-lister/listing-detail', params: { listing: listing.id } })}><Image source={listing.image || (galleryBySpecies[listing.species] || galleryBySpecies.Dog)[0]} resizeMode="cover" style={{ width: '100%', height: 170, borderRadius: 10 }} /></Pressable><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{listing.name}</Text><Badge label={listing.status} tone={listing.status === 'Active' ? 'success' : listing.status === 'Rejected' ? 'danger' : 'brand'} /></View><Text style={styles.bodySmall}>{listing.breed} · {listing.age} · {applicationCount} applications</Text>{listing.rejectionReason ? <Text style={{ color: colors.danger, fontFamily: fontFamilies.regular, fontSize: 12 }}>Reason: {listing.rejectionReason}</Text> : null}<View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Button label="Manage" variant="outline" onPress={() => router.push({ pathname: '/pet-lister/listing-detail', params: { listing: listing.id } })} /></View><View style={{ flex: 1 }}><Button label="Edit" variant="text" onPress={() => router.push({ pathname: '/pet-lister/edit-listing', params: { listing: listing.id } })} /></View></View></Card>;
    }) : <EmptyState title="No listings in this section" detail={activeTab === 'Active' ? 'When a listing is approved, it will appear here.' : `Your ${activeTab.toLowerCase()} listings will appear here.`}>{activeTab === 'Active' ? <Button label="Add a pet" onPress={() => router.push('/pet-lister/add-pet')} /> : null}</EmptyState>}
  </Page>;
}

function ListingForm({ listingId = null }) {
  const { listings, addListing, updateListing, verificationStatus } = useLister();
  const editing = Boolean(listingId);
  const existing = listings.find((item) => item.id === listingId);
  const [values, setValues] = useState(existing || { name: '', species: '', breed: '', age: '', weight: '', gender: '', health: '', energy: '', traits: '', description: '', municipality: '', barangay: '', adoptionType: 'Adoption', requirements: '' });
  const [photos, setPhotos] = useState(existing?.photos?.length ? existing.photos : existing?.image ? [existing.image] : []);
  const [pinned, setPinned] = useState(Boolean(existing?.barangay));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  async function choosePhotos() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 1 });
    if (!result.canceled && result.assets?.[0]?.uri) {
      const asset = result.assets[0];
      setPhotos((current) => [...current, { uri: asset.uri, width: asset.width, height: asset.height }].slice(0, 5));
    }
  }
  function removePhoto(index) { setPhotos((current) => current.filter((_, currentIndex) => currentIndex !== index)); }
  async function save() {
    const required = ['name', 'species', 'breed', 'age', 'gender', 'municipality', 'barangay'];
    if (saving) return;
    if (!photos.length || required.some((key) => !String(values[key] || '').trim()) || !pinned) { setError('Add at least one photo and complete each required field, including the map pin.'); return; }
    setError('');
    const data = { ...values, image: photos[0], weight: values.weight || '', health: values.health || 'Not specified', energy: values.energy || 'Not specified' };
    if (editing) {
      updateListing(listingId, { ...data, photos: photos.map((photo) => ({ uri: photo.uri })), status: 'Under review', rejectionReason: '' });
      router.replace('/pet-lister/listings');
      return;
    }

    setSaving(true);
    let createdListingId = null;
    const uploadedImages = [];
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error('Sign in again before submitting a pet listing.');

      const ageMatch = String(values.age).match(/(\d+(?:\.\d+)?)\s*(month|months|mo|year|years|yr|yrs)/i);
      const ageMonths = ageMatch
        ? Math.round(Number(ageMatch[1]) * (/year|yr/i.test(ageMatch[2]) ? 12 : 1))
        : null;
      const { data: listing, error: listingError } = await supabase
        .from('pet_listings')
        .insert({
          lister_id: authData.user.id,
          name: values.name.trim(),
          species: values.species,
          breed: values.breed.trim(),
          age_months: ageMonths,
          gender: values.gender,
          description: [values.description, values.requirements && `Requirements: ${values.requirements}`].filter(Boolean).join('\n\n'),
          health_status: values.traits || null,
          vaccination_status: values.health || null,
          address: values.barangay,
          city: values.municipality,
          province: 'Cavite',
          status: 'pending',
        })
        .select('id')
        .single();
      if (listingError) throw listingError;
      createdListingId = listing.id;

      let failedUploads = 0;
      for (const photo of photos) {
        try {
          const objectPath = `${listing.id}/${createPetImageFilename()}`;
          const uploaded = await uploadOptimizedPetImage({ ...photo, objectPath });
          uploadedImages.push(uploaded);
        } catch {
          failedUploads += 1;
        }
      }

      if (!uploadedImages.length) {
        throw new Error('No photos could be uploaded. The listing was not saved; please try again.');
      }

      const { error: imageRowsError } = await supabase.from('pet_images').insert(
        uploadedImages.map((photo, index) => ({
          pet_id: listing.id,
          image_url: photo.publicUrl,
          is_primary: index === 0,
        })),
      );
      if (imageRowsError) throw new Error('Photo records could not be saved. The upload will be rolled back.');

      const imageSources = uploadedImages.map((photo) => ({ uri: photo.publicUrl }));
      addListing({
        ...data,
        id: listing.id,
        image: imageSources[0],
        photos: imageSources,
        status: 'Under review',
      });
      router.replace('/pet-lister/listings');
      if (failedUploads) Alert.alert('Listing submitted', `${uploadedImages.length} photo(s) uploaded. ${failedUploads} photo(s) could not be uploaded.`);
    } catch (saveError) {
      if (createdListingId) {
        let cleanupFailed = false;
        if (uploadedImages.length) {
          const { error: cleanupError } = await supabase.storage.from('pet-images').remove(uploadedImages.map((photo) => photo.path));
          cleanupFailed ||= Boolean(cleanupError);
        }
        const { error: listingCleanupError } = await supabase.from('pet_listings').delete().eq('id', createdListingId);
        cleanupFailed ||= Boolean(listingCleanupError);
        if (cleanupFailed) setError(`${saveError.message || 'Could not save the pet listing.'} Cleanup was incomplete; contact support before retrying.`);
        else setError(saveError.message || 'Could not save the pet listing. Please try again.');
      } else {
        setError(saveError.message || 'Could not save the pet listing. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }
  if (!editing && verificationStatus !== 'Verified') return <AddPetLocked status={verificationStatus} />;
  if (editing && !existing) return <Page><TopBar title="Edit pet listing" back /><EmptyState title="Listing unavailable" detail="This listing may have been removed." /><Button label="Back to listings" onPress={() => router.replace('/pet-lister/listings')} /></Page>;

  return <Page><TopBar title={editing ? 'Edit pet listing' : 'Add pet listing'} back /><Heading title={editing ? 'Update your listing' : 'Tell us about your pet'} subtitle="Clear information helps adopters find the right companion." />
    <Card title="Photos (1 to 5)"><Text style={styles.bodyText}>Choose and crop each photo individually. The first photo is the cover.</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{photos.map((photo, index) => <View key={photo.uri || `photo-${index}`} style={{ position: 'relative' }}><Image source={photo.uri ? { uri: photo.uri } : photo} style={{ width: 88, height: 88, borderRadius: 10 }} /><Pressable accessibilityRole="button" accessibilityLabel={`Remove photo ${index + 1}`} onPress={() => removePhoto(index)} style={{ position: 'absolute', right: -5, top: -5, backgroundColor: colors.white, borderRadius: 12, paddingHorizontal: 6 }}><Text style={{ color: colors.danger }}>×</Text></Pressable>{index === 0 ? <Badge label="Cover" tone="brand" /> : null}</View>)}</View>{photos.length < 5 ? <Button label={photos.length ? 'Add and crop another photo' : 'Choose and crop a photo'} variant="outline" onPress={choosePhotos} disabled={saving} /> : null}</Card>
    <Card title="Pet details"><Field label="Pet name *" placeholder="Pet name" value={values.name} onChangeText={(value) => set('name', value)} /><Text style={styles.fieldLabel}>Species *</Text><Chips items={species} active={values.species} onSelect={(value) => set('species', value)} /><Field label="Breed *" placeholder="Breed or mix" value={values.breed} onChangeText={(value) => set('breed', value)} /><View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Field label="Age *" placeholder="e.g. 2 years" value={values.age} onChangeText={(value) => set('age', value)} /></View><View style={{ flex: 1 }}><Field label="Weight (kg)" placeholder="Weight" value={values.weight} onChangeText={(value) => set('weight', value)} keyboardType="decimal-pad" /></View></View><Text style={styles.fieldLabel}>Gender *</Text><Chips items={['Male', 'Female']} active={values.gender} onSelect={(value) => set('gender', value)} /></Card>
    <Card title="Health and personality"><Text style={styles.fieldLabel}>Vaccination status</Text><Chips items={['Up to date', 'Not vaccinated', 'Unknown']} active={values.health} onSelect={(value) => set('health', value)} /><Text style={styles.fieldLabel}>Energy level</Text><Chips items={['Calm', 'Moderate', 'Playful', 'Active']} active={values.energy} onSelect={(value) => set('energy', value)} /><Field label="Traits and health notes" placeholder="Personality, care needs, medical notes" value={values.traits} onChangeText={(value) => set('traits', value)} multiline /><Field label="Description" placeholder="Tell adopters about your pet" value={values.description} onChangeText={(value) => set('description', value)} multiline /></Card>
    <Card title="Location"><Field label="Municipality (Cavite) *" placeholder="Select municipality" value={values.municipality} onChangeText={(value) => set('municipality', value)} /><Field label="Barangay *" placeholder="Select barangay" value={values.barangay} onChangeText={(value) => set('barangay', value)} /><Text style={styles.fieldLabel}>Pin-drop map *</Text><View style={{ height: 150, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#E9E2D4' }}><Text style={styles.bodyText}>{pinned ? `📍 ${values.barangay || 'Pet location'}, ${values.municipality || 'Cavite'}` : 'Tap the map to place your approximate pin'}</Text><Button label={pinned ? 'Adjust location pin' : 'Drop location pin'} variant="outline" onPress={() => setPinned(true)} /></View><Text style={styles.bodySmall}>Use a nearby landmark or meetup point. The pin will be visible to adopters.</Text></Card>
    <Card title="Adoption details"><Text style={styles.fieldLabel}>Listing type</Text><Chips items={['Adoption', 'Rehoming']} active={values.adoptionType} onSelect={(value) => set('adoptionType', value)} /><Field label="Reason or requirements for adopters" placeholder="Optional details" value={values.requirements} onChangeText={(value) => set('requirements', value)} multiline /></Card>
    {error ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontFamily: fontFamilies.regular }}>{error}</Text> : null}<Button label={saving ? 'Uploading photos…' : editing ? 'Resubmit for review' : 'Submit for review'} onPress={save} loading={saving} />
  </Page>;
}

function AddPetLocked({ status }) {
  return <Page><TopBar title="Add pet" /><View style={{ alignItems: 'center', paddingTop: 28, gap: 14 }}><View style={{ width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sand }}><Text style={{ fontSize: 30 }}>🔒</Text></View><Heading title="Verify your ID to list a pet" subtitle="Only verified Pet Listers can submit listings. This helps keep adopters safe." /><Badge label={`ID: ${status}`} tone="brand" /><Button label="Verify my ID" onPress={() => router.push({ pathname: '/verification', params: { role: 'pet-lister' } })} /></View></Page>;
}

function ListingDetail({ listingId }) {
  const { listings, applications, removeListing } = useLister();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const listing = listings.find((item) => item.id === listingId) || listings[0];
  if (!listing) return <Page><TopBar title="Listing details" back /><EmptyState title="Listing unavailable" detail="This listing may have been removed." /></Page>;
  const appCount = applications.filter((item) => item.listingId === listing.id && item.status === 'Pending').length;
  const approvedApplication = applications.find((item) => item.listingId === listing.id && item.status === 'Approved');
  const rejected = listing.status === 'Rejected';
  const fallbackPhotos = galleryBySpecies[listing.species] || galleryBySpecies.Dog;
  const photos = listing.photos?.length
    ? listing.photos
    : fallbackPhotos.map((photo, index) => listing.image && index === 0 ? listing.image : photo);
  return <Page><TopBar title="Listing details" back />
    <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ width: '100%' }}>{photos.map((photo, index) => <Image key={`${listing.id}-${index}`} source={listing.image && index === 0 ? listing.image : photo} resizeMode="cover" style={{ width: '100%', height: 240, borderRadius: 14 }} />)}</ScrollView>
    <View style={styles.inlineBetween}><Heading title={listing.name} subtitle={`${listing.species} · ${listing.breed} · ${listing.age} · ${listing.gender}`} /><Badge label={listing.status} tone={listing.status === 'Active' ? 'success' : rejected ? 'danger' : 'brand'} /></View>
    <Card><Text style={styles.bodyText}>{appCount} applications · {applications.filter((item) => item.listingId === listing.id && item.status === 'Pending' && !item.idVerified).length} awaiting ID review</Text><Button label="Review applications" variant="outline" onPress={() => router.push({ pathname: '/pet-lister/applications', params: { listing: listing.id } })} /></Card>
    {listing.rejectionReason ? <Card><Text style={styles.cardTitle}>Admin feedback</Text><Text style={styles.bodyText}>{listing.rejectionReason}</Text></Card> : null}
    <Card title="Details"><Text style={styles.bodyText}>Vaccination: {listing.health || 'Not specified'}</Text><Text style={styles.bodyText}>Energy: {listing.energy || 'Not specified'}</Text><Text style={styles.bodyText}>Location: {listing.barangay}, {listing.municipality}, Cavite</Text><Text style={styles.bodyText}>Posted: {listing.postedAt}</Text><Text style={styles.bodyText}>{listing.description}</Text></Card>
    <Button label={rejected ? 'Edit and resubmit' : 'Edit listing'} variant="outline" onPress={() => router.push({ pathname: '/pet-lister/edit-listing', params: { listing: listing.id } })} />
    {listing.status === 'Reserved' ? <Button label="Complete adoption" onPress={() => router.push({ pathname: '/pet-lister/complete-adoption', params: { listing: listing.id, application: approvedApplication?.id } })} /> : null}
    <Button label="Messages" variant="outline" onPress={() => router.push('/pet-lister/messages')} />
    <Button label="Remove listing" variant="text" onPress={() => setConfirmRemove(true)} />
    <Modal transparent animationType="fade" visible={confirmRemove} onRequestClose={() => setConfirmRemove(false)}><View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0007' }}><Card title="Remove this listing?"><Text style={styles.bodyText}>This removes {listing.name} from your listings.</Text><Button label="Remove listing" onPress={() => { removeListing(listing.id); setConfirmRemove(false); router.replace('/pet-lister/listings'); }} /><Button label="Cancel" variant="text" onPress={() => setConfirmRemove(false)} /></Card></View></Modal>
  </Page>;
}

function ApplicationsScreen() {
  const { applications, listings } = useLister();
  const params = useLocalSearchParams();
  const [status, setStatus] = useState(Array.isArray(params.status) ? params.status[0] : params.status || 'All');
  const [listingId, setListingId] = useState(Array.isArray(params.listing) ? params.listing[0] : params.listing || 'All pets');
  const visible = applications.filter((application) => (status === 'All' || application.status === status) && (listingId === 'All pets' || application.listingId === listingId));
  return <Page><TopBar title="Applications" back /><Heading title="Applications" subtitle="Review adopters and their answers for your pets." /><Chips items={['All', 'Pending', 'Approved', 'Rejected']} active={status} onSelect={setStatus} /><Text style={styles.fieldLabel}>Pet</Text><Chips items={['All pets', ...listings.map((item) => item.name)]} active={listingId === 'All pets' ? 'All pets' : listings.find((item) => item.id === listingId)?.name} onSelect={(value) => setListingId(value === 'All pets' ? value : listings.find((item) => item.name === value)?.id || 'All pets')} />
    {visible.length ? visible.map((application) => { const pet = listings.find((item) => item.id === application.listingId); return <Pressable key={application.id} onPress={() => router.push({ pathname: '/pet-lister/application-review', params: { application: application.id } })}><Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{application.applicant}</Text><Badge label={application.idVerified ? 'ID verified' : 'ID not verified'} tone={application.idVerified ? 'success' : 'neutral'} /></View><Text style={styles.bodySmall}>For {pet?.name || 'Pet'} · {application.date}</Text><Badge label={application.status} tone={application.status === 'Pending' ? 'brand' : 'neutral'} /><Button label="Review application" variant="outline" onPress={() => router.push({ pathname: '/pet-lister/application-review', params: { application: application.id } })} /></Card></Pressable>; }) : <EmptyState title="No applications yet" detail="Applications from adopters will appear here." />}
  </Page>;
}

function ApplicationReview({ applicationId }) {
  const { applications, listings, reviewApplication } = useLister();
  const application = applications.find((item) => item.id === applicationId) || applications[0];
  const listing = listings.find((item) => item.id === application?.listingId);
  const [confirmApprove, setConfirmApprove] = useState(false);
  const [rejectVisible, setRejectVisible] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  if (!application) return <Page><TopBar title="Review application" back /><EmptyState title="No application selected" detail="Choose an application from your list." /></Page>;
  const complete = (status, rejectionReason = '') => { reviewApplication(application.id, status, rejectionReason); setConfirmApprove(false); setRejectVisible(false); router.replace('/pet-lister/applications'); };
  const canApprove = application.idVerified && application.status === 'Pending';
  return <Page><TopBar title="Review application" back /><Heading title="Adoption application" subtitle={`${listing?.name || 'Pet'} · ${application.applicant}`} />
    <Card><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>{listing?.image ? <Image source={listing.image} style={{ height: 72, width: 72, borderRadius: 10 }} /> : null}<View style={{ flex: 1 }}><Text style={styles.cardTitle}>{listing?.name || 'Pet'} · {listing?.breed}</Text><Text style={styles.bodySmall}>Applicant: {application.applicant}</Text></View></View></Card>
    <Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{application.applicant}</Text><Badge label={application.idVerified ? 'ID verified' : 'Not verified'} tone={application.idVerified ? 'success' : 'danger'} /></View><Text style={styles.bodyText}>{application.municipality}, Cavite</Text><Text style={styles.bodyText}>Contact: {application.contact}</Text></Card>
    <Card title="Applicant answers"><Text style={styles.bodyText}>Other pets: {application.otherPets}</Text><Text style={styles.bodyText}>Type of home: {application.homeType}</Text><Text style={styles.bodyText}>Reason: {application.reason}</Text><Text style={styles.bodyText}>Agreements: {application.agreements.every(Boolean) ? 'All 3 accepted' : 'Incomplete'}</Text></Card>
    {!application.idVerified ? <Card style={{ backgroundColor: colors.sand }}><Text style={styles.bodyText}>This adopter must verify their ID before you can approve the application. You can still message them or propose a meetup.</Text></Card> : null}
    <Button label="Message adopter" variant="outline" onPress={() => router.push('/pet-lister/messages')} />
    <Button label="Propose meetup" variant="outline" onPress={() => router.push({ pathname: '/pet-lister/propose-meetup', params: { application: application.id } })} />
    <Button label="Approve" disabled={!canApprove} onPress={() => setConfirmApprove(true)} />
    <Button label="Reject" variant="text" onPress={() => setRejectVisible(true)} />
    <Modal transparent animationType="fade" visible={confirmApprove} onRequestClose={() => setConfirmApprove(false)}><View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0007' }}><Card title="Approve this adopter?"><Text style={styles.bodyText}>The listing will become Reserved and other pending applications for this pet will close.</Text><Button label="Confirm approval" onPress={() => complete('Approved')} /><Button label="Cancel" variant="text" onPress={() => setConfirmApprove(false)} /></Card></View></Modal>
    <Modal transparent animationType="slide" visible={rejectVisible} onRequestClose={() => setRejectVisible(false)}><View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0007' }}><Card title="Reject application" style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}><Text style={styles.bodyText}>Add a reason for the adopter.</Text><Field label="Reason" placeholder="Why are you declining?" value={reason} onChangeText={setReason} multiline />{error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}<Button label="Send rejection" onPress={() => { if (!reason.trim()) { setError('Enter a reason to continue.'); return; } complete('Rejected', reason.trim()); }} /><Button label="Cancel" variant="text" onPress={() => { setRejectVisible(false); setError(''); }} /></Card></View></Modal>
  </Page>;
}

function MeetupsScreen() {
  const { meetups, listings, updateMeetup } = useLister();
  const [status, setStatus] = useState('Proposed');
  const visible = meetups.filter((item) => item.status === status);
  return <Page><TopBar title="Meetups" back /><Heading title="Meetups" subtitle="Coordinate a safe public meeting with adopters." /><Chips items={['Proposed', 'Scheduled', 'Done']} active={status} onSelect={setStatus} />{visible.length ? visible.map((meetup) => { const pet = listings.find((item) => item.id === meetup.listingId); return <Card key={meetup.id}><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{pet?.name || 'Pet'} with {meetup.applicant}</Text><Badge label={meetup.status} tone={meetup.status === 'Scheduled' ? 'success' : 'brand'} /></View><Text style={styles.bodyText}>{meetup.date}, {meetup.time} at {meetup.place}</Text><Button label="Edit meetup" variant="outline" onPress={() => router.push({ pathname: '/pet-lister/propose-meetup', params: { meetup: meetup.id } })} />{meetup.status !== 'Done' ? <Button label="Cancel meetup" variant="text" onPress={() => updateMeetup(meetup.id, { status: 'Cancelled' })} /> : null}</Card>; }) : <EmptyState title="No meetups here" detail={`Your ${status.toLowerCase()} meetups will appear here.`} />}</Page>;
}

function ProposeMeetup({ applicationId, meetupId }) {
  const { applications, listings, meetups, saveMeetup, updateMeetup } = useLister();
  const existingMeetup = meetups.find((item) => item.id === meetupId);
  const application = applications.find((item) => item.id === (applicationId || existingMeetup?.applicationId));
  const pet = listings.find((item) => item.id === (application?.listingId || existingMeetup?.listingId));
  const [values, setValues] = useState(existingMeetup || { date: '', time: '', place: '', note: '' });
  const [error, setError] = useState('');
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  function submit() {
    if (!values.date.trim() || !values.time.trim() || !values.place.trim()) { setError('Add a date, time, and public place.'); return; }
    if (existingMeetup) updateMeetup(existingMeetup.id, { ...values, status: 'Proposed' });
    else saveMeetup({ ...values, listingId: pet?.id || 'milo', applicationId: application?.id, applicant: application?.applicant || 'Adopter' });
    router.replace('/pet-lister/meetups');
  }
  return <Page><TopBar title={existingMeetup ? 'Edit meetup' : 'Propose meetup'} back /><Heading title="Propose a meetup" subtitle="Choose a safe public place and a time that works for both of you." /><Card><Text style={styles.cardTitle}>{pet?.name || 'Pet'} · {pet?.breed || 'Listing'} · {application?.applicant || existingMeetup?.applicant}</Text></Card><Card title="Meetup details"><Field label="Date" placeholder="MM / DD / YYYY" value={values.date} onChangeText={(value) => set('date', value)} /><Field label="Time" placeholder="e.g. 10:00 AM" value={values.time} onChangeText={(value) => set('time', value)} /><Field label="Place name" placeholder="Public place or landmark" value={values.place} onChangeText={(value) => set('place', value)} /><View style={{ height: 170, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#E9E2D4' }}><Text style={styles.bodyText}>Map place picker preview</Text><Button label="Use a public place" variant="outline" onPress={() => set('place', values.place || `${pet?.municipality || 'Cavite'} public place`)} /></View><Text style={styles.bodySmall}>Choose a public place when possible. The adopter can confirm or suggest another time.</Text><Field label="Note to adopter (optional)" placeholder="Add a short note" value={values.note} onChangeText={(value) => set('note', value)} multiline /></Card>{error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}<Button label="Send proposal" onPress={submit} /></Page>;
}

function CompleteAdoption({ listingId, applicationId }) {
  const { listings, applications, updateListing, reviewApplication } = useLister();
  const listing = listings.find((item) => item.id === listingId) || listings[0];
  const application = applications.find((item) => item.id === applicationId) || applications.find((item) => item.listingId === listing?.id && item.status === 'Approved');
  const [checks, setChecks] = useState([false, false]);
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState('');
  const toggle = (index) => setChecks((current) => current.map((item, currentIndex) => currentIndex === index ? !item : item));
  function complete() {
    if (!checks.every(Boolean)) return;
    updateListing(listing.id, { status: 'Adopted' });
    if (application) reviewApplication(application.id, 'Completed');
    setConfirm(false);
    setNotice('Adoption recorded. The listing is now marked Adopted.');
  }
  function reopen() {
    updateListing(listing.id, { status: 'Active' });
    applications.filter((item) => item.listingId === listing.id && ['Closed', 'Rejected'].includes(item.status)).forEach((item) => reviewApplication(item.id, 'Pending'));
    setNotice('Listing reopened. Earlier applications returned to Pending.');
  }
  if (!listing) return <Page><TopBar title="Complete adoption" back /><EmptyState title="Listing unavailable" detail="Choose a listing to continue." /></Page>;
  return <Page><TopBar title="Complete adoption" back /><Heading title="Complete adoption" subtitle="Confirm the handover to close the listing and record the adoption." /><Card><Text style={styles.cardTitle}>{listing.name} · {listing.breed}</Text><Text style={styles.bodyText}>Adopter: {application?.applicant || 'Approved adopter'}</Text></Card><Card title="Meetup"><Text style={styles.bodyText}>When: Dec 8, 2026 · 10:00 AM</Text><Text style={styles.bodyText}>Where: Imus public area</Text></Card><Card>{['The meetup took place', 'The adopter took the pet home'].map((item, index) => <Pressable key={item} accessibilityRole="checkbox" accessibilityState={{ checked: checks[index] }} onPress={() => toggle(index)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ height: 22, width: 22, borderWidth: 1, borderColor: checks[index] ? colors.deep : colors.line, borderRadius: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: checks[index] ? colors.brand : colors.white }}>{checks[index] ? <Text>✓</Text> : null}</View><Text style={styles.bodyText}>{item}</Text></Pressable>)}</Card><Text style={styles.bodySmall}>Mark as adopted closes this listing and creates an adoption record.</Text>{notice ? <Text style={{ color: colors.success, fontFamily: fontFamilies.semibold }}>{notice}</Text> : null}<Button label="Mark as adopted" disabled={!checks.every(Boolean)} onPress={() => setConfirm(true)} /><Button label="Adoption fell through · reopen listing" variant="outline" onPress={reopen} /><Modal transparent animationType="fade" visible={confirm} onRequestClose={() => setConfirm(false)}><View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0007' }}><Card title="Confirm adoption?"><Text style={styles.bodyText}>This will close the listing and record {listing.name} as adopted.</Text><Button label="Confirm adoption" onPress={complete} /><Button label="Cancel" variant="text" onPress={() => setConfirm(false)} /></Card></View></Modal></Page>;
}

function ListerProfile() {
  const { profile, verificationStatus } = useLister();
  return <Page><View style={styles.inlineBetween}><Heading title="My profile" subtitle="Pet Lister" /><Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/pet-lister/settings')}><Text style={{ color: colors.deep, fontSize: 22 }}>⚙</Text></Pressable></View><Card><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><View style={{ width: 66, height: 66, borderRadius: 33, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}><Text style={styles.cardTitle}>{profile.firstName[0]}{profile.lastName[0]}</Text></View><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{profile.firstName} {profile.middleInitial} {profile.lastName}</Text><Text style={styles.bodySmall}>{profile.email}</Text></View></View><View style={styles.inlineBetween}><Badge label={`ID: ${verificationStatus}`} tone={verificationStatus === 'Verified' ? 'success' : 'brand'} /><Button label="Verify my ID" variant="outline" onPress={() => router.push({ pathname: '/verification', params: { role: 'pet-lister' } })} style={{ minHeight: 40 }} /></View></Card><Card title="Personal information"><Text style={styles.bodyText}>Contact: {profile.contact}</Text><Text style={styles.bodyText}>Address: {profile.barangay}, {profile.municipality}, Cavite</Text></Card><Card><Button label="Edit profile" variant="outline" onPress={() => router.push('/pet-lister/edit-profile')} /><Button label="Settings" variant="outline" onPress={() => router.push('/pet-lister/settings')} /></Card></Page>;
}

function EditProfile() {
  const { profile, updateProfile } = useLister();
  const [values, setValues] = useState(profile);
  const [notice, setNotice] = useState('');
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  return <Page><TopBar title="Edit profile" back /><Heading title="Personal information" /><Card><View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Field label="First name" placeholder="First name" value={values.firstName} onChangeText={(value) => set('firstName', value)} /></View><View style={{ width: 72 }}><Field label="M.I." placeholder="M.I." value={values.middleInitial} onChangeText={(value) => set('middleInitial', value)} /></View></View><Field label="Last name" placeholder="Last name" value={values.lastName} onChangeText={(value) => set('lastName', value)} /><Field label="Contact number" placeholder="Contact number" value={values.contact} onChangeText={(value) => set('contact', value)} /><Field label="Municipality (Cavite)" placeholder="Municipality" value={values.municipality} onChangeText={(value) => set('municipality', value)} /><Field label="Barangay" placeholder="Barangay" value={values.barangay} onChangeText={(value) => set('barangay', value)} /><Field label="Email (cannot be changed here)" placeholder="Email" value={values.email} editable={false} /></Card>{notice ? <Text style={{ color: colors.success }}>{notice}</Text> : null}<Button label="Save changes" onPress={() => { updateProfile(values); setNotice('Profile saved on this device.'); }} /></Page>;
}

function Settings() {
  const [confirm, setConfirm] = useState(false);
  return <Page><TopBar title="Settings" back /><Card title="Account"><Button label="Change password" variant="outline" onPress={() => router.push('/forgot-password')} /><Button label="ID verification status" variant="outline" onPress={() => router.push({ pathname: '/verification-status', params: { role: 'pet-lister' } })} /></Card><Card title="About"><Button label="Terms and Privacy" variant="outline" onPress={() => router.push('/terms')} /></Card>{confirm ? <Card title="Log out?"><Text style={styles.bodyText}>Are you sure you want to log out?</Text><Button label="Log out" onPress={() => router.replace('/welcome')} /><Button label="Cancel" variant="text" onPress={() => setConfirm(false)} /></Card> : <Button label="Log out" variant="outline" onPress={() => setConfirm(true)} />}</Page>;
}

function Messages() {
  const { applications, listings } = useLister();
  const threads = applications.filter((application) => ['Pending', 'Approved'].includes(application.status));
  return <Page><TopBar title="Messages" /><Heading title="Messages" subtitle="Conversations connected to your pet listings." />{threads.length ? threads.map((application) => { const pet = listings.find((item) => item.id === application.listingId); return <Pressable key={application.id} onPress={() => router.push({ pathname: '/pet-lister/chat', params: { application: application.id } })}><Card><Text style={styles.cardTitle}>{application.applicant} · {pet?.name || 'Pet'}</Text><Text style={styles.bodySmall}>Last message preview · recently</Text><Badge label="New" tone="brand" /></Card></Pressable>; }) : <EmptyState title="No messages yet" detail="Messages from adopters will appear here." />}</Page>;
}

function Chat({ applicationId }) {
  const { applications, listings } = useLister();
  const application = applications.find((item) => item.id === applicationId) || applications[0];
  const pet = listings.find((item) => item.id === application?.listingId);
  const [messages, setMessages] = useState([{ id: 'intro', text: `Hello! I am interested in ${pet?.name || 'your pet'}.`, outgoing: false }]);
  const [value, setValue] = useState('');
  return <Page><TopBar title={application?.applicant || 'Conversation'} back /><Card><Text style={styles.cardTitle}>{pet?.name || 'Pet'} · {pet?.breed}</Text><Text style={styles.bodySmall}>Adopter · {application?.applicant}</Text></Card>{messages.map((message) => <View key={message.id} style={{ alignItems: message.outgoing ? 'flex-end' : 'flex-start' }}><Card style={{ maxWidth: '85%', backgroundColor: message.outgoing ? colors.peach : colors.white }}><Text style={styles.bodyText}>{message.text}</Text><Text style={styles.bodySmall}>{message.outgoing ? 'Sent' : 'Seen'}</Text></Card></View>)}<Field label="Message" placeholder="Write a message" value={value} onChangeText={setValue} multiline /><Button label="Send" onPress={() => { if (value.trim()) { setMessages((current) => [...current, { id: `${Date.now()}`, text: value.trim(), outgoing: true }]); setValue(''); } }} /><Text style={styles.bodySmall}>Chat is a local preview. Supabase Realtime is not connected.</Text></Page>;
}

function Notifications() {
  return <Page><TopBar title="Notifications" back /><Heading title="Notifications" /><Card><Text style={styles.cardTitle}>New application for Milo</Text><Text style={styles.bodySmall}>Today</Text></Card><Card><Text style={styles.cardTitle}>Your ID verification is pending</Text><Text style={styles.bodySmall}>Yesterday</Text></Card><EmptyState title="No other notifications" detail="Listing, application, and meetup updates will appear here." /></Page>;
}

/** @param {{ screen?: string }} props */
export default function PetListerScreens({ screen: screenProp }) {
  const params = useLocalSearchParams();
  const routeScreen = Array.isArray(params.screen) ? params.screen[0] : params.screen;
  const screen = screenProp || routeScreen || 'dashboard';
  const listingId = Array.isArray(params.listing) ? params.listing[0] : params.listing;
  const applicationId = Array.isArray(params.application) ? params.application[0] : params.application;
  const meetupId = Array.isArray(params.meetup) ? params.meetup[0] : params.meetup;
  if (screen === 'dashboard') return <ListerHome />;
  if (screen === 'listings') return <ListingsScreen />;
  if (screen === 'add-pet') return <ListingForm />;
  if (screen === 'edit-listing') return <ListingForm listingId={listingId} />;
  if (screen === 'listing-detail') return <ListingDetail listingId={listingId} />;
  if (screen === 'applications') return <ApplicationsScreen />;
  if (screen === 'application-review') return <ApplicationReview applicationId={applicationId} />;
  if (screen === 'meetups') return <MeetupsScreen />;
  if (screen === 'propose-meetup') return <ProposeMeetup applicationId={applicationId} meetupId={meetupId} />;
  if (screen === 'complete-adoption') return <CompleteAdoption listingId={listingId} applicationId={applicationId} />;
  if (screen === 'profile') return <ListerProfile />;
  if (screen === 'edit-profile') return <EditProfile />;
  if (screen === 'settings') return <Settings />;
  if (screen === 'messages') return <Messages />;
  if (screen === 'chat') return <Chat applicationId={applicationId} />;
  if (screen === 'notifications') return <Notifications />;
  return <Page><TopBar title={titleCase(screen)} back /><EmptyState title="Screen unavailable" detail="This Pet Lister screen is not part of the current prototype." /><Button label="Return to dashboard" onPress={() => router.replace('/pet-lister')} /></Page>;
}
