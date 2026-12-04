import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AdminContext = createContext(null);

const initialUsers = [
  { id: 'alex', name: 'Alex Rivera', email: 'alex@example.com', role: 'Adopter', status: 'Active', idStatus: 'Pending', contact: '(000) 000 0000', address: 'Alapan I-A, Imus', joined: 'Nov 28, 2026', listings: 0, applications: 1, reportsAgainst: 0 },
  { id: 'jordan', name: 'Jordan Lee', email: 'jordan@example.com', role: 'Pet Lister', status: 'Active', idStatus: 'Pending', contact: '(000) 111 1111', address: 'Malagasang I-A, Imus', joined: 'Nov 20, 2026', listings: 2, applications: 0, reportsAgainst: 1 },
  { id: 'sam', name: 'Sam Morgan', email: 'sam@example.com', role: 'Adopter', status: 'Active', idStatus: 'Approved', contact: '(000) 222 2222', address: 'Salitran, Dasmariñas', joined: 'Nov 18, 2026', listings: 0, applications: 2, reportsAgainst: 0 },
  { id: 'taylor', name: 'Taylor Cruz', email: 'taylor@example.com', role: 'Pet Lister', status: 'Active', idStatus: 'Rejected', contact: '(000) 333 3333', address: 'Molino III, Bacoor', joined: 'Nov 12, 2026', listings: 1, applications: 0, reportsAgainst: 0 },
  { id: 'morgan', name: 'Morgan Santos', email: 'morgan@example.com', role: 'Manager', status: 'Active', idStatus: 'Not required', contact: '(000) 444 4444', address: 'Cavite, Philippines', joined: 'Nov 5, 2026', listings: 0, applications: 0, reportsAgainst: 0 },
  { id: 'admin', name: 'Casey Admin', email: 'admin@example.com', role: 'Admin', status: 'Active', idStatus: 'Not required', contact: '(000) 555 5555', address: 'Cavite, Philippines', joined: 'Oct 30, 2026', listings: 0, applications: 0, reportsAgainst: 0 },
];

const initialVerifications = [
  { id: 'alex', name: 'Alex Rivera', role: 'Adopter', submitted: 'Dec 2, 2026', status: 'Pending', birthday: 'Jan 15, 2000', front: 'Private ID image', back: 'Private ID image', selfie: 'Private selfie image' },
  { id: 'jordan', name: 'Jordan Lee', role: 'Pet Lister', submitted: 'Dec 1, 2026', status: 'Pending', birthday: 'May 8, 1998', front: 'Private ID image', back: 'Private ID image', selfie: 'Private selfie image' },
  { id: 'taylor', name: 'Taylor Cruz', role: 'Pet Lister', submitted: 'Nov 28, 2026', status: 'Rejected', reason: 'Blurry image', birthday: 'Aug 22, 1999', front: 'Private ID image', back: 'Private ID image', selfie: 'Private selfie image' },
  { id: 'sam', name: 'Sam Morgan', role: 'Adopter', submitted: 'Nov 27, 2026', status: 'Approved', birthday: 'Feb 11, 2001', front: 'Private ID image', back: 'Private ID image', selfie: 'Private selfie image' },
];

const initialListings = [
  { id: 'milo', name: 'Milo', ownerId: 'jordan', owner: 'Jordan Lee', species: 'Dog', breed: 'Mixed breed', age: '3 years', gender: 'Male', health: 'Vaccinated', location: 'Alapan I-A, Imus', description: 'A friendly dog looking for a loving home.', status: 'Under review', submitted: 'Dec 2, 2026', reports: 0, public: true },
  { id: 'luna', name: 'Luna', ownerId: 'jordan', owner: 'Jordan Lee', species: 'Cat', breed: 'Domestic shorthair', age: '1 year', gender: 'Female', health: 'Vaccinated', location: 'Salitran, Dasmariñas', description: 'A calm indoor companion.', status: 'Active', submitted: 'Nov 25, 2026', reports: 0, public: true },
  { id: 'clover', name: 'Clover', ownerId: 'taylor', owner: 'Taylor Cruz', species: 'Rabbit', breed: 'Lionhead mix', age: '8 months', gender: 'Female', health: 'Unknown', location: 'Molino III, Bacoor', description: 'A rabbit listing reported for misleading details.', status: 'Active', submitted: 'Nov 22, 2026', reports: 1, public: true },
];

const initialReports = [
  { id: 'report-1', reason: 'Misleading listing details', type: 'Listing', itemId: 'clover', item: 'Clover listing', reporter: 'Alex Rivera', date: 'Dec 2, 2026', status: 'Open', details: 'The description does not match the listing photos.', resolutionAction: '', resolutionNote: '' },
  { id: 'report-2', reason: 'No-show at meetup', type: 'User', itemId: 'jordan', item: 'Jordan Lee', reporter: 'Sam Morgan', date: 'Dec 1, 2026', status: 'In review', details: 'The other participant did not arrive at the agreed time.', resolutionAction: '', resolutionNote: '' },
  { id: 'report-3', reason: 'Inappropriate chat', type: 'Chat', itemId: 'alex', item: 'Alex Rivera', reporter: 'Jordan Lee', date: 'Nov 25, 2026', status: 'Resolved', details: 'A message was reported for review.', resolutionAction: 'Warn user', resolutionNote: 'Warning sent.' },
];

const initialAdoptions = [
  { id: 'adoption-1', pet: 'Milo', listingId: 'milo', adopter: 'Alex Rivera', adopterId: 'alex', lister: 'Jordan Lee', listerId: 'jordan', status: 'Reserved', updated: 'Dec 2, 2026', reason: 'I can provide a safe and caring home.', idAtApproval: 'Verified', meetup: 'Dec 8, 2026 · 10:00 AM · Imus public area' },
  { id: 'adoption-2', pet: 'Luna', listingId: 'luna', adopter: 'Sam Morgan', adopterId: 'sam', lister: 'Jordan Lee', listerId: 'jordan', status: 'Adopted', updated: 'Nov 30, 2026', reason: 'I have experience with cats.', idAtApproval: 'Verified', meetup: 'Nov 29, 2026 · 2:00 PM · Dasmariñas public park' },
  { id: 'adoption-3', pet: 'Clover', listingId: 'clover', adopter: 'Alex Rivera', adopterId: 'alex', lister: 'Taylor Cruz', listerId: 'taylor', status: 'Pending', updated: 'Nov 28, 2026', reason: 'I would like to give Clover a home.', idAtApproval: 'Verified', meetup: 'Not scheduled' },
];

const initialAudit = [
  { id: 'audit-1', admin: 'Casey Admin', action: 'ID approved', target: 'Sam Morgan', type: 'Verification', date: 'Dec 2, 2026 · 9:15 AM' },
  { id: 'audit-2', admin: 'Casey Admin', action: 'Listing submitted for review', target: 'Milo · Jordan Lee', type: 'Listings', date: 'Dec 2, 2026 · 8:40 AM' },
  { id: 'audit-3', admin: 'Casey Admin', action: 'Report marked resolved', target: 'Inappropriate chat', type: 'Reports', date: 'Nov 25, 2026 · 4:20 PM' },
];

export function AdminProvider({ children }) {
  const [users, setUsers] = useState(initialUsers);
  const [verifications, setVerifications] = useState(initialVerifications);
  const [listings, setListings] = useState(initialListings);
  const [reports, setReports] = useState(initialReports);
  const [adoptions] = useState(initialAdoptions);
  const [auditLogs, setAuditLogs] = useState(initialAudit);

  const addAudit = useCallback((action, target, type) => setAuditLogs((current) => [{ id: `audit-${Date.now()}`, admin: 'Casey Admin', action, target, type, date: new Date().toLocaleString() }, ...current]), []);
  const value = useMemo(() => ({
    users,
    updateUser: (id, updates) => setUsers((current) => current.map((user) => user.id === id ? { ...user, ...updates } : user)),
    suspendUser: (id, reason) => {
      const user = users.find((entry) => entry.id === id);
      setUsers((current) => current.map((entry) => entry.id === id ? { ...entry, status: 'Suspended', suspensionReason: reason } : entry));
      if (user) setListings((current) => current.map((listing) => listing.ownerId === id && listing.status === 'Active' ? { ...listing, public: false } : listing));
      addAudit('User suspended', user?.name || id, 'Users');
    },
    reactivateUser: (id) => {
      const user = users.find((entry) => entry.id === id);
      setUsers((current) => current.map((entry) => entry.id === id ? { ...entry, status: 'Active', suspensionReason: '' } : entry));
      if (user) setListings((current) => current.map((listing) => listing.ownerId === id && listing.status === 'Active' ? { ...listing, public: true } : listing));
      addAudit('User reactivated', user?.name || id, 'Users');
    },
    verifications,
    decideVerification: (id, status, reason = '', note = '') => {
      const request = verifications.find((entry) => entry.id === id);
      setVerifications((current) => current.map((entry) => entry.id === id ? { ...entry, status, reason, note } : entry));
      setUsers((current) => current.map((user) => user.id === id ? { ...user, idStatus: status } : user));
      addAudit(`ID ${status.toLowerCase()}`, request?.name || id, 'Verification');
    },
    listings,
    decideListing: (id, status, reason = '') => {
      const listing = listings.find((entry) => entry.id === id);
      setListings((current) => current.map((entry) => entry.id === id ? { ...entry, status, rejectionReason: reason, public: status === 'Active' } : entry));
      addAudit(`Listing ${status.toLowerCase()}`, listing?.name || id, 'Listings');
    },
    reports,
    updateReport: (id, updates) => setReports((current) => current.map((report) => report.id === id ? { ...report, ...updates } : report)),
    resolveReport: (id, status, action, note) => {
      const report = reports.find((entry) => entry.id === id);
      setReports((current) => current.map((entry) => entry.id === id ? { ...entry, status, resolutionAction: action, resolutionNote: note } : entry));
      if (report && action === 'Remove listing') setListings((current) => current.map((entry) => entry.id === report.itemId ? { ...entry, status: 'Removed', public: false } : entry));
      if (report && action === 'Suspend user') {
        setUsers((current) => current.map((entry) => entry.id === report.itemId ? { ...entry, status: 'Suspended', suspensionReason: note } : entry));
        setListings((current) => current.map((entry) => entry.ownerId === report.itemId && entry.status === 'Active' ? { ...entry, public: false } : entry));
      }
      addAudit(`Report ${status.toLowerCase()}`, report?.reason || id, 'Reports');
    },
    adoptions,
    auditLogs,
    addAudit,
    addStaff: (staff) => {
      const id = `staff-${Date.now()}`;
      setUsers((current) => [{ id, ...staff, status: 'Invited', idStatus: 'Not required', address: '—', joined: 'Invitation sent', listings: 0, applications: 0, reportsAgainst: 0 }, ...current]);
      addAudit('Staff invitation created', staff.name, 'Staff');
    },
  }), [users, verifications, listings, reports, adoptions, auditLogs, addAudit]);

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error('useAdmin must be used within AdminProvider');
  return value;
}
