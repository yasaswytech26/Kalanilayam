import { createContext, useContext, useState } from 'react';

const RegistrationContext = createContext();
const initial = {
  competition: 'SOLO',
  participant: {},
  participants: [],
  guardian: {},
  performance: {},
  payment: {},
};

export function RegistrationProvider({ children }) {
  const [form, setForm] = useState(initial);
  return (
    <RegistrationContext.Provider
      value={{
        form,
        update: patch => setForm(value => ({ ...value, ...patch })),
        reset: () => setForm(initial),
      }}
    >
      {children}
    </RegistrationContext.Provider>
  );
}

export const useRegistration = () => useContext(RegistrationContext);
