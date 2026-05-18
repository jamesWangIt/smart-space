import { create } from 'zustand'

export interface CreateWorkOrderPrefill {
  deviceId?: string
  deviceName?: string
}

interface UiState {
  currentBuildingId: string | null
  chatOpen: boolean
  createWorkOrderOpen: boolean
  createWorkOrderPrefill: CreateWorkOrderPrefill | null
  setCurrentBuildingId: (id: string | null) => void
  toggleChat: () => void
  setChatOpen: (open: boolean) => void
  openCreateWorkOrder: (prefill?: CreateWorkOrderPrefill) => void
  closeCreateWorkOrder: () => void
}

export const useUiStore = create<UiState>((set) => ({
  currentBuildingId: null,
  chatOpen: false,
  createWorkOrderOpen: false,
  createWorkOrderPrefill: null,
  setCurrentBuildingId: (id) => set({ currentBuildingId: id }),
  toggleChat: () => set((s) => ({ chatOpen: !s.chatOpen })),
  setChatOpen: (open) => set({ chatOpen: open }),
  openCreateWorkOrder: (prefill) =>
    set({ createWorkOrderOpen: true, createWorkOrderPrefill: prefill ?? null }),
  closeCreateWorkOrder: () => set({ createWorkOrderOpen: false, createWorkOrderPrefill: null }),
}))
