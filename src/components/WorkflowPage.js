import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Badge, Button, Card, Chips, EmptyState, Field, Heading, Page, PetCard, PhotoPlaceholder, SectionTitle, TopBar, colors, styles } from './ui';

const titles = {
  'pet-detail': 'Pet details', application: 'Adoption application', 'application-submitted': 'Application submitted', applications: 'My applications', 'application-status': 'Application status', notifications: 'Notifications', 'pet-location': 'Pet location', chat: 'Messages', 'edit-profile': 'Edit profile', settings: 'Settings', report: 'Report listing or user',
  'add-pet': 'Add pet', 'listing-detail': 'Listing details', 'edit-pet': 'Edit listing', 'application-review': 'Review application', meetups: 'Meetups', 'propose-meetup': 'Propose meetup', 'complete-adoption': 'Complete adoption', 'user-detail': 'User details', 'id-review': 'Review ID', 'listing-review': 'Review listing', 'adoption-monitoring': 'Adoption monitoring', reports: 'Reports and complaints', 'report-detail': 'Report details', analytics: 'Analytics', audit: 'Audit logs', 'create-staff': 'Create staff account', 'adoption-detail': 'Adoption record', 'meetup-detail': 'Meetup coordination', 'listing-monitor': 'Listing monitor', activity: 'User activity', summaries: 'Summaries and statistics', issues: 'Operational issues', 'issue-detail': 'Issue details', 'profile-security': 'Profile and security',
};

const backPath = { adopter: '/adopter', 'pet-lister': '/pet-lister', administrator: '/administrator', manager: '/manager' };

/** @param {{ children: any, tone?: string }} props */
function StatusMessage({ children, tone = 'success' }) {
  return <Card style={{ backgroundColor: tone === 'danger' ? '#FEF2F2' : '#F0FDF4', borderColor: tone === 'danger' ? '#FECACA' : '#BBF7D0' }}><Text style={{ color: tone === 'danger' ? colors.danger : colors.success, fontSize: 13, fontWeight: '600' }}>{children}</Text></Card>;
}

function PetDetail({ onNotice }) {
  return <>
    <PhotoPlaceholder label="Pet photo gallery placeholder · 1 of 4" style={{ minHeight: 230 }} />
    <View style={styles.inlineBetween}><Heading title="Milo" subtitle="Dog · Mixed breed · 2 years · Male" /><Badge label="Available" tone="success" /></View>
    <Chips items={['Friendly', 'Vaccinated', 'Medium size']} active="Friendly" />
    <Card title="About Milo"><Text style={styles.bodyText}>Milo is looking for a caring home. Add the pet’s story and personality here.</Text></Card>
    <Card title="Health"><Text style={styles.bodyText}>Vaccination: Up to date</Text><Text style={styles.bodyText}>Energy: Playful</Text></Card>
    <Card title="Location"><Text style={styles.bodyText}>Imus, Cavite · approximate area</Text><Button label="View location" variant="outline" onPress={() => router.push('/adopter/pet-location')} /></Card>
    <Button label="Apply to adopt" onPress={() => router.push('/adopter/application')} />
    <Button label="Report this listing" variant="text" onPress={() => router.push('/adopter/report')} />
  </>;
}

function AdoptionApplication({ onNotice }) {
  return <>
    <Card><Text style={styles.cardTitle}>Pet details</Text><Text style={styles.bodyText}>Milo · Dog · Imus, Cavite</Text><Badge label="Listing information" tone="brand" /></Card>
    <Card title="About you"><Field label="Full name" placeholder="Your name" /><Field label="Contact number" placeholder="Contact number" /><Field label="Email" placeholder="Email address" /></Card>
    <Card title="Your home"><Field label="Other pets" placeholder="Tell us about pets at home" /><Field label="Living arrangement" placeholder="House, apartment, etc." /><Field label="Experience with pets" placeholder="Share your experience" multiline /></Card>
    <Card title="Your adoption plan"><Field label="Why would you like to adopt Milo?" placeholder="Your reason" multiline /><Field label="Care agreement" placeholder="How will you support your pet?" multiline /></Card>
    <Card><Text style={styles.bodySmall}>You can submit an application before ID approval. The Pet Lister can make a final decision after your identity is verified.</Text></Card>
    <Button label="Submit application" onPress={() => router.push('/adopter/application-submitted')} />
  </>;
}

function AddPet({ onNotice }) {
  return <>
    <Heading title="Tell us about your pet" subtitle="Add listing details. Photos and location can be connected later." />
    <Card title="Pet photos"><PhotoPlaceholder label="Add photos · up to 5" style={{ minHeight: 110 }} /><Button label="Choose photos" variant="outline" onPress={() => onNotice('Photo selection will connect to the image picker.')} /></Card>
    <Card title="Basic information"><Field label="Pet name" placeholder="Pet name" /><Field label="Species" placeholder="Dog, cat, rabbit, bird…" /><Field label="Breed" placeholder="Breed" /><View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Field label="Age" placeholder="Age" /></View><View style={{ flex: 1 }}><Field label="Gender" placeholder="Select" /></View></View></Card>
    <Card title="Care and health"><Field label="Health details" placeholder="Vaccines, medical notes" multiline /><Field label="Energy level" placeholder="Select energy level" /><Field label="Description" placeholder="Tell adopters about your pet" multiline /></Card>
    <Card title="Location and adoption"><Field label="Municipality" placeholder="Cavite municipality" /><Field label="Rehoming reason" placeholder="Reason for adoption" multiline /></Card>
    <Card><Badge label="ID verification required before publishing" /></Card>
    <Button label="Save listing draft" onPress={() => router.push('/pet-lister/listings')} />
  </>;
}

function IdReview({ onNotice }) {
  return <>
    <Card><Text style={styles.cardTitle}>Alex Rivera</Text><Text style={styles.bodySmall}>Adopter · ID submitted today</Text><Badge label="Pending" /></Card>
    <PhotoPlaceholder label="Front of ID · private review" />
    <PhotoPlaceholder label="Back of ID · private review" />
    <PhotoPlaceholder label="Selfie / face scan · private review" />
    <Card title="Review decision"><Text style={styles.bodyText}>ID documents are visible only to authorized Admins.</Text><Field label="Reason if rejected" placeholder="Enter a clear reason" multiline /></Card>
    <Button label="Approve verification" onPress={() => onNotice('Verification approved (prototype state).')} />
    <Button label="Reject and request resubmission" variant="outline" onPress={() => onNotice('Resubmission requested (prototype state).')} />
  </>;
}

function ListingForm({ onNotice }) {
  return <>
    <Card><Text style={styles.cardTitle}>Milo · Dog</Text><Text style={styles.bodySmall}>Owner: Jordan Lee · Status: Under review</Text></Card>
    <PhotoPlaceholder label="Listing photo" />
    <Card title="Listing details"><Text style={styles.bodyText}>Age: 2 years · Gender: Male</Text><Text style={styles.bodyText}>Location: Imus, Cavite</Text><Text style={styles.bodyText}>Health: Vaccines up to date</Text></Card>
    <Card title="Moderation decision"><Field label="Reason if rejected" placeholder="Add a reason for the Pet Lister" multiline /></Card>
    <Button label="Approve listing" onPress={() => onNotice('Listing approved (prototype state).')} />
    <Button label="Reject listing" variant="outline" onPress={() => onNotice('Listing returned for changes (prototype state).')} />
  </>;
}

function UserDetail({ onNotice }) {
  return <>
    <Card><Text style={styles.cardTitle}>Jordan Lee</Text><Text style={styles.bodyText}>Pet Lister · jordan@example.com</Text><Badge label="Active · ID verified" tone="success" /></Card>
    <Card title="Account information"><Text style={styles.bodyText}>Contact: (000) 000 0000</Text><Text style={styles.bodyText}>Location: Cavite</Text><Text style={styles.bodyText}>Joined: Recently</Text></Card>
    <Card title="Activity"><Text style={styles.bodyText}>Listings: 2</Text><Text style={styles.bodyText}>Applications: 3</Text><Text style={styles.bodyText}>Reports: 0</Text></Card>
    <Button label="Open ID review" variant="outline" onPress={() => router.push('/administrator/id-review')} />
    <Button label="Suspend account" variant="outline" onPress={() => onNotice('Suspension requires confirmation and a reason.', 'danger')} />
  </>;
}

function DashboardOps({ role, screen, onNotice }) {
  if (screen === 'pet-detail') return <PetDetail onNotice={onNotice} />;
  if (screen === 'application') return <AdoptionApplication onNotice={onNotice} />;
  if (screen === 'add-pet') return <AddPet onNotice={onNotice} />;
  if (screen === 'id-review') return <IdReview onNotice={onNotice} />;
  if (screen === 'listing-review') return <ListingForm onNotice={onNotice} />;
  if (screen === 'user-detail') return <UserDetail onNotice={onNotice} />;

  if (screen === 'pets') return <><Heading title="Pets" subtitle="Browse pets in Cavite and filter the list." /><Field label="Search" placeholder="Pet name or breed" /><Chips items={['All', 'Dog', 'Cat', 'Rabbit', 'Bird', 'Other']} active="All" /><PetCard name="Milo" species="Dog" details="2 years · Male · Imus" onPress={() => router.push('/adopter/pet-detail')} /><PetCard name="Luna" species="Cat" details="1 year · Female · Dasmariñas" onPress={() => router.push('/adopter/pet-detail')} /><PetCard name="Clover" species="Rabbit" details="8 months · Female · Bacoor" onPress={() => router.push('/adopter/pet-detail')} /></>;

  if (screen === 'application-submitted') return <><EmptyState title="Your application was submitted" detail="The Pet Lister will review your application. You can follow its status from My applications." /><Button label="View application status" onPress={() => router.push('/adopter/application-status')} /><Button label="Return to home" variant="outline" onPress={() => router.replace('/adopter')} /></>;
  if (screen === 'applications' && role === 'pet-lister') return <><Heading title="Applications" subtitle="Review applicants for your pets." /><Chips items={['All', 'Pending', 'Approved', 'Rejected']} active="All" />{['Alex Rivera · Milo', 'Sam Morgan · Luna'].map((item) => <Card key={item}><Text style={styles.cardTitle}>{item}</Text><Badge label="Pending" /><Text style={styles.bodySmall}>ID verification: Pending · Application received recently</Text><Button label="Review application" variant="outline" onPress={() => router.push('/pet-lister/application-review')} /></Card>)}</>;
  if (screen === 'applications') return <><Heading title="My applications" subtitle="Follow each application through the adoption process." />{['Milo · Under review', 'Luna · Meet-up proposed'].map((item) => <Card key={item}><Text style={styles.cardTitle}>{item}</Text><Badge label={item.includes('Meet-up') ? 'Meet-up proposed' : 'Under review'} tone="brand" /><Button label="View status" variant="outline" onPress={() => router.push('/adopter/application-status')} /></Card>)}</>;
  if (screen === 'application-status') return <><Card><Text style={styles.cardTitle}>Milo · Imus, Cavite</Text><Badge label="Under review" tone="brand" /></Card><Card title="Progress"><Text style={styles.bodyText}>● Application submitted</Text><Text style={styles.bodyText}>● Pet Lister review</Text><Text style={styles.bodyText}>○ Meet-up to be scheduled</Text><Text style={styles.bodyText}>○ Decision</Text></Card><Button label="Message Pet Lister" onPress={() => router.push('/adopter/chat')} /><Button label="Suggest a meetup" variant="outline" onPress={() => router.push('/adopter/pet-location')} /></>;
  if (screen === 'notifications') return <><Heading title="Notifications" /><SectionTitle title="New" />{['Your application is under review', 'New message from Jordan Lee'].map((item) => <Card key={item}><Text style={styles.cardTitle}>{item}</Text><Text style={styles.bodySmall}>Recently</Text></Card>)}<SectionTitle title="Earlier" /><Card><Text style={styles.bodyText}>Your ID verification is pending.</Text></Card></>;
  if (screen === 'pet-location') return <><Heading title="Pet location" subtitle="Approximate listing area. Exact meetup details are shared by participants." /><PhotoPlaceholder label="Map preview placeholder · Imus, Cavite" style={{ minHeight: 280 }} /><Card title="Location"><Text style={styles.bodyText}>Imus, Cavite · approx. 3 km away</Text></Card><Button label="Preview meetup route" onPress={() => router.push('/adopter/meetup')} /></>;
  if (screen === 'meetup') return <><Heading title="Meetup details" subtitle="Choose a safe, public place with the Pet Lister." /><PhotoPlaceholder label="Public meetup place map" /><Card><Text style={styles.cardTitle}>Suggested meetup</Text><Text style={styles.bodyText}>Saturday · 10:00 AM · Imus public area</Text><Badge label="Awaiting confirmation" /></Card><Button label="Confirm meetup" onPress={() => onNotice('Meetup confirmed (prototype state).')} /><Button label="Suggest another time" variant="outline" onPress={() => router.push('/adopter/chat')} /></>;
  if (screen === 'chat') return <><Card><Text style={styles.cardTitle}>Jordan Lee · Milo</Text><Text style={styles.bodySmall}>Pet Lister · Listing available</Text></Card><View style={{ alignItems: 'flex-start' }}><Card style={{ maxWidth: '85%' }}><Text style={styles.bodyText}>Hi! Thanks for your interest in Milo.</Text></Card></View><View style={{ alignItems: 'flex-end' }}><Card style={{ maxWidth: '85%', backgroundColor: '#FFF0E2' }}><Text style={styles.bodyText}>I would love to learn more about him.</Text></Card></View><Field placeholder="Type a message" /><Button label="Send" onPress={() => onNotice('Message sent (prototype state).')} /></>;
  if (screen === 'edit-profile') return <><Card><PhotoPlaceholder label="Profile photo placeholder" style={{ minHeight: 92 }} /><Button label="Change photo" variant="outline" onPress={() => onNotice('Photo picker will be connected later.')} /></Card><Card><Field label="First name" placeholder="First name" /><Field label="Last name" placeholder="Last name" /><Field label="Birthday" placeholder="MM / DD / YYYY" /><Field label="Contact number" placeholder="Contact number" /><Field label="Municipality" placeholder="Cavite municipality" /><Field label="Barangay" placeholder="Barangay" /></Card><Button label="Save changes" onPress={() => onNotice('Profile saved (prototype state).')} /></>;
  if (screen === 'settings' || screen === 'profile-security') return <><Card title="Account"><Button label="Change password" variant="outline" onPress={() => onNotice('Password change will connect to authentication.')} /><Button label="ID verification status" variant="outline" onPress={() => router.push('/verification')} /></Card><Card title="About"><Button label="Terms and Privacy" variant="outline" onPress={() => router.push('/terms')} /></Card><Button label="Log out" variant="outline" onPress={() => router.replace('/welcome')} /></>;
  if (screen === 'report') return <><Heading title="Report this listing or user" subtitle="Reports are reviewed by an Admin." /><Card><Field label="Reason" placeholder="Select a reason" /><Field label="Details" placeholder="Add information that will help our team" multiline /></Card><Button label="Submit report" onPress={() => onNotice('Report submitted for review.')} /></>;
  if (screen === 'meetups' || screen === 'propose-meetup' || screen === 'meetup-detail') return <><Heading title={titles[screen]} subtitle="Coordinate a safe public meetup with the adopter." /><Card><Text style={styles.cardTitle}>Milo · Alex Rivera</Text><Badge label="Proposed" tone="brand" /></Card><Card><Field label="Date" placeholder="MM / DD / YYYY" /><Field label="Time" placeholder="HH : MM" /><Field label="Public place" placeholder="Meetup location" /><PhotoPlaceholder label="Map pin picker placeholder" style={{ minHeight: 160 }} /><Field label="Note to adopter" placeholder="Optional message" multiline /></Card><Button label="Send meetup proposal" onPress={() => onNotice('Meetup proposal sent (prototype state).')} /></>;
  if (screen === 'complete-adoption') return <><Heading title="Complete adoption" /><Card><Text style={styles.cardTitle}>Milo · Alex Rivera</Text><Text style={styles.bodyText}>Meetup: Saturday · 10:00 AM</Text></Card><Card><Text style={styles.bodyText}>□ The meetup took place</Text><Text style={styles.bodyText}>□ The adopter took the pet home</Text></Card><Button label="Mark as adopted" onPress={() => onNotice('Adoption record created (prototype state).')} /></>;
  if (screen === 'adoption-monitoring' || screen === 'adoption-detail') return <><Heading title={titles[screen]} subtitle="Read-only adoption records. Decisions stay with the Pet Lister." /><Card title="People and pet"><Text style={styles.bodyText}>Pet: Milo · View listing</Text><Text style={styles.bodyText}>Adopter: Alex Rivera · View user</Text><Text style={styles.bodyText}>Pet Lister: Jordan Lee</Text></Card><Card title="Progress"><Text style={styles.bodyText}>Application submitted · Review pending · Meetup proposed</Text></Card><Card title="Meetup"><Text style={styles.bodyText}>Saturday, 10:00 AM · Imus, Cavite</Text></Card></>;
  if (screen === 'reports' || screen === 'report-detail' || screen === 'issues' || screen === 'issue-detail') return <><Heading title={titles[screen]} subtitle="Review open reports and operational issues." /><Chips items={['Open', 'In review', 'Resolved']} active="Open" />{['Listing information needs review', 'Meetup coordination requested'].map((item) => <Card key={item}><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{item}</Text><Badge label="Open" /></View><Text style={styles.bodySmall}>Reported recently · Listing / user</Text><Button label="Review details" variant="outline" onPress={() => router.push(role === 'manager' ? '/manager/issue-detail' : '/administrator/report-detail')} /></Card>)}<Field label="Resolution note" placeholder="Add a note" multiline /><Button label="Mark resolved" onPress={() => onNotice('Item marked resolved (prototype state).')} /></>;
  if (screen === 'analytics' || screen === 'summaries') return <><Heading title={titles[screen]} subtitle="High-level activity summaries for the selected period." /><Card><Field label="Date range" placeholder="This month" /></Card><View style={{ flexDirection: 'row', gap: 10 }}><Card style={{ flex: 1 }}><Text style={styles.heading}>24</Text><Text style={styles.bodySmall}>New users</Text></Card><Card style={{ flex: 1 }}><Text style={styles.heading}>18</Text><Text style={styles.bodySmall}>Listings</Text></Card></View><Card title="Adoptions by month"><PhotoPlaceholder label="Chart placeholder" style={{ minHeight: 150 }} /></Card><Card title="Listings by status"><PhotoPlaceholder label="Chart placeholder" style={{ minHeight: 150 }} /></Card></>;
  if (screen === 'audit') return <><Heading title="Audit logs" subtitle="Read-only activity history." /><Chips items={['All', 'Verification', 'Users', 'Listings', 'Reports']} active="All" />{['ID approved for Alex Rivera', 'Listing submitted for review', 'Report marked resolved'].map((item) => <Card key={item}><Text style={styles.cardTitle}>{item}</Text><Text style={styles.bodySmall}>Admin · Today · Activity record</Text></Card>)}</>;
  if (screen === 'create-staff') return <><Heading title="Create staff account" subtitle="Admin and Manager accounts are provisioned by an Admin." /><Card><Field label="First name" placeholder="First name" /><Field label="Last name" placeholder="Last name" /><Field label="Email" placeholder="Email" /><Text style={styles.fieldLabel}>Role</Text><Chips items={['Manager', 'Admin']} active="Manager" /></Card><Card title="Permissions"><Text style={styles.bodyText}>Manager: adoption monitoring, meetups, listing monitoring, operational issues.</Text><Text style={styles.bodyText}>Admin: account, verification, listing moderation, reports, audit, and staff.</Text></Card><Button label="Send invitation" onPress={() => onNotice('Invitation sent (prototype state).')} /></>;
  if (screen === 'activity') return <><Heading title="User activity" subtitle="Read-only activity summary. ID documents are not shown." />{['Jordan Lee · 2 listings', 'Alex Rivera · 1 application'].map((item) => <Card key={item}><Text style={styles.cardTitle}>{item}</Text><Text style={styles.bodySmall}>Recent activity · Profile summary</Text></Card>)}</>;
  if (screen === 'listing-monitor') return <><Heading title="Listing monitor" subtitle="Flag an issue for Admin review." /><Card><Text style={styles.cardTitle}>Milo · Active listing</Text><Text style={styles.bodyText}>Pet Lister: Jordan Lee · Imus, Cavite</Text></Card><Field label="Issue details" placeholder="Describe the issue" multiline /><Button label="Send to Admin for review" onPress={() => onNotice('Issue sent to Admin review.')} /></>;

  return <><Heading title={titles[screen] || 'Details'} subtitle="This screen is part of the FURever Home foundation." /><EmptyState title="Nothing to show yet" detail="This area is ready for its connected app data and actions." /><Button label="Return to workspace" onPress={() => router.replace(backPath[role])} /></>;
}

/** @param {{ role: 'adopter' | 'pet-lister' | 'administrator' | 'manager', screen: string }} props */
export default function WorkflowPage({ role, screen }) {
  const [notice, setNotice] = useState(null);
  const title = titles[screen] || 'FURever Home';
  function showNotice(message, tone = 'success') { setNotice({ message, tone }); }
  return <Page>
    <TopBar title={title} back />
    {notice ? <StatusMessage tone={notice.tone}>{notice.message}</StatusMessage> : null}
    <DashboardOps role={role} screen={screen} onNotice={showNotice} />
  </Page>;
}
