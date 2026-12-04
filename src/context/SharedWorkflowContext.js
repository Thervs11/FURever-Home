import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const SharedWorkflowContext = createContext(null);

export function SharedWorkflowProvider({ children }) {
  const [meetupProposals, setMeetupProposals] = useState([]);
  const [escalatedIssues, setEscalatedIssues] = useState([]);

  const proposeMeetupTime = useCallback((proposal) => {
    setMeetupProposals((current) => {
      const existing = current.find((item) => item.meetupId === proposal.meetupId);
      const next = { ...existing, ...proposal, status: 'Proposed', response: null, updatedAt: new Date().toLocaleString() };
      return existing ? current.map((item) => item.meetupId === proposal.meetupId ? next : item) : [next, ...current];
    });
  }, []);

  const respondToMeetup = useCallback((meetupId, response) => {
    setMeetupProposals((current) => current.map((item) => item.meetupId === meetupId ? {
      ...item,
      status: response.status,
      response: response.status === 'Counter-proposed' ? { date: response.date, time: response.time, place: response.place, note: response.note || '' } : item.response,
      updatedAt: new Date().toLocaleString(),
    } : item));
  }, []);

  const escalateIssue = useCallback((issue) => {
    setEscalatedIssues((current) => {
      const existing = current.find((item) => item.id === issue.id);
      const next = {
        ...existing,
        ...issue,
        category: 'Operational issue',
        adminStatus: existing?.adminStatus || 'Open',
        managerStatus: 'Escalated',
      };
      return existing ? current.map((item) => item.id === issue.id ? next : item) : [next, ...current];
    });
  }, []);

  const updateEscalatedIssue = useCallback((id, status, action = '', note = '', actor = 'Admin') => {
    setEscalatedIssues((current) => current.map((item) => item.id === id ? {
      ...item,
      adminStatus: status,
      managerStatus: status === 'Resolved' ? 'Resolved' : item.managerStatus,
      resolutionAction: action,
      resolutionNote: note,
      resolvedBy: status === 'Resolved' ? actor : item.resolvedBy,
      updatedAt: new Date().toLocaleString(),
    } : item));
  }, []);

  const value = useMemo(() => ({ meetupProposals, proposeMeetupTime, respondToMeetup, escalatedIssues, escalateIssue, updateEscalatedIssue }), [meetupProposals, proposeMeetupTime, respondToMeetup, escalatedIssues, escalateIssue, updateEscalatedIssue]);
  return <SharedWorkflowContext.Provider value={value}>{children}</SharedWorkflowContext.Provider>;
}

export function useSharedWorkflow() {
  const value = useContext(SharedWorkflowContext);
  if (!value) throw new Error('useSharedWorkflow must be used within SharedWorkflowProvider');
  return value;
}

export function normalizeWorkflowName(value = '') {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((part) => part.length > 1).join(' ');
}
