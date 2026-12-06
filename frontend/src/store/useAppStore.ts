import { create } from "zustand";
import type {
  ChatMessage,
  DefectFingerprint,
  GalleryFilterClass,
  InspectionResponse,
  MetallurgicalDiagnosis,
} from "@/types/inspection";

export type ActiveTab = "inspection" | "assistant";
export type InputMode = "upload" | "gallery";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "info";
}

const INITIAL_ASSISTANT_MESSAGE: ChatMessage = {
  id: "welcome-msg",
  role: "assistant",
  content:
    "Metallurgical retrieval assistant initialized with 48 curated domain passages backed by 11 technical sources. Submit an inquiry regarding defect mechanisms, descaling headers, roll wear, or reference the active surface specimen.",
  timestamp: new Date().toISOString(),
};

interface AppState {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: (v: boolean) => void;

  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;

  aboutOpen: boolean;
  setAboutOpen: (open: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;

  // Backend & demo status
  backendOnline: boolean | null;
  demoMode: boolean;
  setBackendHealth: (online: boolean, forceMocks: boolean) => void;

  // Inspection parameters
  confThreshold: number;
  setConfThreshold: (v: number) => void;
  oodThreshold: number;
  setOodThreshold: (v: number) => void;

  // Specimen selection
  inputMode: InputMode;
  setInputMode: (mode: InputMode) => void;
  uploadedFile: File | null;
  uploadedPreviewUrl: string | null;
  setUploadedFile: (file: File | null, previewUrl: string | null) => void;

  galleryFilterClass: GalleryFilterClass;
  setGalleryFilterClass: (cls: GalleryFilterClass) => void;
  selectedGalleryFilename: string | null;
  selectedGalleryUrl: string | null;
  setSelectedGalleryItem: (filename: string | null, url: string | null) => void;

  // Active inspection results
  hasRunInspection: boolean;
  sessionInspectionCount: number;
  inspectionResult: InspectionResponse | null;
  selectedInstanceIndex: number;
  setInspectionResult: (res: InspectionResponse | null, incrementCount?: boolean) => void;
  setSelectedInstanceIndex: (idx: number) => void;
  clearActiveContext: () => void;

  showBoxLabels: boolean;
  setShowBoxLabels: (show: boolean) => void;

  // Feedback confirmation tracking per instance signature
  confirmedInstanceIds: Record<string, string>;
  markInstanceConfirmed: (key: string, eventId: string) => void;

  // Assistant state
  detachAssistantContext: boolean;
  setDetachAssistantContext: (detach: boolean) => void;
  chatHistory: ChatMessage[];
  addChatMessage: (msg: ChatMessage) => void;
  clearChatHistory: () => void;

  // Toasts
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;

  // Reset session
  resetSession: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
  mobileDrawerOpen: false,
  setMobileDrawerOpen: (mobileDrawerOpen) => set({ mobileDrawerOpen }),

  activeTab: "inspection",
  setActiveTab: (activeTab) => set({ activeTab }),

  aboutOpen: false,
  setAboutOpen: (aboutOpen) => set({ aboutOpen }),
  commandPaletteOpen: false,
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),

  backendOnline: null,
  demoMode: false,
  setBackendHealth: (online, forceMocks) =>
    set({
      backendOnline: online,
      demoMode: forceMocks || !online,
    }),

  confThreshold: 0.25,
  setConfThreshold: (confThreshold) => set({ confThreshold }),
  oodThreshold: 0.65,
  setOodThreshold: (oodThreshold) => set({ oodThreshold }),

  inputMode: "gallery",
  setInputMode: (inputMode) => set({ inputMode }),
  uploadedFile: null,
  uploadedPreviewUrl: null,
  setUploadedFile: (uploadedFile, uploadedPreviewUrl) =>
    set({ uploadedFile, uploadedPreviewUrl }),

  galleryFilterClass: "all",
  setGalleryFilterClass: (galleryFilterClass) => set({ galleryFilterClass }),
  selectedGalleryFilename: "rolled-in_scale_198.jpg",
  selectedGalleryUrl: null,
  setSelectedGalleryItem: (selectedGalleryFilename, selectedGalleryUrl) =>
    set({ selectedGalleryFilename, selectedGalleryUrl }),

  hasRunInspection: false,
  sessionInspectionCount: 0,
  inspectionResult: null,
  selectedInstanceIndex: 0,
  setInspectionResult: (inspectionResult, incrementCount = false) =>
    set((s) => ({
      inspectionResult,
      hasRunInspection: inspectionResult !== null ? true : s.hasRunInspection,
      selectedInstanceIndex: 0,
      sessionInspectionCount:
        incrementCount && inspectionResult !== null
          ? s.sessionInspectionCount + 1
          : s.sessionInspectionCount,
    })),
  setSelectedInstanceIndex: (selectedInstanceIndex) => set({ selectedInstanceIndex }),
  clearActiveContext: () =>
    set({
      inspectionResult: null,
      selectedInstanceIndex: 0,
    }),

  showBoxLabels: true,
  setShowBoxLabels: (showBoxLabels) => set({ showBoxLabels }),

  confirmedInstanceIds: {},
  markInstanceConfirmed: (key, eventId) =>
    set((s) => ({
      confirmedInstanceIds: { ...s.confirmedInstanceIds, [key]: eventId },
    })),

  detachAssistantContext: false,
  setDetachAssistantContext: (detachAssistantContext) => set({ detachAssistantContext }),
  chatHistory: [INITIAL_ASSISTANT_MESSAGE],
  addChatMessage: (msg) =>
    set((s) => ({
      chatHistory: [...s.chatHistory, msg],
    })),
  clearChatHistory: () =>
    set({
      chatHistory: [
        {
          ...INITIAL_ASSISTANT_MESSAGE,
          id: `welcome-${Date.now()}`,
          timestamp: new Date().toISOString(),
        },
      ],
    }),

  toasts: [],
  pushToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4500);
  },
  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  resetSession: () =>
    set({
      confThreshold: 0.25,
      oodThreshold: 0.65,
      uploadedFile: null,
      uploadedPreviewUrl: null,
      hasRunInspection: false,
      sessionInspectionCount: 0,
      inspectionResult: null,
      selectedInstanceIndex: 0,
      confirmedInstanceIds: {},
      detachAssistantContext: false,
      chatHistory: [
        {
          ...INITIAL_ASSISTANT_MESSAGE,
          id: `welcome-reset-${Date.now()}`,
          timestamp: new Date().toISOString(),
        },
      ],
    }),
}));

export function getActiveContextFromStore(state: AppState): {
  fingerprint: DefectFingerprint | null;
  diagnosis: MetallurgicalDiagnosis | null;
} {
  if (!state.inspectionResult || state.inspectionResult.instances.length === 0) {
    return { fingerprint: null, diagnosis: null };
  }
  const inst =
    state.inspectionResult.instances[state.selectedInstanceIndex] ||
    state.inspectionResult.instances[0];
  return {
    fingerprint: inst.fingerprint,
    diagnosis: inst.diagnosis,
  };
}
