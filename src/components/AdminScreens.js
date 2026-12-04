import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAdmin } from '../context/AdminContext';
import { useSharedWorkflow } from '../context/SharedWorkflowContext';
import { Badge, Button, Card, Chips, EmptyState, Field, Heading, Page, SectionTitle, TopBar, colors, fontFamilies, styles } from './ui';

const roles = ['All', 'Adopters', 'Listers', 'Staff'];
const idStatuses = ['Pending', 'Approved', 'Rejected'];
const listingStatuses = ['Under review', 'Active', 'Reserved', 'Reported', 'Removed'];
const adoptionStatuses = ['Pending', 'Reserved', 'Adopted', 'Fell through'];
const reportStatuses = ['Open', 'In review', 'Resolved', 'Dismissed'];
const auditTypes = ['All', 'Verification', 'Users', 'Listings', 'Reports', 'Staff'];
const badgeTone = (status) => ['Active', 'Approved', 'Adopted', 'Resolved'].includes(status) ? 'success' : ['Rejected', 'Suspended', 'Removed', 'Dismissed'].includes(status) ? 'danger' : 'brand';

function AdminOverview() {
  const { users, verifications, listings, reports, adoptions, auditLogs } = useAdmin();
  const pendingIds = verifications.filter((entry) => entry.status === 'Pending').length;
  const underReview = listings.filter((entry) => entry.status === 'Under review').length;
  const openReports = reports.filter((entry) => ['Open', 'In review'].includes(entry.status)).length;
  const cards = [
    ['Users', users.length, '/administrator/users'],
    ['Listings', listings.length, '/administrator/listings'],
    ['Pending IDs', pendingIds, '/administrator/verify'],
    ['Listings under review', underReview, '/administrator/listings?status=Under%20review'],
    ['Adoptions completed', adoptions.filter((item) => item.status === 'Adopted').length, '/administrator/adoption-monitoring?status=Adopted'],
    ['Open reports', openReports, '/administrator/reports'],
  ];
  return <Page><Heading eyebrow="Administrator" title="Admin overview" subtitle="Review account safety, listings, and platform activity." />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{cards.map(([label, count, path]) => <Pressable key={label} onPress={() => router.push(path)} style={{ width: '48%', flexGrow: 1 }}><Card style={{ minHeight: 82, justifyContent: 'center' }}><Text style={{ color: colors.deep, fontFamily: fontFamilies.bold, fontSize: 23 }}>{count}</Text><Text style={styles.bodySmall}>{label}</Text></Card></Pressable>)}</View>
    <Card title="Adoption statistics"><Text style={styles.bodySmall}>Completed adoptions by month · prototype chart</Text><Bars values={[2, 4, 3, 6, 5, 8]} /></Card>
    <SectionTitle title="Recent system activity" action="View audit logs" onPress={() => router.push('/administrator/audit')} />
    {auditLogs.slice(0, 3).map((entry) => <Card key={entry.id}><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{entry.action}</Text><Badge label={entry.type} /></View><Text style={styles.bodySmall}>{entry.target} · {entry.date}</Text></Card>)}
  </Page>;
}

function Bars({ values }) {
  const max = Math.max(...values);
  return <View accessibilityLabel="Bar chart preview" style={{ height: 130, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingTop: 10 }}>
    {values.map((value, index) => <View key={`bar-${index}`} style={{ alignItems: 'center', gap: 5 }}><View style={{ width: 24, height: `${Math.max(14, (value / max) * 100)}%`, backgroundColor: index === values.length - 1 ? colors.coral : colors.brand, borderTopLeftRadius: 5, borderTopRightRadius: 5 }} /><Text style={styles.bodySmall}>{['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][index]}</Text></View>)}
  </View>;
}

function UsersScreen() {
  const { users } = useAdmin();
  const params = useLocalSearchParams();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState(Array.isArray(params.role) ? params.role[0] : params.role || 'All');
  const [status, setStatus] = useState('All');
  const filtered = users.filter((user) => (role === 'All' || (role === 'Adopters' && user.role === 'Adopter') || (role === 'Listers' && user.role === 'Pet Lister') || (role === 'Staff' && ['Admin', 'Manager'].includes(user.role))) && (status === 'All' || user.status === status) && `${user.name} ${user.email}`.toLowerCase().includes(search.toLowerCase()));
  return <Page><TopBar title="Users" /><Heading title="Users" subtitle="Search and review adopter, lister, and staff accounts." /><Field label="Search users" placeholder="Name or email" value={search} onChangeText={setSearch} /><Chips items={roles} active={role} onSelect={setRole} /><Text style={styles.fieldLabel}>Account status</Text><Chips items={['All', 'Active', 'Suspended', 'Invited']} active={status} onSelect={setStatus} />
    {filtered.length ? filtered.map((user) => <Pressable key={user.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/administrator/user-detail', params: { user: user.id } })}><Card><View style={styles.inlineBetween}><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{user.name}</Text><Text style={styles.bodySmall}>{user.email}</Text></View><Badge label={user.status} tone={badgeTone(user.status)} /></View><Text style={styles.bodySmall}>{user.role} · ID: {user.idStatus}</Text><Button label="View user" variant="outline" onPress={() => router.push({ pathname: '/administrator/user-detail', params: { user: user.id } })} /></Card></Pressable>) : <EmptyState title="No users found" detail="Try another search term or filter." />}
  </Page>;
}

function UserDetail({ userId }) {
  const { users, suspendUser, reactivateUser } = useAdmin();
  const user = users.find((entry) => entry.id === userId) || users[0];
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  if (!user) return <Page><TopBar title="User details" back /><EmptyState title="User unavailable" detail="Select a user from the user list." /></Page>;
  return <Page><TopBar title="User details" back /><Card><View style={styles.inlineBetween}><View><Text style={styles.cardTitle}>{user.name}</Text><Text style={styles.bodySmall}>{user.role}</Text></View><Badge label={user.status} tone={badgeTone(user.status)} /></View><Badge label={`ID: ${user.idStatus}`} tone={user.idStatus === 'Approved' ? 'success' : 'neutral'} /></Card>
    <Card title="Account information"><Text style={styles.bodyText}>Email: {user.email}</Text><Text style={styles.bodyText}>Contact: {user.contact}</Text><Text style={styles.bodyText}>Address: {user.address}</Text><Text style={styles.bodyText}>Joined: {user.joined}</Text></Card>
    <Card title="Activity"><Text style={styles.bodyText}>Listings: {user.listings}</Text><Text style={styles.bodyText}>Applications: {user.applications}</Text><Text style={styles.bodyText}>Reports against: {user.reportsAgainst}</Text></Card>
    {['Adopter', 'Pet Lister'].includes(user.role) ? <Button label="Open ID review" variant="outline" onPress={() => router.push({ pathname: '/administrator/id-review', params: { user: user.id } })} /> : null}
    {user.status === 'Suspended' ? <Button label="Reactivate account" onPress={() => reactivateUser(user.id)} /> : <><Field label="Reason (required to suspend)" placeholder="Explain why this account should be suspended" value={reason} onChangeText={setReason} multiline />{error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}<Button label="Suspend account" variant="outline" disabled={!reason.trim()} onPress={() => setConfirm(true)} /></>}
    {user.status === 'Suspended' ? <Card><Text style={styles.bodySmall}>Suspension reason: {user.suspensionReason || '—'}</Text><Text style={styles.bodySmall}>Suspended accounts cannot log in; their active listings are hidden. Account actions are written to the audit log.</Text></Card> : null}
    <Modal transparent animationType="fade" visible={confirm} onRequestClose={() => setConfirm(false)}><View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0007' }}><Card title="Suspend account?"><Text style={styles.bodyText}>{user.name} will lose access and their active listings will be hidden.</Text><Text style={styles.bodySmall}>Reason: {reason}</Text><Button label="Confirm suspension" onPress={() => { if (!reason.trim()) { setError('A reason is required.'); return; } suspendUser(user.id, reason.trim()); setConfirm(false); }} /><Button label="Cancel" variant="text" onPress={() => setConfirm(false)} /></Card></View></Modal>
  </Page>;
}

function VerificationQueue() {
  const { verifications, addAudit } = useAdmin();
  const [status, setStatus] = useState('Pending');
  const visible = verifications.filter((entry) => entry.status === status).sort((a, b) => Date.parse(a.submitted) - Date.parse(b.submitted));
  return <Page><TopBar title="ID verification" /><Heading title="ID verification" subtitle="Review private identity submissions. Oldest requests appear first." /><Chips items={idStatuses} active={status} onSelect={setStatus} />
    {visible.length ? visible.map((entry) => <Pressable key={entry.id} onPress={() => { addAudit('ID review opened', entry.name, 'Verification'); router.push({ pathname: '/administrator/id-review', params: { user: entry.id } }); }}><Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{entry.name}</Text><Badge label={entry.status} tone={badgeTone(entry.status)} /></View><Text style={styles.bodySmall}>{entry.role} · submitted {entry.submitted}</Text><Button label="Review ID" variant="outline" onPress={() => { addAudit('ID review opened', entry.name, 'Verification'); router.push({ pathname: '/administrator/id-review', params: { user: entry.id } }); }} /></Card></Pressable>) : <EmptyState title="No verifications here" detail={`There are no ${status.toLowerCase()} identity requests.`} />}
  </Page>;
}

function IdReview({ userId }) {
  const { verifications, users, decideVerification } = useAdmin();
  const request = verifications.find((entry) => entry.id === userId) || verifications.find((entry) => entry.status === 'Pending') || verifications[0];
  const user = users.find((entry) => entry.id === request?.id);
  const [decision, setDecision] = useState('Reject');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  if (!request) return <Page><TopBar title="Review ID" back /><EmptyState title="No ID request selected" detail="Choose a request from the verification queue." /></Page>;
  function submit() {
    if (decision === 'Reject' && !reason) { setError('Choose a rejection reason.'); return; }
    setError('');
    decideVerification(request.id, decision === 'Approve' ? 'Approved' : 'Rejected', reason, note);
    setConfirm(false);
    router.replace('/administrator/verify');
  }
  return <Page><TopBar title="Review ID" back /><Heading title={request.name} subtitle={`${request.role} · submitted ${request.submitted}`} />
    {['Front of ID', 'Back of ID', 'Selfie'].map((label, index) => <Card key={label} title={label}><View accessibilityLabel={`${label}, private image preview`} style={{ minHeight: 150, borderRadius: 10, backgroundColor: '#E9E2D4', justifyContent: 'center', alignItems: 'center' }}><Text style={styles.bodySmall}>Private image preview</Text></View><Text style={styles.bodySmall}>Restricted reviewer view · no download available</Text></Card>)}
    <Card title="Profile details to compare"><Text style={styles.bodyText}>Name: {request.name}</Text><Text style={styles.bodyText}>Birthday: {request.birthday}</Text><Text style={styles.bodyText}>Role: {request.role}</Text><Text style={styles.bodyText}>Email: {user?.email || '—'}</Text></Card>
    <Text style={styles.fieldLabel}>Rejection reason</Text><Chips items={['Blurry image', 'Name mismatch', 'Expired ID', 'Selfie mismatch', 'Other']} active={reason} onSelect={setReason} />
    <Field label="Optional note to the user" placeholder="Add context" value={note} onChangeText={setNote} multiline />
    {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}<View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Button label="Approve" onPress={() => { setDecision('Approve'); setConfirm(true); }} /></View><View style={{ flex: 1 }}><Button label="Reject" variant="outline" onPress={() => { setDecision('Reject'); if (!reason) setError('Choose a rejection reason.'); else setConfirm(true); }} /></View></View>
    <Text style={styles.bodySmall}>Opening and deciding a review is recorded in the audit log. Images are private; this prototype uses placeholders and does not load documents.</Text>
    <Modal transparent animationType="fade" visible={confirm} onRequestClose={() => setConfirm(false)}><View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0007' }}><Card title={`${decision} this ID?`}><Text style={styles.bodyText}>{decision === 'Approve' ? 'The user verification status will change to Approved.' : `The user will be asked to resubmit. Reason: ${reason}`}</Text><Button label={`Confirm ${decision.toLowerCase()}`} onPress={submit} /><Button label="Cancel" variant="text" onPress={() => setConfirm(false)} /></Card></View></Modal>
  </Page>;
}

function ListingsQueue() {
  const { listings } = useAdmin();
  const params = useLocalSearchParams();
  const [status, setStatus] = useState(Array.isArray(params.status) ? params.status[0] : params.status || 'Under review');
  const visible = listings.filter((entry) => status === 'Reported' ? entry.reports > 0 : entry.status === status).sort((a, b) => (a.status === 'Under review' ? -1 : 0) - (b.status === 'Under review' ? -1 : 0));
  return <Page><TopBar title="Listings" /><Heading title="Listing moderation" subtitle="Listings under review appear first. Reported shows listings with open reports." /><Chips items={listingStatuses} active={status} onSelect={setStatus} />
    {visible.length ? visible.map((entry) => <Pressable key={entry.id} onPress={() => router.push({ pathname: '/administrator/listing-review', params: { listing: entry.id } })}><Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{entry.name}</Text><Badge label={entry.status} tone={badgeTone(entry.status)} /></View><Text style={styles.bodySmall}>By {entry.owner} · {entry.submitted}</Text>{entry.reports ? <Text style={{ color: colors.danger, fontFamily: fontFamilies.semibold, fontSize: 12 }}>{entry.reports} open report{entry.reports === 1 ? '' : 's'}</Text> : null}<Button label="Review listing" variant="outline" onPress={() => router.push({ pathname: '/administrator/listing-review', params: { listing: entry.id } })} /></Card></Pressable>) : <EmptyState title="Nothing in this list" detail="There are no listings in this moderation section." />}
  </Page>;
}

function ListingReview({ listingId }) {
  const { listings, users, decideListing } = useAdmin();
  const listing = listings.find((entry) => entry.id === listingId) || listings.find((entry) => entry.status === 'Under review') || listings[0];
  const owner = users.find((entry) => entry.id === listing?.ownerId);
  const [reason, setReason] = useState('');
  const [action, setAction] = useState('Reject');
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  if (!listing) return <Page><TopBar title="Review listing" back /><EmptyState title="Listing unavailable" detail="Select a listing from the moderation queue." /></Page>;
  function submit() {
    if (action !== 'Approve' && !reason.trim()) { setError('A reason is required.'); return; }
    decideListing(listing.id, action === 'Approve' ? 'Active' : action === 'Remove' ? 'Removed' : 'Rejected', reason.trim());
    setConfirm(false);
    router.replace('/administrator/listings');
  }
  return <Page><TopBar title="Review listing" back /><ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ width: '100%' }}>{['Photo 1', 'Photo 2', 'Photo 3'].map((label) => <View key={label} style={{ width: '100%', height: 210, borderRadius: 12, backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}><Text style={styles.bodySmall}>{label} · listing photo preview</Text></View>)}</ScrollView><View style={styles.inlineBetween}><Heading title={listing.name} subtitle={`By ${listing.owner}`} /><Badge label={listing.status} tone={badgeTone(listing.status)} /></View>
    <Card title="Listing details · read only"><Text style={styles.bodyText}>Species and breed: {listing.species} · {listing.breed}</Text><Text style={styles.bodyText}>Age, gender: {listing.age} · {listing.gender}</Text><Text style={styles.bodyText}>Health: {listing.health}</Text><Text style={styles.bodyText}>Location: {listing.location}</Text><Text style={styles.bodyText}>{listing.description}</Text></Card>
    <Card title="Pet Lister"><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{listing.owner}</Text><Badge label={owner?.idStatus === 'Approved' ? 'ID verified' : 'ID not verified'} tone={owner?.idStatus === 'Approved' ? 'success' : 'neutral'} /></View><Text style={styles.bodySmall}>{listing.reports} reports against this listing</Text><Button label="View user" variant="outline" onPress={() => router.push({ pathname: '/administrator/user-detail', params: { user: listing.ownerId } })} /></Card>
    <Field label="Reason (required for reject or remove; shown to lister)" placeholder="Explain what needs to change" value={reason} onChangeText={setReason} multiline />
    {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}<Button label="Approve listing" onPress={() => { setAction('Approve'); setConfirm(true); }} /><Button label="Reject listing" variant="outline" onPress={() => { setAction('Reject'); if (!reason.trim()) setError('Enter a reason before rejecting.'); else setConfirm(true); }} /><Button label="Remove listing" variant="text" disabled={!['Active', 'Reserved'].includes(listing.status)} onPress={() => { setAction('Remove'); if (!reason.trim()) setError('Enter a reason before removing.'); else setConfirm(true); }} />
    <Modal transparent animationType="fade" visible={confirm} onRequestClose={() => setConfirm(false)}><View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0007' }}><Card title={`${action} ${listing.name}?`}><Text style={styles.bodyText}>{action === 'Approve' ? 'This listing will become Active and visible to adopters.' : `This listing will be ${action.toLowerCase()} with feedback for the Pet Lister.`}</Text><Button label={`Confirm ${action.toLowerCase()}`} onPress={submit} /><Button label="Cancel" variant="text" onPress={() => setConfirm(false)} /></Card></View></Modal>
  </Page>;
}

function MoreScreen() {
  const [confirm, setConfirm] = useState(false);
  const links = [['Adoption monitoring', '/administrator/adoption-monitoring'], ['Reports and complaints', '/administrator/reports'], ['Analytics', '/administrator/analytics'], ['Audit logs', '/administrator/audit'], ['Create staff account', '/administrator/create-staff'], ['Profile and security', '/administrator/profile']];
  return <Page><TopBar title="More" /><Heading title="More tools" subtitle="Additional administration tools." />{links.map(([label, path]) => <Pressable key={label} onPress={() => router.push(path)}><Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={styles.cardTitle}>{label}</Text><Text style={{ color: colors.deep, fontSize: 20 }}>›</Text></Card></Pressable>)}{confirm ? <Card title="Log out?"><Text style={styles.bodyText}>Are you sure you want to log out?</Text><Button label="Log out" onPress={() => router.replace('/welcome')} /><Button label="Cancel" variant="text" onPress={() => setConfirm(false)} /></Card> : <Button label="Log out" variant="outline" onPress={() => setConfirm(true)} />}</Page>;
}

function AdoptionMonitoring() {
  const { adoptions } = useAdmin();
  const params = useLocalSearchParams();
  const [status, setStatus] = useState(Array.isArray(params.status) ? params.status[0] : params.status || 'Pending');
  const visible = adoptions.filter((item) => item.status === status);
  return <Page><TopBar title="Adoption monitoring" back /><Heading title="Adoption monitoring" subtitle="Read only. Pet Listers make adoption decisions; Admins monitor progress." /><Chips items={adoptionStatuses} active={status} onSelect={setStatus} />{visible.length ? visible.map((item) => <Pressable key={item.id} onPress={() => router.push({ pathname: '/administrator/adoption-record', params: { adoption: item.id } })}><Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{item.pet} · {item.adopter}</Text><Badge label={item.status} tone={badgeTone(item.status)} /></View><Text style={styles.bodySmall}>{item.adopter} → {item.lister} · Updated {item.updated}</Text><Button label="View record" variant="outline" onPress={() => router.push({ pathname: '/administrator/adoption-record', params: { adoption: item.id } })} /></Card></Pressable>) : <EmptyState title="No adoptions in this section" detail="Adoption records will appear here." />}</Page>;
}

function AdoptionRecord({ adoptionId }) {
  const { adoptions } = useAdmin();
  const item = adoptions.find((entry) => entry.id === adoptionId) || adoptions[0];
  if (!item) return <Page><TopBar title="Adoption record" back /><EmptyState title="Record unavailable" detail="Select a record from adoption monitoring." /></Page>;
  return <Page><TopBar title="Adoption record" back /><Heading title="Adoption record" subtitle="Read-only workflow record." /><Card title="Pet and parties"><Text style={styles.bodyText}>Pet: {item.pet}</Text><Button label="View listing" variant="outline" onPress={() => router.push({ pathname: '/administrator/listing-review', params: { listing: item.listingId } })} /><Text style={styles.bodyText}>Adopter: {item.adopter}</Text><Button label="View adopter" variant="outline" onPress={() => router.push({ pathname: '/administrator/user-detail', params: { user: item.adopterId } })} /><Text style={styles.bodyText}>Pet Lister: {item.lister}</Text><Button label="View Pet Lister" variant="outline" onPress={() => router.push({ pathname: '/administrator/user-detail', params: { user: item.listerId } })} /></Card><Card title="Progress"><Text style={styles.bodyText}>✓ Application submitted · {item.updated}</Text><Text style={styles.bodyText}>✓ Approved by Pet Lister</Text><Text style={styles.bodyText}>✓ Meetup held</Text><Text style={styles.bodyText}>{item.status === 'Adopted' ? '✓' : '○'} Adopted</Text></Card><Card title="Meetup"><Text style={styles.bodyText}>{item.meetup}</Text></Card><Card title="Applicant answers"><Text style={styles.bodyText}>Reason: {item.reason}</Text><Text style={styles.bodyText}>ID status at approval: {item.idAtApproval}</Text></Card></Page>;
}

function ReportsScreen() {
  const { reports } = useAdmin();
  const { escalatedIssues } = useSharedWorkflow();
  const [status, setStatus] = useState('Open');
  const [category, setCategory] = useState('All');
  const operations = escalatedIssues.map((issue) => ({ id: issue.id, reason: issue.type, type: 'Operational issue', item: issue.linked, reporter: issue.raisedBy, date: issue.raised, status: issue.adminStatus || 'Open', details: issue.description }));
  const visible = [...reports.map((item) => ({ ...item, category: 'Report' })), ...operations.map((item) => ({ ...item, category: 'Operational issue' }))]
    .filter((item) => item.status === status && (category === 'All' || item.category === category));
  return <Page><TopBar title="Reports and complaints" back /><Heading title="Reports and complaints" subtitle="Review reports and escalated operational issues." /><Text style={styles.fieldLabel}>Category</Text><Chips items={['All', 'Reports', 'Operational issues']} active={category === 'Report' ? 'Reports' : category === 'Operational issue' ? 'Operational issues' : category} onSelect={(value) => setCategory(value === 'Reports' ? 'Report' : value === 'Operational issues' ? 'Operational issue' : 'All')} /><Text style={styles.fieldLabel}>Status</Text><Chips items={reportStatuses} active={status} onSelect={setStatus} />{visible.length ? visible.map((item) => <Pressable key={`${item.category}-${item.id}`} onPress={() => router.push({ pathname: '/administrator/report-detail', params: item.category === 'Operational issue' ? { report: item.id, category: 'operational' } : { report: item.id } })}><Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{item.reason}</Text><Badge label={item.status} tone={badgeTone(item.status)} /></View><Text style={styles.bodySmall}>{item.category} · {item.item} · {item.reporter} · {item.date}</Text><Button label="Review" variant="outline" onPress={() => router.push({ pathname: '/administrator/report-detail', params: item.category === 'Operational issue' ? { report: item.id, category: 'operational' } : { report: item.id } })} /></Card></Pressable>) : <EmptyState title={category === 'Operational issue' ? 'No operational issues' : 'No reports'} detail={`There are no ${status.toLowerCase()} ${category === 'Operational issue' ? 'operational issues' : 'items'} here.`} />}</Page>;
}

function OperationalIssueReview({ issueId }) {
  const { escalatedIssues, updateEscalatedIssue } = useSharedWorkflow();
  const { addAudit } = useAdmin();
  const issue = escalatedIssues.find((item) => item.id === issueId);
  const [action, setAction] = useState('');
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  if (!issue) return <Page><TopBar title="Operational issue" back /><EmptyState title="Issue unavailable" detail="This escalated issue is not in the Admin queue." /></Page>;
  function close(status) {
    if (status === 'Resolved' && (!action || !note.trim())) { setError('Choose an action and add a resolution note.'); return; }
    updateEscalatedIssue(issue.id, status, action || 'No action', note.trim());
    addAudit(`Operational issue ${status.toLowerCase()}`, issue.linked, 'Reports');
    setConfirm('');
    router.replace('/administrator/reports');
  }
  return <Page><TopBar title="Operational issue" back /><Heading title={issue.type} subtitle={`Escalated by ${issue.raisedBy} · ${issue.raised}`} /><Card title="Issue details"><Text style={styles.bodyText}>Linked item: {issue.linked}</Text><Text style={styles.bodyText}>{issue.description}</Text><Badge label={issue.adminStatus || 'Open'} tone={badgeTone(issue.adminStatus || 'Open')} /></Card><Card title="Resolution"><Text style={styles.fieldLabel}>Action taken</Text><Chips items={['Warn user', 'Remove listing', 'Suspend user', 'No action']} active={action} onSelect={setAction} /><Field label="Resolution note" placeholder="Describe the action taken" value={note} onChangeText={setNote} multiline /></Card>{error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
    {(issue.adminStatus || 'Open') === 'Open' ? <Button label="Mark as in review" variant="outline" onPress={() => { updateEscalatedIssue(issue.id, 'In review'); addAudit('Operational issue marked in review', issue.linked, 'Reports'); }} /> : null}
    {(issue.adminStatus || 'Open') !== 'Resolved' && (issue.adminStatus || 'Open') !== 'Dismissed' ? <><Button label="Resolve issue" onPress={() => { if (!action || !note.trim()) { setError('Choose an action and add a resolution note.'); return; } setConfirm('Resolved'); }} /><Button label="Dismiss issue" variant="text" onPress={() => setConfirm('Dismissed')} /></> : <Text style={styles.bodySmall}>{issue.resolutionAction}: {issue.resolutionNote}</Text>}
    <Modal transparent animationType="fade" visible={Boolean(confirm)} onRequestClose={() => setConfirm('')}><View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0007' }}><Card title={`${confirm} operational issue?`}><Text style={styles.bodyText}>{confirm === 'Resolved' ? note : 'This issue will be dismissed from the Admin queue.'}</Text><Button label={`Confirm ${confirm?.toLowerCase()}`} onPress={() => close(confirm)} /><Button label="Cancel" variant="text" onPress={() => setConfirm('')} /></Card></View></Modal>
  </Page>;
}

function ReportDetail({ reportId }) {
  const { reports, listings, users, updateReport, resolveReport } = useAdmin();
  const report = reports.find((entry) => entry.id === reportId) || reports[0];
  const [action, setAction] = useState('');
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  if (!report) return <Page><TopBar title="Report" back /><EmptyState title="Report unavailable" detail="Select a report from the reports list." /></Page>;
  const itemName = report.type === 'Listing' ? listings.find((entry) => entry.id === report.itemId)?.name : users.find((entry) => entry.id === report.itemId)?.name;
  function resolve(status) {
    if (status === 'Resolved' && (!action || !note.trim())) { setError('Choose an action and add a resolution note.'); return; }
    resolveReport(report.id, status, action || 'No action', note.trim());
    setConfirm(false);
    router.replace('/administrator/reports');
  }
  return <Page><TopBar title="Report" back /><Heading title={report.reason} subtitle={`${report.type} · reported by ${report.reporter} · ${report.date}`} /><Card title="Report details"><Text style={styles.bodyText}>{report.details}</Text><Badge label={report.status} tone={badgeTone(report.status)} /></Card><Card title="Reported item"><Text style={styles.cardTitle}>{itemName || report.item}</Text><Text style={styles.bodySmall}>{report.type}</Text>{report.type === 'Listing' ? <Button label="Open listing" variant="outline" onPress={() => router.push({ pathname: '/administrator/listing-review', params: { listing: report.itemId } })} /> : <Button label="Open user" variant="outline" onPress={() => router.push({ pathname: '/administrator/user-detail', params: { user: report.itemId } })} />}</Card>
    <Card title="Resolution"><Text style={styles.fieldLabel}>Action taken</Text><Chips items={['Warn user', 'Remove listing', 'Suspend user', 'No action']} active={action} onSelect={setAction} /><Field label="Resolution note" placeholder="Describe the action taken" value={note} onChangeText={setNote} multiline /></Card>
    {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}<Button label="Mark as in review" variant="outline" onPress={() => { updateReport(report.id, { status: 'In review' }); router.replace('/administrator/reports'); }} /><Button label="Resolve report" onPress={() => { if (!action || !note.trim()) { setError('Choose an action and add a resolution note.'); return; } setError(''); setConfirm(true); }} /><Button label="Dismiss report" variant="text" onPress={() => setConfirm(true)} />
    <Modal transparent animationType="fade" visible={confirm} onRequestClose={() => setConfirm(false)}><View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0007' }}><Card title="Close this report?"><Text style={styles.bodyText}>The reporter will be notified of the outcome.</Text><Button label="Resolve" onPress={() => resolve('Resolved')} /><Button label="Dismiss" variant="outline" onPress={() => resolve('Dismissed')} /><Button label="Cancel" variant="text" onPress={() => setConfirm(false)} /></Card></View></Modal>
  </Page>;
}

function Analytics() {
  const { users, listings, adoptions, reports } = useAdmin();
  const [range, setRange] = useState('This month');
  return <Page><TopBar title="Analytics" back /><Heading title="Analytics" subtitle="Read-only activity summaries from prototype data." /><Text style={styles.fieldLabel}>Date range</Text><Chips items={['This month', 'Last 3 months', 'This year']} active={range} onSelect={setRange} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[['New users', users.length], ['New listings', listings.length], ['Applications', 3], ['Adoptions completed', adoptions.filter((entry) => entry.status === 'Adopted').length]].map(([label, count]) => <Card key={label} style={{ flexGrow: 1, minWidth: '45%' }}><Text style={styles.heading}>{count}</Text><Text style={styles.bodySmall}>{label}</Text></Card>)}</View><Card title="Users over time"><Text style={styles.bodySmall}>{range} · line chart preview</Text><Bars values={[2, 5, 4, 7, 5, 9]} /></Card><Card title="Adoptions by month"><Text style={styles.bodySmall}>{range} · bar chart preview</Text><Bars values={[1, 3, 2, 4, 5, adoptions.filter((entry) => entry.status === 'Adopted').length]} /></Card><Card title="Listings by species"><Text style={styles.bodySmall}>Dog 1 · Cat 1 · Rabbit 1 · Bird 0 · Other 0</Text><Bars values={[1, 1, 1, 0, 0, 0]} /></Card><Text style={styles.bodySmall}>Charts and counts use sample data; database analytics are not connected.</Text><Text style={styles.bodySmall}>Reports: {reports.length}</Text></Page>;
}

function AuditLogs() {
  const { auditLogs } = useAdmin();
  const [type, setType] = useState('All');
  const [limit, setLimit] = useState(4);
  const visible = auditLogs.filter((entry) => type === 'All' || entry.type === type).slice(0, limit);
  return <Page><TopBar title="Audit logs" back /><Heading title="Audit logs" subtitle="Read-only activity history. Entries cannot be edited, deleted, or exported." /><Chips items={auditTypes} active={type} onSelect={setType} />{visible.length ? visible.map((entry) => <Card key={entry.id}><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{entry.admin}</Text><Badge label={entry.type} /></View><Text style={styles.bodyText}>{entry.action} · {entry.target}</Text><Text style={styles.bodySmall}>{entry.date}</Text></Card>) : <EmptyState title="No audit entries" detail="Logged Admin actions will appear here." />}{visible.length < auditLogs.filter((entry) => type === 'All' || entry.type === type).length ? <Button label="Load more" variant="outline" onPress={() => setLimit((current) => current + 4)} /> : null}</Page>;
}

function CreateStaff() {
  const { addStaff } = useAdmin();
  const [values, setValues] = useState({ firstName: '', lastName: '', email: '', role: 'Manager' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  function submit() {
    if (!values.firstName.trim() || !values.lastName.trim() || !/^\S+@\S+\.\S+$/.test(values.email.trim())) { setError('Enter a first name, last name, and valid email address.'); return; }
    addStaff({ name: `${values.firstName.trim()} ${values.lastName.trim()}`, email: values.email.trim(), role: values.role });
    setError('');
    setNotice(`Invitation preview created for ${values.email.trim()}. No email was sent.`);
  }
  return <Page><TopBar title="Create staff account" back /><Heading title="Invite staff" subtitle="Admin and Manager accounts are provisioned by an Admin." /><Card><Field label="First name" placeholder="First name" value={values.firstName} onChangeText={(value) => set('firstName', value)} /><Field label="Last name" placeholder="Last name" value={values.lastName} onChangeText={(value) => set('lastName', value)} /><Field label="Email" placeholder="name@example.com" autoCapitalize="none" keyboardType="email-address" value={values.email} onChangeText={(value) => set('email', value)} /><Text style={styles.fieldLabel}>Role</Text><Chips items={['Manager', 'Admin']} active={values.role} onSelect={(value) => set('role', value)} /></Card><Card title="Permissions"><Text style={styles.bodyText}>Manager: adoption monitoring, meetups, listing monitoring, operational issues, and summaries.</Text><Text style={styles.bodyText}>Admin: user accounts, identity review, listing moderation, reports, audit logs, and staff.</Text></Card>{error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}{notice ? <Text style={{ color: colors.success, fontFamily: fontFamilies.semibold }}>{notice}</Text> : null}<Button label="Send invite" onPress={submit} /><Text style={styles.bodySmall}>The new staff member would receive an email and set a password on first login when auth is connected.</Text></Page>;
}

function ProfileSecurity() {
  const [confirm, setConfirm] = useState(false);
  return <Page><TopBar title="Profile and security" back /><Card><View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: colors.sand, justifyContent: 'center', alignItems: 'center' }}><Text style={styles.cardTitle}>CA</Text></View><Text style={styles.cardTitle}>Casey Admin</Text><Text style={styles.bodySmall}>Administrator · admin@example.com</Text></Card><Card title="Security"><Text style={styles.bodyText}>Last login: Dec 3, 2026 · 9:00 AM</Text><Button label="Change password" variant="outline" onPress={() => router.push('/forgot-password')} /></Card>{confirm ? <Card title="Log out?"><Text style={styles.bodyText}>Are you sure you want to log out?</Text><Button label="Log out" onPress={() => router.replace('/welcome')} /><Button label="Cancel" variant="text" onPress={() => setConfirm(false)} /></Card> : <Button label="Log out" variant="outline" onPress={() => setConfirm(true)} />}</Page>;
}

/** @param {{ screen?: string }} props */
export default function AdminScreens({ screen: screenProp }) {
  const params = useLocalSearchParams();
  const routeScreen = Array.isArray(params.screen) ? params.screen[0] : params.screen;
  const screen = screenProp || routeScreen || 'overview';
  const userId = Array.isArray(params.user) ? params.user[0] : params.user;
  const listingId = Array.isArray(params.listing) ? params.listing[0] : params.listing;
  const adoptionId = Array.isArray(params.adoption) ? params.adoption[0] : params.adoption;
  const reportId = Array.isArray(params.report) ? params.report[0] : params.report;
  const category = Array.isArray(params.category) ? params.category[0] : params.category;
  if (screen === 'overview') return <AdminOverview />;
  if (screen === 'users') return <UsersScreen />;
  if (screen === 'user-detail') return <UserDetail userId={userId} />;
  if (screen === 'verify') return <VerificationQueue />;
  if (screen === 'id-review') return <IdReview userId={userId} />;
  if (screen === 'listings') return <ListingsQueue />;
  if (screen === 'listing-review') return <ListingReview listingId={listingId} />;
  if (screen === 'more') return <MoreScreen />;
  if (screen === 'adoption-monitoring') return <AdoptionMonitoring />;
  if (screen === 'adoption-record') return <AdoptionRecord adoptionId={adoptionId} />;
  if (screen === 'reports') return <ReportsScreen />;
  if (screen === 'report-detail' && category === 'operational') return <OperationalIssueReview issueId={reportId} />;
  if (screen === 'report-detail') return <ReportDetail reportId={reportId} />;
  if (screen === 'analytics') return <Analytics />;
  if (screen === 'audit') return <AuditLogs />;
  if (screen === 'create-staff') return <CreateStaff />;
  if (screen === 'profile') return <ProfileSecurity />;
  return <Page><TopBar title="Admin" back /><EmptyState title="Screen unavailable" detail="This Admin screen is not part of the current prototype." /><Button label="Return to overview" onPress={() => router.replace('/administrator')} /></Page>;
}
