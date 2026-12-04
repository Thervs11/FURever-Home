import { createContext, useContext, useMemo, useState } from 'react';

const ListerContext = createContext(null);

const initialListings = [
  { id: 'milo', name: 'Milo', species: 'Dog', breed: 'Mixed breed', age: '3 years', gender: 'Male', weight: '15', health: 'Vaccinated', energy: 'Playful', traits: 'Friendly, gentle', description: 'A kind companion looking for a loving home.', municipality: 'Imus', barangay: 'Alapan I-A', status: 'Active', image: null, postedAt: 'Nov 28, 2026' },
  { id: 'luna-listing', name: 'Luna', species: 'Cat', breed: 'Domestic shorthair', age: '1 year', gender: 'Female', weight: '8', health: 'Vaccinated', energy: 'Calm', traits: 'Affectionate, indoor', description: 'A calm cat who enjoys a quiet home.', municipality: 'Dasmariñas', barangay: 'Salitran', status: 'Under review', image: null, postedAt: 'Dec 1, 2026' },
];

const initialApplications = [
  { id: 'application-milo-1', listingId: 'milo', applicant: 'Alex Rivera', municipality: 'Imus', date: 'Today', idVerified: true, status: 'Pending', contact: '(000) 000 0000', otherPets: 'No', homeType: 'House', reason: 'I have time and space to give Milo a safe, caring home.', agreements: [true, true, true] },
  { id: 'application-milo-2', listingId: 'milo', applicant: 'Sam Morgan', municipality: 'Bacoor', date: 'Yesterday', idVerified: false, status: 'Pending', contact: '(000) 111 1111', otherPets: 'Yes · one cat', homeType: 'Apartment', reason: 'I would like a companion for our family.', agreements: [true, true, true] },
  { id: 'application-luna-1', listingId: 'luna-listing', applicant: 'Jamie Santos', municipality: 'Imus', date: 'Today', idVerified: true, status: 'Pending', contact: '(000) 222 2222', otherPets: 'No', homeType: 'House', reason: 'I can provide an indoor home and regular care.', agreements: [true, true, true] },
];

export function ListerProvider({ children }) {
  const [listings, setListings] = useState(initialListings);
  const [applications, setApplications] = useState(initialApplications);
  const [meetups, setMeetups] = useState([
    { id: 'meetup-1', listingId: 'milo', applicationId: 'application-milo-1', applicant: 'Alex Rivera', status: 'Proposed', date: 'Dec 8, 2026', time: '10:00 AM', place: 'Imus public area', note: '' },
    { id: 'meetup-2', listingId: 'luna-listing', applicationId: 'application-luna-1', applicant: 'Jamie Santos', status: 'Scheduled', date: 'Dec 10, 2026', time: '2:00 PM', place: 'Dasmariñas public park', note: '' },
  ]);
  const [verificationStatus, setVerificationStatus] = useState('Pending');
  const [profile, setProfile] = useState({ firstName: 'Jordan', middleInitial: 'L.', lastName: 'Lee', email: 'jordan@example.com', contact: '(000) 000 0000', municipality: 'Imus', barangay: 'Malagasang I-A' });

  const value = useMemo(() => ({
    listings,
    addListing: (listing) => setListings((current) => [{ id: `listing-${Date.now()}`, ...listing, status: 'Under review', postedAt: new Date().toLocaleDateString() }, ...current]),
    updateListing: (id, updates) => setListings((current) => current.map((listing) => listing.id === id ? { ...listing, ...updates } : listing)),
    removeListing: (id) => setListings((current) => current.filter((listing) => listing.id !== id)),
    applications,
    reviewApplication: (id, status, reason = '') => {
      setApplications((current) => current.map((application) => application.id === id ? { ...application, status, rejectionReason: reason } : application));
      if (status === 'Approved') {
        const target = applications.find((application) => application.id === id);
        if (target) {
          setListings((current) => current.map((listing) => listing.id === target.listingId ? { ...listing, status: 'Reserved' } : listing));
          setApplications((current) => current.map((application) => application.listingId === target.listingId && application.id !== id && application.status === 'Pending' ? { ...application, status: 'Closed' } : application));
        }
      }
    },
    meetups,
    saveMeetup: (meetup) => setMeetups((current) => [{ id: `meetup-${Date.now()}`, ...meetup, status: 'Proposed' }, ...current]),
    updateMeetup: (id, updates) => setMeetups((current) => current.map((meetup) => meetup.id === id ? { ...meetup, ...updates } : meetup)),
    verificationStatus,
    setVerificationStatus,
    profile,
    updateProfile: (updates) => setProfile((current) => ({ ...current, ...updates })),
  }), [listings, applications, meetups, verificationStatus, profile]);

  return <ListerContext.Provider value={value}>{children}</ListerContext.Provider>;
}

export function useLister() {
  const value = useContext(ListerContext);
  if (!value) throw new Error('useLister must be used within ListerProvider');
  return value;
}
