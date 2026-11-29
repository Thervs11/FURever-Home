import { createContext, useContext, useState } from 'react';

const AgreementContext = createContext(null);

/** @param {{ children: any }} props */
export function AgreementProvider({ children }) {
  const [accepted, setAccepted] = useState(false);
  return <AgreementContext.Provider value={{ accepted, setAccepted }}>{children}</AgreementContext.Provider>;
}

export function useAgreement() {
  const value = useContext(AgreementContext);
  if (!value) throw new Error('useAgreement must be used inside AgreementProvider');
  return value;
}
