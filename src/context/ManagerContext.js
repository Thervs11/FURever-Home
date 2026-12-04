import { createContext, useContext, useMemo, useState } from 'react';

const ManagerContext = createContext(null);

const initialAdoptions = [
  { id: 'ma-1', pet: 'Milo', adopter: 'Alex Rivera', lister: 'Jordan Lee', status: 'In progress', updated: 'Dec 2, 2026', submitted: 'Nov 28, 2026', approved: 'Dec 1, 2026', meetupId: 'mm-1', reason: 'Slow response from the lister.', note: '' },
  { id: 'ma-2', pet: 'Luna', adopter: 'Sam Morgan', lister: 'Jordan Lee', status: 'Pending', updated: 'Dec 1, 2026', submitted: 'Dec 1, 2026', approved: '', meetupId: 'mm-2', reason: 'Awaiting lister review.', note: '' },
  { id: 'ma-3', pet: 'Clover', adopter: 'Jamie Santos', lister: 'Taylor Cruz', status: 'Completed', updated: 'Nov 29, 2026', submitted: 'Nov 18, 2026', approved: 'Nov 20, 2026', meetupId: 'mm-3', reason: '', note: '' },
  { id: 'ma-4', pet: 'Pippin', adopter: 'Morgan Santos', lister: 'Jamie Santos', status: 'Fell through', updated: 'Nov 25, 2026', submitted: 'Nov 12, 2026', approved: 'Nov 19, 2026', meetupId: null, reason: 'The planned meetup did not happen.', note: '' },
];

const initialMeetups = [
  { id: 'mm-1', adoptionId: 'ma-1', pet: 'Milo', adopter: 'Alex Rivera', lister: 'Jordan Lee', status: 'Proposed', date: 'Dec 8, 2026', time: '10:00 AM', place: 'Imus public area', past: false, note: '' },
  { id: 'mm-2', adoptionId: 'ma-2', pet: 'Luna', adopter: 'Sam Morgan', lister: 'Jordan Lee', status: 'Scheduled', date: 'Dec 1, 2026', time: '2:00 PM', place: 'Dasmariñas public park', past: true, note: '' },
  { id: 'mm-3', adoptionId: 'ma-3', pet: 'Clover', adopter: 'Jamie Santos', lister: 'Taylor Cruz', status: 'Done', date: 'Nov 29, 2026', time: '11:00 AM', place: 'Bacoor civic center', past: true, note: '' },
  { id: 'mm-4', adoptionId: 'ma-4', pet: 'Pippin', adopter: 'Morgan Santos', lister: 'Jamie Santos', status: 'No-show', date: 'Nov 24, 2026', time: '3:00 PM', place: 'General Trias public area', past: true, note: '' },
];

const initialListings = [
  { id: 'ml-1', pet: 'Milo', species: 'Dog', lister: 'Jordan Lee', status: 'Active', reason: 'No response for 4 days', updated: 'Nov 29, 2026', location: 'Imus, Cavite', description: 'A friendly dog looking for a caring home.' },
  { id: 'ml-2', pet: 'Luna', species: 'Cat', lister: 'Jordan Lee', status: 'Reserved', reason: 'Reserved for 11 days', updated: 'Nov 22, 2026', location: 'Dasmariñas, Cavite', description: 'A calm cat who enjoys a quiet home.' },
  { id: 'ml-3', pet: 'Clover', species: 'Rabbit', lister: 'Taylor Cruz', status: 'Active', reason: 'Listing details need follow-up', updated: 'Dec 2, 2026', location: 'Bacoor, Cavite', description: 'A curious rabbit seeking a suitable home.' },
];

const initialIssues = [
  { id: 'issue-1', type: 'Unresponsive lister', linked: 'Milo · adoption', description: 'The lister has not replied to the adopter for several days.', status: 'Open', raised: 'Dec 2, 2026', raisedBy: 'Taylor Cruz', notes: [], resolutionNote: '' },
  { id: 'issue-2', type: 'No-show', linked: 'Pippin · meetup', description: 'One participant did not arrive at the agreed meetup.', status: 'Escalated', raised: 'Nov 24, 2026', raisedBy: 'Taylor Cruz', notes: ['Contacted both participants.'], resolutionNote: '' },
  { id: 'issue-3', type: 'Stalled adoption', linked: 'Luna · adoption', description: 'The adoption has not had an update for over a week.', status: 'Resolved', raised: 'Nov 18, 2026', raisedBy: 'Morgan Santos', notes: [], resolutionNote: 'Lister confirmed a new review date.' },
];

const initialActivity = [
  { id: 'u1', name: 'Alex Rivera', role: 'Adopter', lastActive: 'Today', listings: 0, applications: 1 },
  { id: 'u2', name: 'Jordan Lee', role: 'Pet Lister', lastActive: 'Yesterday', listings: 2, applications: 0 },
  { id: 'u3', name: 'Sam Morgan', role: 'Adopter', lastActive: 'Nov 30, 2026', listings: 0, applications: 2 },
  { id: 'u4', name: 'Taylor Cruz', role: 'Pet Lister', lastActive: 'Nov 29, 2026', listings: 1, applications: 0 },
];

export function ManagerProvider({ children }) {
  const [adoptions, setAdoptions] = useState(initialAdoptions);
  const [meetups, setMeetups] = useState(initialMeetups);
  const [listings] = useState(initialListings);
  const [issues, setIssues] = useState(initialIssues);
  const [activity] = useState(initialActivity);
  const [events, setEvents] = useState([]);

  const value = useMemo(() => ({
    adoptions,
    updateAdoption: (id, updates) => setAdoptions((current) => current.map((item) => item.id === id ? { ...item, ...updates } : item)),
    meetups,
    updateMeetup: (id, updates) => setMeetups((current) => current.map((item) => item.id === id ? { ...item, ...updates } : item)),
    proposeNewTime: (id, proposal) => setMeetups((current) => current.map((item) => item.id === id ? { ...item, proposedTime: proposal, past: Date.parse(`${proposal.date} ${proposal.time}`) <= Date.now(), status: 'Proposed' } : item)),
    listings,
    issues,
    addIssue: (issue) => {
      const created = { id: `issue-${Date.now()}`, status: 'Open', raised: new Date().toLocaleDateString(), raisedBy: 'Taylor Cruz', notes: [], ...issue };
      setIssues((current) => [created, ...current]);
      return created.id;
    },
    updateIssue: (id, updates) => setIssues((current) => current.map((item) => item.id === id ? { ...item, ...updates } : item)),
    addNote: (id, note) => setIssues((current) => current.map((item) => item.id === id ? { ...item, notes: [...item.notes, note] } : item)),
    activity,
    events,
    recordEvent: (label) => setEvents((current) => [{ id: `event-${Date.now()}`, label, time: 'Just now' }, ...current]),
  }), [adoptions, meetups, listings, issues, activity, events]);

  return <ManagerContext.Provider value={value}>{children}</ManagerContext.Provider>;
}

export function useManager() {
  const value = useContext(ManagerContext);
  if (!value) throw new Error('useManager must be used within ManagerProvider');
  return value;
}
