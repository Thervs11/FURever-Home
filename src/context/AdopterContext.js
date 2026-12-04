import { createContext, useContext, useMemo, useState } from 'react';

const AdopterContext = createContext(null);

export function AdopterProvider({ children }) {
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [applications, setApplications] = useState([]);
  const [messages, setMessages] = useState({});
  const [conversationPetIds, setConversationPetIds] = useState([]);
  const [notifications, setNotifications] = useState([
    { id: 'n1', title: 'Application update: Milo is under review', type: 'application', time: '10 min ago', read: false },
    { id: 'n2', title: 'New message from Jordan Lee', type: 'message', time: '1 hour ago', read: false },
    { id: 'n3', title: 'Meetup proposed for Milo', type: 'meetup', time: 'Yesterday', read: true },
    { id: 'n4', title: 'Your ID verification is pending', type: 'verification', time: 'Yesterday', read: true },
  ]);
  const [profile, setProfile] = useState({ firstName: 'Alex', middleInitial: 'R.', lastName: 'Rivera', birthday: '01 / 15 / 2000', email: 'alex@example.com', contact: '(000) 000 0000', municipality: 'Imus', barangay: 'Alapan I-A' });
  const [introComplete, setIntroComplete] = useState(false);

  const value = useMemo(() => ({
    favoriteIds,
    toggleFavorite: (id) => setFavoriteIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]),
    applications,
    submitApplication: (application) => setApplications((current) => [{ id: `app-${Date.now()}`, submittedAt: new Date().toLocaleDateString(), status: 'Under review', meetup: null, ...application }, ...current]),
    updateApplication: (id, updates) => setApplications((current) => current.map((item) => item.id === id ? { ...item, ...updates } : item)),
    messages,
    conversationPetIds,
    startConversation: (id) => setConversationPetIds((current) => current.includes(id) ? current : [...current, id]),
    sendMessage: (id, message) => setMessages((current) => ({ ...current, [id]: [...(current[id] || []), { id: `${Date.now()}`, text: message, outgoing: true, time: 'Now' }] })),
    notifications,
    markAllRead: () => setNotifications((current) => current.map((item) => ({ ...item, read: true }))),
    profile,
    updateProfile: (updates) => setProfile((current) => ({ ...current, ...updates })),
    introComplete,
    completeIntro: () => setIntroComplete(true),
  }), [favoriteIds, applications, messages, conversationPetIds, notifications, profile, introComplete]);

  return <AdopterContext.Provider value={value}>{children}</AdopterContext.Provider>;
}

export function useAdopter() {
  const value = useContext(AdopterContext);
  if (!value) throw new Error('useAdopter must be used within AdopterProvider');
  return value;
}
