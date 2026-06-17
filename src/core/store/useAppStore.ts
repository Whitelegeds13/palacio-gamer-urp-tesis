'use client';

import { create } from 'zustand';
import type { AdminEmployeeSession } from '@/core/types';

interface AppState {
  employee: AdminEmployeeSession | null;
  sidebarOpen: boolean;
  setEmployee: (employee: AdminEmployeeSession | null) => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  employee: null,
  sidebarOpen: true,
  setEmployee: (employee) => set({ employee }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}));

