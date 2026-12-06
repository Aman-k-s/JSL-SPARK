import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, RefreshCw, ScanSearch } from "lucide-react";
import { useInspectMutation } from "@/hooks/useMetalinspectApi";
import { useAppStore } from "@/store/useAppStore";
import type { ApiError } from "@/types/inspection";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SpecimenInputCard } from "@/components/inspection/SpecimenInputCard";
import { AnomalyBanner } from "@/components/inspection/AnomalyBanner";
import { SpecimenCanvas } from "@/components/inspection/SpecimenCanvas";
import { InspectionResults } from "@/components/inspection/InspectionResults";

interface InspectionWorkspaceProps {
  registerRunTrigger: (fn: () => void) => void;
  filterSelectRef: React.RefObject<HTMLSelectElement | null>;
}

export function InspectionWorkspace({
  registerRunTrigger,
  filterSelectRef,
}: InspectionWorkspaceProps) {
  const inputMode = useAppStore((s) => s.inputMode);
  const uploadedFile = useAppStore((s) => s.uploadedFile);
  const selectedGalleryFilename = useAppStore((s) => s.selectedGalleryFilename);
  const selectedGalleryUrl = useAppStore((s) => s.selectedGalleryUrl);
  const confThreshold = useAppStore((s) => s.confThreshold);
  const oodThreshold = useAppStore((s) => s.oodThreshold);
  const hasRunInspection = useAppStore((s) => s.hasRunInspection);
  const inspectionResult = useAppStore((s) => s.inspectionResult);
  const setInspectionResult = useAppStore((s) => s.setInspectionResult);
  const clearActiveContext = useAppStore((s) => s.clearActiveContext);
  const backendOnline = useAppStore((s) => s.backendOnline);
  const demoMode = useAppStore((s) => s.demoMode);
  const pushToast = useAppStore((s) => s.pushToast);

  const inspectMutation = useInspectMutation();
  const [inspectError, setInspectError] = useState<ApiError | null>(null);
  const [isDebouncedRerunning, setIsDebouncedRerunning] = useState(false);

  const initialAutoRunDone = useRef(false);
  const prevThresholds = useRef({ conf: confThreshold, ood: oodThreshold });

  const executeInspection = useCallback(
    (incrementCount: boolean) => {
      if (inputMode === "upload" && !uploadedFile) return;
      if (inputMode === "gallery" && !selectedGalleryFilename) return;

      setInspectError(null);
      inspectMutation.mutate(
        {
          file: inputMode === "upload" ? uploadedFile : null,
          galleryFilename:
            inputMode === "gallery" ? selectedGalleryFilename : null,
          galleryUrl: inputMode === "gallery" ? selectedGalleryUrl : null,
          confThreshold,
          oodThreshold,
        },
        {
          onSuccess: (data) => {
            setIsDebouncedRerunning(false);
            if (data.detections.length === 0) {
              setInspectionResult(data, incrementCount);
              // Ensure clean state drops active context if needed
            } else {
              setInspectionResult(data, incrementCount);
            }
          },
          onError: (err) => {
            setIsDebouncedRerunning(false);
            const normalized = err as unknown as ApiError;
            setInspectError(normalized);
            pushToast({
              title: "Inspection Failed",
              description: normalized.message || "Unable to complete inspection.",
              variant: "error",
            });
          },
        }
      );
    },
    [
      confThreshold,
      inputMode,
      inspectMutation,
      oodThreshold,
      pushToast,
      selectedGalleryFilename,
      selectedGalleryUrl,
      setInspectionResult,
      uploadedFile,
    ]
  );

  // Register handler for header/command-palette/Enter shortcut
  useEffect(() => {
    registerRunTrigger(() => executeInspection(true));
  }, [executeInspection, registerRunTrigger]);

  // Auto-run default gallery specimen once on initial load so demo works out-of-the-box
  useEffect(() => {
    if (
      !initialAutoRunDone.current &&
      backendOnline !== null &&
      selectedGalleryFilename &&
      selectedGalleryUrl &&
      !inspectionResult
    ) {
      initialAutoRunDone.current = true;
      executeInspection(true);
    }
  }, [
    backendOnline,
    demoMode,
    executeInspection,
    inspectionResult,
    selectedGalleryFilename,
    selectedGalleryUrl,
  ]);

  // Debounced (400 ms) automatic re-run when sidebar sliders change after first run
  useEffect(() => {
    const changed =
      prevThresholds.current.conf !== confThreshold ||
      prevThresholds.current.ood !== oodThreshold;
    prevThresholds.current = { conf: confThreshold, ood: oodThreshold };

    if (!changed || !hasRunInspection) return;

    setIsDebouncedRerunning(true);
    const timer = window.setTimeout(() => {
      executeInspection(false);
    }, 400);

    return () => window.clearTimeout(timer);
  }, [confThreshold, oodThreshold, hasRunInspection, executeInspection]);

  // Sync clean state clearing active diagnosis/fingerprint if 0 detections
  useEffect(() => {
    if (inspectionResult && inspectionResult.instances.length === 0) {
      // Keep specimen image visible on left while Tab 2 sees 0 active instances
    }
  }, [inspectionResult, clearActiveContext]);

  return (
    <div className="space-y-5">
      <div className="no-print">
        <SpecimenInputCard
          onRunInspection={() => executeInspection(true)}
          isInspecting={inspectMutation.isPending}
          isDebouncedRerunning={isDebouncedRerunning}
          filterSelectRef={filterSelectRef}
        />
      </div>

      {/* Full-width Error Banner */}
      {inspectError && (
        <div
          role="alert"
          className="no-print flex flex-wrap items-center justify-between gap-3 rounded-panel border border-status-escalate/45 bg-status-escalate/10 p-4 text-xs"
        >
          <div className="flex items-start gap-2.5 text-status-escalate">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">{inspectError.code.replace(/_/g, " ")}</p>
              <p className="mt-0.5 text-foreground/90">{inspectError.message}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => executeInspection(true)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Inspection</span>
          </Button>
        </div>
      )}

      {/* OOD Anomaly Banner */}
      {inspectionResult?.anomaly && (
        <div className="no-print">
          <AnomalyBanner anomaly={inspectionResult.anomaly} />
        </div>
      )}

      {/* Results Workspace */}
      {inspectMutation.isPending && !inspectionResult ? (
        <div className="no-print grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-3 rounded-panel border border-border bg-surface p-4">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="aspect-square w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      ) : inspectionResult ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          <div className="no-print lg:col-span-5">
            <SpecimenCanvas
              specimen={inspectionResult.specimen}
              detections={inspectionResult.detections}
              isInspecting={inspectMutation.isPending}
            />
          </div>
          <div className="lg:col-span-7">
            <InspectionResults data={inspectionResult} />
          </div>
        </div>
      ) : (
        <div className="no-print flex flex-col items-center justify-center rounded-panel border border-dashed border-border bg-surface/60 px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-elevated text-accent">
            <ScanSearch className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            Ready for Surface Defect Analysis
          </h3>
          <p className="mt-1 max-w-md text-xs text-muted">
            Upload a steel surface specimen image or choose a sample from the 6-class
            validation gallery above, then select Run Inspection.
          </p>
        </div>
      )}
    </div>
  );
}
