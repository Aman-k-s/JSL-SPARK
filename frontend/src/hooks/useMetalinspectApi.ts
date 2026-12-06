import { useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  askAssistantRequest,
  checkBackendHealth,
  confirmFeedbackRequest,
  correctFeedbackRequest,
  ENV_FORCE_MOCKS,
  fetchGallery,
  runInspectionRequest,
} from "@/lib/api/client";
import { useAppStore } from "@/store/useAppStore";
import type {
  AssistantAskPayload,
  ConfirmFeedbackPayload,
  CorrectFeedbackPayload,
  GalleryFilterClass,
} from "@/types/inspection";

export function useHealthMonitor() {
  const setBackendHealth = useAppStore((s) => s.setBackendHealth);

  const query = useQuery({
    queryKey: ["backend-health"],
    queryFn: checkBackendHealth,
    refetchInterval: 15000,
    retry: 1,
    staleTime: 5000,
  });

  useEffect(() => {
    if (query.data) {
      setBackendHealth(query.data.online, ENV_FORCE_MOCKS);
    }
  }, [query.data, setBackendHealth]);

  return query;
}

export function useGalleryQuery(defectClass: GalleryFilterClass) {
  const demoMode = useAppStore((s) => s.demoMode);
  const backendOnline = useAppStore((s) => s.backendOnline);

  return useQuery({
    queryKey: ["gallery", defectClass, demoMode],
    queryFn: () => fetchGallery(defectClass, demoMode || ENV_FORCE_MOCKS),
    enabled: backendOnline !== null || ENV_FORCE_MOCKS,
    retry: 2,
    staleTime: 60000,
  });
}

export function useInspectMutation() {
  const demoMode = useAppStore((s) => s.demoMode);
  return useMutation({
    mutationFn: (params: {
      file?: File | null;
      galleryFilename?: string | null;
      galleryUrl?: string | null;
      confThreshold: number;
      oodThreshold: number;
    }) =>
      runInspectionRequest({
        ...params,
        useDemoMode: demoMode || ENV_FORCE_MOCKS,
      }),
  });
}

export function useConfirmFeedbackMutation() {
  const demoMode = useAppStore((s) => s.demoMode);
  return useMutation({
    mutationFn: (payload: ConfirmFeedbackPayload) =>
      confirmFeedbackRequest(payload, demoMode || ENV_FORCE_MOCKS),
  });
}

export function useCorrectFeedbackMutation() {
  const demoMode = useAppStore((s) => s.demoMode);
  return useMutation({
    mutationFn: (payload: CorrectFeedbackPayload) =>
      correctFeedbackRequest(payload, demoMode || ENV_FORCE_MOCKS),
  });
}

export function useAssistantAskMutation() {
  const demoMode = useAppStore((s) => s.demoMode);
  return useMutation({
    mutationFn: (payload: AssistantAskPayload) =>
      askAssistantRequest(payload, demoMode || ENV_FORCE_MOCKS),
  });
}
