import { create } from 'zustand'

interface UiState {
  currentBuildingId: string | null
  chatOpen: boolean
  setCurrentBuildingId: (id: string | null) => void
  toggleChat: () => void
  setChatOpen: (open: boolean) => void
}

export const useUiStore = create<UiState>((set) => ({
  currentBuildingId: null,
  chatOpen: false,
  setCurrentBuildingId: (id) => set({ currentBuildingId: id }),
  toggleChat: () => set((s) => ({ chatOpen: !s.chatOpen })),
  setChatOpen: (open) => set({ chatOpen: open }),
}))
