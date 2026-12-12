'use client';

/**
 * Who is looking (role + pages hidden from this instructor), provided once by the admin layout so any
 * "Go to" strip, including a page's own deep links, can drop links the person can't open.
 */

import { createContext, useContext } from 'react';
import type { AdminRole } from './admin-nav';

export interface AdminNavScopeValue { role: AdminRole; hidden: string[] }

const Ctx = createContext<AdminNavScopeValue | null>(null);

export function AdminNavScopeProvider({ value, children }: { value: AdminNavScopeValue; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** null outside the admin layout: then nothing is filtered (pages there are already staff-only). */
export function useAdminNavScope(): AdminNavScopeValue | null {
  return useContext(Ctx);
}
