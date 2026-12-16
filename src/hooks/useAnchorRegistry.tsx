import React, { createContext, useCallback, useContext, useRef } from 'react';

export interface AnchorPoint {
  x: number;
  y: number;
}

interface AnchorRegistryContextValue {
  registerAnchor: (id: string, el: Element | null) => void;
  getAnchorCenter: (id: string) => AnchorPoint | null;
}

const AnchorRegistryContext = createContext<AnchorRegistryContextValue | null>(null);

export function AnchorRegistryProvider({ children }: { children: React.ReactNode }) {
  const elementsRef = useRef<Map<string, Element>>(new Map());

  const registerAnchor = useCallback((id: string, el: Element | null) => {
    if (el) {
      elementsRef.current.set(id, el);
    } else {
      elementsRef.current.delete(id);
    }
  }, []);

  const getAnchorCenter = useCallback((id: string): AnchorPoint | null => {
    const el = elementsRef.current.get(id);
    if (!el || !el.isConnected) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return null;
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  }, []);

  return (
    <AnchorRegistryContext.Provider value={{ registerAnchor, getAnchorCenter }}>
      {children}
    </AnchorRegistryContext.Provider>
  );
}

export function useAnchorRegistry(): AnchorRegistryContextValue {
  const ctx = useContext(AnchorRegistryContext);
  if (!ctx) {
    throw new Error('useAnchorRegistry must be used within AnchorRegistryProvider');
  }
  return ctx;
}
