import React, { createContext, useContext, useState, useCallback } from 'react';

type GateReason = 'subscribe' | 'share' | 'general';

interface ParentGateContextValue {
  open: (reason?: GateReason) => void;
  close: () => void;
  isOpen: boolean;
  reason: GateReason;
}

const ParentGateContext = createContext<ParentGateContextValue | null>(null);

export function ParentGateProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState<GateReason>('general');

  const open = useCallback((r: GateReason = 'general') => {
    setReason(r);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => setIsOpen(false), []);

  return (
    <ParentGateContext.Provider value={{ open, close, isOpen, reason }}>
      {children}
    </ParentGateContext.Provider>
  );
}

export function useParentGate() {
  const ctx = useContext(ParentGateContext);
  if (!ctx) throw new Error('useParentGate must be used inside ParentGateProvider');
  return ctx;
}
