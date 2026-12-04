import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useManager } from '../context/ManagerContext';
import { useSharedWorkflow } from '../context/SharedWorkflowContext';
import { Badge, Button, Card, Chips, EmptyState, Field, Heading, Page, SectionTitle, TopBar, colors, fontFamilies, styles } from './ui';

const adoptionTabs = ['In progress', 'Pending', 'Completed', 'Fell through'];
const meetupTabs = ['Proposed', 'Scheduled', 'Done', 'No-show'];
const issueTabs = ['Open', 'Escalated', 'Resolved'];
const issueTypes = ['No-show', 'Stalled adoption', 'Unresponsive lister', 'Listing problem', 'Other'];
const attentionListings = ['Needs attention', 'Active', 'Reserved', 'All'];
const badgeTone = (status) => ['Completed', 'Done', 'Resolved', 'Active'].includes(status) ? 'success' : ['Fell through', 'No-show', 'Escalated'].includes(status) ? 'danger' : 'brand';

function MiniBars({ values, labels }) {
  const max = Math.max(1, ...values);
  return <View accessibilityLabel="Bar chart preview" style={{ height: 130, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingTop: 10 }}>
    {values.map((value, index) => <View key={`${labels[index]}-${index}`} style={{ alignItems: 'center', gap: 5 }}><View style={{ width: 25, height: `${Math.max(12, (value / max) * 100)}%`, backgroundColor: index === values.length - 1 ? colors.coral : colors.brand, borderTopLeftRadius: 5, borderTopRightRadius: 5 }} /><Text style={styles.bodySmall}>{labels[index]}</Text></View>)}
  </View>;
}

function ManagerOverview() {
  const { adoptions, meetups, listings, issues, events } = useManager();
  const inProgress = adoptions.filter((item) => item.status === 'In progress').length;
  const pending = adoptions.filter((item) => item.status === 'Pending').length;
  const upcoming = meetups.filter((item) => ['Proposed', 'Scheduled'].includes(item.status)).length;
  const openIssues = issues.filter((item) => ['Open', 'Escalated'].includes(item.status)).length;
  const attention = listings.filter((item) => item.reason);
  const cards = [['Adoptions in progress', inProgress, '/manager/adoptions?status=In%20progress'], ['Pending tasks', pending + openIssues, '/manager/issues'], ['Upcoming meetups', upcoming, '/manager/meetups'], ['Open issues', openIssues, '/manager/issues']];
  return <Page><Heading eyebrow="Manager" title="Manager overview" subtitle="Coordinate adoption activity and resolve operational issues." />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{cards.map(([label, count, path]) => <Pressable key={label} onPress={() => router.push(path)} style={{ width: '48%', flexGrow: 1 }}><Card style={{ minHeight: 80, justifyContent: 'center' }}><Text style={{ color: colors.deep, fontFamily: fontFamilies.bold, fontSize: 22 }}>{count}</Text><Text style={styles.bodySmall}>{label}</Text></Card></Pressable>)}</View>
    <SectionTitle title="Needs attention" action="View listings" onPress={() => router.push('/manager/listings?filter=Needs%20attention')} />
    {attention.slice(0, 2).map((item) => <Pressable key={item.id} onPress={() => router.push({ pathname: '/manager/listing-monitor', params: { listing: item.id } })}><Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{item.pet}</Text><Badge label="Attention" tone="brand" /></View><Text style={styles.bodySmall}>{item.reason} · {item.updated}</Text></Card></Pressable>)}
    <SectionTitle title="Upcoming meetups" action="See all" onPress={() => router.push('/manager/meetups')} />
    {meetups.filter((item) => ['Proposed', 'Scheduled'].includes(item.status)).slice(0, 2).map((item) => <Pressable key={item.id} onPress={() => router.push({ pathname: '/manager/meetup-detail', params: { meetup: item.id } })}><Card><Text style={styles.cardTitle}>{item.pet} with {item.adopter}</Text><Text style={styles.bodySmall}>{item.date}, {item.time} · {item.place}</Text><Badge label={item.status} tone={badgeTone(item.status)} /></Card></Pressable>)}
    <SectionTitle title="Recent activity" />
    {events.length ? events.slice(0, 3).map((event) => <Card key={event.id}><Text style={styles.bodyText}>{event.label}</Text><Text style={styles.bodySmall}>{event.time}</Text></Card>) : <Card><Text style={styles.bodySmall}>Adoption and meetup updates will appear here.</Text></Card>}
  </Page>;
}

function Adoptions() {
  const { adoptions } = useManager();
  const params = useLocalSearchParams();
  const [status, setStatus] = useState(Array.isArray(params.status) ? params.status[0] : params.status || 'In progress');
  const visible = adoptions.filter((item) => item.status === status);
  return <Page><TopBar title="Adoptions" /><Heading title="Adoptions" subtitle="Coordinate progress; approval stays with the Pet Lister." /><Chips items={adoptionTabs} active={status} onSelect={setStatus} />{visible.length ? visible.map((item) => <Pressable key={item.id} onPress={() => router.push({ pathname: '/manager/adoption-detail', params: { adoption: item.id } })}><Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{item.pet} · {item.adopter} → {item.lister}</Text><Badge label={item.status} tone={badgeTone(item.status)} /></View><Text style={styles.bodySmall}>Updated {item.updated}</Text><Button label="View coordination" variant="outline" onPress={() => router.push({ pathname: '/manager/adoption-detail', params: { adoption: item.id } })} /></Card></Pressable>) : <EmptyState title="No adoptions in this section" detail={`${status} records will appear here.`} />}</Page>;
}

function AdoptionDetail({ adoptionId }) {
  const { adoptions, meetups, updateAdoption, recordEvent } = useManager();
  const adoption = adoptions.find((item) => item.id === adoptionId) || adoptions[0];
  const meetup = meetups.find((item) => item.id === adoption?.meetupId);
  const [note, setNote] = useState(adoption?.note || '');
  const [notice, setNotice] = useState('');
  if (!adoption) return <Page><TopBar title="Adoption coordination" back /><EmptyState title="Record unavailable" detail="Select an adoption from the list." /></Page>;
  return <Page><TopBar title="Adoption coordination" back /><Heading title={adoption.pet} subtitle="Parties · names only" /><Card title="Parties"><Text style={styles.bodyText}>Pet: {adoption.pet}</Text><Text style={styles.bodyText}>Adopter: {adoption.adopter}</Text><Text style={styles.bodyText}>Pet Lister: {adoption.lister}</Text></Card>
    <Card title="Progress"><Text style={styles.bodyText}>✓ Application submitted · {adoption.submitted}</Text><Text style={styles.bodyText}>{adoption.approved ? `✓ Approved by lister · ${adoption.approved}` : '○ Awaiting Pet Lister review'}</Text><Text style={styles.bodyText}>{meetup?.status === 'Done' ? '✓ Meetup held' : '○ Meetup held'}</Text><Text style={styles.bodyText}>{adoption.status === 'Completed' ? '✓ Adopted' : '○ Adopted'}</Text></Card>
    <Card title="Meetup"><Text style={styles.bodyText}>{meetup ? `${meetup.date}, ${meetup.time} · ${meetup.place}` : 'Not scheduled'}</Text></Card>
    <Card title="Coordination"><Field label="Coordination note" placeholder="Add a note to this record" value={note} onChangeText={setNote} multiline /><Button label="Save note" onPress={() => { updateAdoption(adoption.id, { note }); recordEvent(`Coordination note updated · ${adoption.pet}`); setNotice('Note saved to this local record.'); }} /></Card>
    {notice ? <Text style={{ color: colors.success, fontFamily: fontFamilies.semibold }}>{notice}</Text> : null}
    <Button label="Remind Pet Lister" variant="outline" onPress={() => { recordEvent(`Reminder sent to Pet Lister · ${adoption.pet}`); setNotice('Reminder notification preview created for the Pet Lister.'); }} /><Button label="Remind adopter" variant="outline" onPress={() => { recordEvent(`Reminder sent to adopter · ${adoption.pet}`); setNotice('Reminder notification preview created for the adopter.'); }} />
    <Button label="Flag issue" variant="text" onPress={() => router.push({ pathname: '/manager/issue-new', params: { linked: `${adoption.pet} · adoption`, description: adoption.reason, type: 'Stalled adoption' } })} />
    <Text style={styles.bodySmall}>Managers coordinate only. They cannot approve or reject applications, and contact details are not shown.</Text>
  </Page>;
}

function Meetups() {
  const { meetups } = useManager();
  const [status, setStatus] = useState('Proposed');
  const visible = meetups.filter((item) => item.status === status);
  return <Page><TopBar title="Meetups" /><Heading title="Meetups" subtitle="Coordinate scheduled meetings and follow up on outcomes." /><Chips items={meetupTabs} active={status} onSelect={setStatus} />{visible.length ? visible.map((item) => <Pressable key={item.id} onPress={() => router.push({ pathname: '/manager/meetup-detail', params: { meetup: item.id } })}><Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{item.pet} with {item.adopter}</Text><Badge label={item.status} tone={badgeTone(item.status)} /></View><Text style={styles.bodySmall}>{item.date}, {item.time} · {item.place}</Text><Button label="View meetup" variant="outline" onPress={() => router.push({ pathname: '/manager/meetup-detail', params: { meetup: item.id } })} /></Card></Pressable>) : <EmptyState title="No meetups here" detail={`There are no ${status.toLowerCase()} meetups.`} />}</Page>;
}

function MapPreview({ label }) {
  return <View accessibilityLabel="Meetup place map preview" style={{ height: 180, backgroundColor: '#E9E2D4', borderRadius: 12, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}><View style={{ position: 'absolute', width: '90%', height: 20, borderTopWidth: 8, borderTopColor: colors.white, transform: [{ rotate: '-18deg' }] }} /><View style={{ position: 'absolute', width: '95%', height: 18, borderTopWidth: 8, borderTopColor: colors.white, transform: [{ rotate: '26deg' }] }} /><Text style={{ color: colors.deep, fontSize: 23 }}>📍</Text><Text style={styles.bodySmall}>{label}</Text></View>;
}

function MeetupDetail({ meetupId }) {
  const { meetups, updateMeetup, updateAdoption, recordEvent } = useManager();
  const workflow = useSharedWorkflow();
  const meetup = meetups.find((item) => item.id === meetupId) || meetups[0];
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState('');
  if (!meetup) return <Page><TopBar title="Meetup details" back /><EmptyState title="Meetup unavailable" detail="Select a meetup from the list." /></Page>;
  const sharedProposal = workflow.meetupProposals.find((item) => item.meetupId === meetup.id);
  const displayedTime = sharedProposal?.response || sharedProposal || meetup.proposedTime || meetup;
  const canClose = Boolean(meetup.past);
  function mark(status) {
    updateMeetup(meetup.id, { status });
    if (status === 'No-show' && meetup.adoptionId) updateAdoption(meetup.adoptionId, { status: 'Fell through', updated: new Date().toLocaleDateString() });
    if (status === 'Done') recordEvent(`Meetup marked done · ${meetup.pet}`);
    if (status === 'No-show') recordEvent(`Meetup marked no-show · ${meetup.pet}`);
    setNotice(`Meetup marked ${status.toLowerCase()}.`);
    setConfirm('');
  }
  return <Page><TopBar title="Meetup details" back /><Heading title="Meetup details" subtitle={meetup.status} /><Card><Text style={styles.bodyText}>Pet: {meetup.pet}</Text><Text style={styles.bodyText}>Adopter: {meetup.adopter}</Text><Text style={styles.bodyText}>Pet Lister: {meetup.lister}</Text><Text style={styles.bodyText}>When: {displayedTime.date}, {displayedTime.time}</Text><Text style={styles.bodyText}>Where: {displayedTime.place}</Text>{sharedProposal ? <><Badge label={sharedProposal.status} tone={sharedProposal.status === 'Confirmed' ? 'success' : 'brand'} />{sharedProposal.response ? <Text style={styles.bodySmall}>Adopter suggested this time · awaiting lister response</Text> : <Text style={styles.bodySmall}>The proposal is visible in the adopter’s application status.</Text>}</> : null}<Badge label={meetup.status} tone={badgeTone(meetup.status)} /></Card><MapPreview label={displayedTime.place} />
    {notice ? <Text style={{ color: colors.success, fontFamily: fontFamilies.semibold }}>{notice}</Text> : null}
    <Button label="Remind both participants" variant="outline" onPress={() => { recordEvent(`Reminder sent to both participants · ${meetup.pet}`); setNotice('Reminder notification preview created for both participants.'); }} />
    {['Proposed', 'Scheduled'].includes(meetup.status) ? <Button label="Propose new time" variant="outline" onPress={() => router.push({ pathname: '/manager/meetup-propose', params: { meetup: meetup.id } })} /> : null}
    {canClose && ['Proposed', 'Scheduled'].includes(meetup.status) ? <><Button label="Mark done" onPress={() => setConfirm('Done')} /><Button label="Mark no-show" variant="outline" onPress={() => setConfirm('No-show')} /></> : null}
    {!canClose && ['Proposed', 'Scheduled'].includes(meetup.status) ? <Text style={styles.bodySmall}>Mark done and no-show become available after the meetup time has passed.</Text> : null}
    <Button label="Flag issue" variant="text" onPress={() => router.push({ pathname: '/manager/issue-new', params: { linked: `${meetup.pet} · meetup`, type: 'No-show', description: `Follow up on the meetup scheduled for ${meetup.date}.` } })} />
    <Text style={styles.bodySmall}>Meetup records cannot be deleted.</Text>
    <Modal transparent animationType="fade" visible={Boolean(confirm)} onRequestClose={() => setConfirm('')}><View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0007' }}><Card title={`Mark meetup ${confirm?.toLowerCase()}?`}><Text style={styles.bodyText}>This update will appear in the coordination record.</Text><Button label={`Confirm ${confirm?.toLowerCase()}`} onPress={() => mark(confirm)} /><Button label="Cancel" variant="text" onPress={() => setConfirm('')} /></Card></View></Modal>
  </Page>;
}

function ProposeNewTime({ meetupId }) {
  const { meetups, proposeNewTime, recordEvent } = useManager();
  const workflow = useSharedWorkflow();
  const meetup = meetups.find((item) => item.id === meetupId) || meetups[0];
  const [date, setDate] = useState(meetup?.date || '');
  const [time, setTime] = useState(meetup?.time || '');
  const [place, setPlace] = useState(meetup?.place || '');
  const [error, setError] = useState('');
  if (!meetup) return <Page><TopBar title="Propose new time" back /><EmptyState title="Meetup unavailable" detail="Select a meetup before proposing a change." /></Page>;
  return <Page><TopBar title="Propose new time" back /><Heading title="Propose a new time" subtitle={`For ${meetup.pet} with ${meetup.adopter}. The adopter must confirm the proposal.`} /><Card><Text style={styles.cardTitle}>{meetup.pet} · {meetup.lister}</Text><Field label="Date" placeholder="MM / DD / YYYY" value={date} onChangeText={setDate} /><Field label="Time" placeholder="e.g. 2:00 PM" value={time} onChangeText={setTime} /><Field label="Place" placeholder="Public meetup place" value={place} onChangeText={setPlace} /></Card>{error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}<Button label="Send proposal" onPress={() => { if (!date.trim() || !time.trim() || !place.trim()) { setError('Enter a date, time, and place.'); return; } const proposal = { meetupId: meetup.id, adoptionId: meetup.adoptionId, pet: meetup.pet, adopter: meetup.adopter, lister: meetup.lister, date, time, place }; proposeNewTime(meetup.id, { date, time, place }); workflow.proposeMeetupTime(proposal); recordEvent(`New meetup time proposed · ${meetup.pet}`); router.replace({ pathname: '/manager/meetup-detail', params: { meetup: meetup.id } }); }} /></Page>;
}

function ListingsMonitor() {
  const { listings } = useManager();
  const params = useLocalSearchParams();
  const [filter, setFilter] = useState(Array.isArray(params.filter) ? params.filter[0] : params.filter || 'Needs attention');
  const visible = listings.filter((item) => filter === 'All' || (filter === 'Needs attention' ? Boolean(item.reason) : item.status === filter)).sort((a, b) => Number(Boolean(b.reason)) - Number(Boolean(a.reason)));
  return <Page><TopBar title="Listing monitor" /><Heading title="Listing monitor" subtitle="Read-only view. Admins review, approve, reject, or remove listings." /><Chips items={attentionListings} active={filter} onSelect={setFilter} />{visible.length ? visible.map((item) => <Pressable key={item.id} onPress={() => router.push({ pathname: '/manager/listing-monitor', params: { listing: item.id } })}><Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{item.pet}</Text><Badge label={item.reason ? 'Attention' : item.status} tone={item.reason ? 'brand' : badgeTone(item.status)} /></View><Text style={styles.bodySmall}>By {item.lister} · {item.status}</Text>{item.reason ? <Text style={styles.bodySmall}>Reason: {item.reason}</Text> : null}<Button label="View listing" variant="outline" onPress={() => router.push({ pathname: '/manager/listing-monitor', params: { listing: item.id } })} /></Card></Pressable>) : <EmptyState title="No listings here" detail="Listings matching this filter will appear here." />}</Page>;
}

function ListingMonitorDetail({ listingId }) {
  const { listings } = useManager();
  const listing = listings.find((item) => item.id === listingId) || listings[0];
  if (!listing) return <Page><TopBar title="Listing monitor" back /><EmptyState title="Listing unavailable" detail="Select a listing to continue." /></Page>;
  return <Page><TopBar title="Listing monitor" back /><Heading title={listing.pet} subtitle="Read-only listing summary" /><Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{listing.species}</Text><Badge label={listing.status} tone={badgeTone(listing.status)} /></View><Text style={styles.bodyText}>Pet Lister: {listing.lister}</Text><Text style={styles.bodyText}>Location: {listing.location}</Text><Text style={styles.bodyText}>{listing.description}</Text><Text style={styles.bodySmall}>Last updated: {listing.updated}</Text>{listing.reason ? <Text style={{ color: colors.deep, fontFamily: fontFamilies.semibold }}>Needs attention: {listing.reason}</Text> : null}</Card><Button label="Flag issue" onPress={() => router.push({ pathname: '/manager/issue-new', params: { linked: `${listing.pet} · listing`, type: 'Listing problem', description: listing.reason || 'Review this listing.' } })} /><Text style={styles.bodySmall}>Managers cannot approve, reject, edit, or remove listings.</Text></Page>;
}

function IssuesList() {
  const { issues } = useManager();
  const { escalatedIssues, escalateIssue } = useSharedWorkflow();
  const [status, setStatus] = useState('Open');
  useEffect(() => {
    issues.filter((item) => item.status === 'Escalated').forEach((item) => escalateIssue(item));
  }, [issues, escalateIssue]);
  const managerStatus = (item) => escalatedIssues.find((shared) => shared.id === item.id)?.managerStatus || item.status;
  const visible = issues.filter((item) => managerStatus(item) === status);
  return <Page><TopBar title="Operational issues" back /><View style={styles.inlineBetween}><Heading title="Operational issues" subtitle="Track coordination issues and escalate when needed." /></View><Chips items={issueTabs} active={status} onSelect={setStatus} /><Button label="Raise issue" onPress={() => router.push('/manager/issue-new')} />{visible.length ? visible.map((issue) => <Pressable key={issue.id} onPress={() => router.push({ pathname: '/manager/issue-detail', params: { issue: issue.id } })}><Card><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{issue.type}</Text><Badge label={managerStatus(issue)} tone={badgeTone(managerStatus(issue))} /></View><Text style={styles.bodySmall}>{issue.linked} · Raised {issue.raised}</Text><Text style={styles.bodyText}>{issue.description}</Text><Button label="View issue" variant="outline" onPress={() => router.push({ pathname: '/manager/issue-detail', params: { issue: issue.id } })} /></Card></Pressable>) : <EmptyState title="No issues here" detail={`There are no ${status.toLowerCase()} issues.`} />}</Page>;
}

function IssueForm({ issueId = null, linkedParam = '', typeParam = '', descriptionParam = '' }) {
  const { issues, addIssue, updateIssue, addNote, recordEvent } = useManager();
  const workflow = useSharedWorkflow();
  const existing = issues.find((item) => item.id === issueId);
  const [type, setType] = useState(existing?.type || typeParam || 'No-show');
  const [linked, setLinked] = useState(existing?.linked || linkedParam || '');
  const [description, setDescription] = useState(existing?.description || descriptionParam || '');
  const [note, setNote] = useState('');
  const [resolution, setResolution] = useState(existing?.resolutionNote || '');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmResolve, setConfirmResolve] = useState(false);
  const sharedIssue = workflow.escalatedIssues.find((item) => item.id === issueId);
  const displayedStatus = sharedIssue?.managerStatus || existing?.status;
  if (existing) {
    const currentId = existing.id;
    return <Page><TopBar title="Issue details" back /><Heading title={existing.type} subtitle={`Raised ${existing.raised} · ${existing.raisedBy}`} /><Card><Text style={styles.bodyText}>Linked item: {existing.linked}</Text><Text style={styles.bodyText}>{existing.description}</Text><Badge label={displayedStatus} tone={badgeTone(displayedStatus)} /></Card><Card title="History"><Text style={styles.bodySmall}>Raised {existing.raised} by {existing.raisedBy}</Text>{existing.notes.map((item, index) => <Text key={`${currentId}-${index}`} style={styles.bodyText}>Note added · {item}</Text>)}{existing.resolutionNote ? <Text style={styles.bodyText}>Resolution note · {existing.resolutionNote}</Text> : null}{sharedIssue?.resolutionNote ? <Text style={styles.bodyText}>Admin resolution · {sharedIssue.resolutionNote}</Text> : null}</Card>
      {displayedStatus !== 'Resolved' ? <><Field label="Add note" placeholder="Add a coordination note" value={note} onChangeText={setNote} multiline /><Button label="Save note" variant="outline" disabled={!note.trim()} onPress={() => { addNote(existing.id, note.trim()); setNote(''); setNotice('Note added to issue history.'); }} />{!sharedIssue ? <Button label="Escalate to Admin" variant="outline" onPress={() => { updateIssue(existing.id, { status: 'Escalated' }); workflow.escalateIssue(existing); recordEvent(`Issue escalated to Admin · ${existing.type}`); setNotice('Issue added to the Admin reports queue under Operational issues.'); }} /> : null}<Field label="Resolution note (required)" placeholder="Explain how this issue was resolved" value={resolution} onChangeText={setResolution} multiline /><Button label="Resolve issue" disabled={!resolution.trim()} onPress={() => setConfirmResolve(true)} /></> : null}
      {notice ? <Text style={{ color: colors.success, fontFamily: fontFamilies.semibold }}>{notice}</Text> : null}<Modal transparent animationType="fade" visible={confirmResolve} onRequestClose={() => setConfirmResolve(false)}><View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0007' }}><Card title="Resolve issue?"><Text style={styles.bodyText}>{resolution}</Text><Button label="Confirm resolution" onPress={() => { updateIssue(existing.id, { status: 'Resolved', resolutionNote: resolution.trim() }); if (sharedIssue) workflow.updateEscalatedIssue(existing.id, 'Resolved', 'Manager follow-up', resolution.trim(), 'Manager'); recordEvent(`Issue resolved · ${existing.type}`); setConfirmResolve(false); setNotice('Issue resolved.'); }} /><Button label="Cancel" variant="text" onPress={() => setConfirmResolve(false)} /></Card></View></Modal></Page>;
  }
  function submit() {
    if (!type || !linked.trim() || !description.trim()) { setError('Select an issue type, linked item, and add a description.'); return; }
    const item = { type, linked: linked.trim(), description: description.trim() };
    const id = addIssue(item);
    recordEvent(`Operational issue raised · ${type}`);
    router.replace({ pathname: '/manager/issue-detail', params: { issue: id } });
  }
  return <Page><TopBar title="Raise issue" back /><Heading title="Raise an operational issue" subtitle="Record an issue for coordination or Admin review." /><Card><Text style={styles.fieldLabel}>Type</Text><Chips items={issueTypes} active={type} onSelect={setType} /><Field label="Linked item" placeholder="Pet, adoption, or meetup" value={linked} onChangeText={setLinked} /><Field label="Description" placeholder="Describe what needs attention" value={description} onChangeText={setDescription} multiline /><Badge label="Status: Open" /></Card>{error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}{notice ? <Text style={{ color: colors.success, fontFamily: fontFamilies.semibold }}>{notice}</Text> : null}<Button label="Create issue" onPress={submit} /></Page>;
}

function More() {
  const [confirm, setConfirm] = useState(false);
  const links = [['User activity', '/manager/activity'], ['Summaries', '/manager/summaries'], ['Operational issues', '/manager/issues'], ['Profile and security', '/manager/profile']];
  return <Page><TopBar title="More" /><Heading title="More tools" subtitle="Manager coordination and account tools." />{links.map(([label, path]) => <Pressable key={label} onPress={() => router.push(path)}><Card style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={styles.cardTitle}>{label}</Text><Text style={{ color: colors.deep, fontSize: 20 }}>›</Text></Card></Pressable>)}{confirm ? <Card title="Log out?"><Text style={styles.bodyText}>Are you sure you want to log out?</Text><Button label="Log out" onPress={() => router.replace('/welcome')} /><Button label="Cancel" variant="text" onPress={() => setConfirm(false)} /></Card> : <Button label="Log out" variant="outline" onPress={() => setConfirm(true)} />}</Page>;
}

function UserActivity() {
  const { activity } = useManager();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('All');
  const visible = activity.filter((item) => (role === 'All' || (role === 'Adopters' && item.role === 'Adopter') || (role === 'Listers' && item.role === 'Pet Lister')) && item.name.toLowerCase().includes(search.toLowerCase()));
  return <Page><TopBar title="User activity" back /><Heading title="User activity" subtitle="Read-only activity summary. Private account details are hidden." /><Field label="Search users" placeholder="Search by name" value={search} onChangeText={setSearch} /><Chips items={['All', 'Adopters', 'Listers']} active={role} onSelect={setRole} />{visible.length ? visible.map((item) => <Card key={item.id}><View style={styles.inlineBetween}><Text style={styles.cardTitle}>{item.name}</Text><Badge label={item.role} /></View><Text style={styles.bodySmall}>Last active · {item.lastActive}</Text><Text style={styles.bodySmall}>Listings {item.listings} · Applications {item.applications}</Text></Card>) : <EmptyState title="No activity found" detail="Try another name or role." />}<Text style={styles.bodySmall}>This view does not include email, phone, address, or ID documents.</Text></Page>;
}

function Summaries() {
  const { adoptions, listings, meetups } = useManager();
  const [range, setRange] = useState('This month');
  const counts = {
    'Adoptions completed': adoptions.filter((item) => item.status === 'Completed').length,
    'In progress': adoptions.filter((item) => item.status === 'In progress').length,
    'Fell through': adoptions.filter((item) => item.status === 'Fell through').length,
    'Active listings': listings.filter((item) => item.status === 'Active').length,
    'Meetups held': meetups.filter((item) => item.status === 'Done').length,
    'No-shows': meetups.filter((item) => item.status === 'No-show').length,
  };
  return <Page><TopBar title="Summaries" back /><Heading title="Summaries" subtitle="Operational counts for adoptions, listings, and meetups." /><Text style={styles.fieldLabel}>Date range</Text><Chips items={['This month', 'Last 3 months', 'This year']} active={range} onSelect={setRange} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{Object.entries(counts).map(([label, count]) => <Card key={label} style={{ minWidth: '45%', flexGrow: 1 }}><Text style={styles.heading}>{count}</Text><Text style={styles.bodySmall}>{label}</Text></Card>)}</View><Card title="Adoptions by month"><Text style={styles.bodySmall}>{range} · preview</Text><MiniBars values={[1, 2, 1, 3, 2, counts['Adoptions completed']]} labels={['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']} /></Card><Card title="Listings by status"><Text style={styles.bodySmall}>Active, reserved, and other monitored listings</Text><MiniBars values={[counts['Active listings'], 2, 1, 1, 0, 1]} labels={['Active', 'Res.', 'Review', 'Hold', 'Issue', 'Other']} /></Card><Text style={styles.bodySmall}>No user or ID statistics are shown in Manager summaries.</Text></Page>;
}

function ProfileSecurity() {
  const [confirm, setConfirm] = useState(false);
  return <Page><TopBar title="Profile and security" back /><Card><View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: colors.sand, justifyContent: 'center', alignItems: 'center' }}><Text style={styles.cardTitle}>MS</Text></View><Text style={styles.cardTitle}>Morgan Santos</Text><Text style={styles.bodySmall}>Manager · morgan@example.com</Text></Card><Card title="What you can do"><Text style={styles.bodyText}>Yes: monitor adoptions and listings, coordinate meetups, and raise or escalate operational issues.</Text><Text style={styles.bodyText}>No: approve IDs, suspend users, remove listings, view audit logs, or review Admin reports.</Text></Card><Card title="Security"><Text style={styles.bodyText}>Last login: Dec 3, 2026 · 8:30 AM</Text><Button label="Change password" variant="outline" onPress={() => router.push('/forgot-password')} /></Card>{confirm ? <Card title="Log out?"><Text style={styles.bodyText}>Are you sure you want to log out?</Text><Button label="Log out" onPress={() => router.replace('/welcome')} /><Button label="Cancel" variant="text" onPress={() => setConfirm(false)} /></Card> : <Button label="Log out" variant="outline" onPress={() => setConfirm(true)} />}</Page>;
}

/** @param {{ screen?: string }} props */
export default function ManagerScreens({ screen: screenProp }) {
  const params = useLocalSearchParams();
  const routeScreen = Array.isArray(params.screen) ? params.screen[0] : params.screen;
  const screen = screenProp || routeScreen || 'overview';
  const adoptionId = Array.isArray(params.adoption) ? params.adoption[0] : params.adoption;
  const meetupId = Array.isArray(params.meetup) ? params.meetup[0] : params.meetup;
  const listingId = Array.isArray(params.listing) ? params.listing[0] : params.listing;
  const issueId = Array.isArray(params.issue) ? params.issue[0] : params.issue;
  const linked = Array.isArray(params.linked) ? params.linked[0] : params.linked;
  const type = Array.isArray(params.type) ? params.type[0] : params.type;
  const description = Array.isArray(params.description) ? params.description[0] : params.description;
  if (screen === 'overview') return <ManagerOverview />;
  if (screen === 'adoptions') return <Adoptions />;
  if (screen === 'adoption-detail') return <AdoptionDetail adoptionId={adoptionId} />;
  if (screen === 'meetups') return <Meetups />;
  if (screen === 'meetup-detail') return <MeetupDetail meetupId={meetupId} />;
  if (screen === 'meetup-propose') return <ProposeNewTime meetupId={meetupId} />;
  if (screen === 'listings') return <ListingsMonitor />;
  if (screen === 'listing-monitor') return <ListingMonitorDetail listingId={listingId} />;
  if (screen === 'issues') return <IssuesList />;
  if (screen === 'issue-detail') return <IssueForm issueId={issueId} />;
  if (screen === 'issue-new') return <IssueForm linkedParam={linked} typeParam={type} descriptionParam={description} />;
  if (screen === 'more') return <More />;
  if (screen === 'activity') return <UserActivity />;
  if (screen === 'summaries') return <Summaries />;
  if (screen === 'profile') return <ProfileSecurity />;
  return <Page><TopBar title="Manager" back /><EmptyState title="Screen unavailable" detail="This Manager screen is not part of the current prototype." /><Button label="Return to overview" onPress={() => router.replace('/manager')} /></Page>;
}
