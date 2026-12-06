import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  FileImage,
  FolderSearch,
  Loader2,
  Play,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useGalleryQuery } from "@/hooks/useMetalinspectApi";
import { useAppStore } from "@/store/useAppStore";
import {
  DEFECT_COLOR_MAP,
  formatDefectLabel,
  GALLERY_CLASS_OPTIONS,
} from "@/lib/utils";
import type { GalleryFilterClass } from "@/types/inspection";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const PIPELINE_STEPS = [
  "Detection",
  "Morphological Fingerprinting",
  "Anomaly Evaluation",
  "Metallurgical Diagnosis",
  "Disposition Decision",
  "Process Correlation",
] as const;

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png"];

interface SpecimenInputCardProps {
  onRunInspection: () => void;
  isInspecting: boolean;
  isDebouncedRerunning: boolean;
  filterSelectRef: React.RefObject<HTMLSelectElement | null>;
}

export function SpecimenInputCard({
  onRunInspection,
  isInspecting,
  isDebouncedRerunning,
  filterSelectRef,
}: SpecimenInputCardProps) {
  const inputMode = useAppStore((s) => s.inputMode);
  const setInputMode = useAppStore((s) => s.setInputMode);
  const uploadedFile = useAppStore((s) => s.uploadedFile);
  const uploadedPreviewUrl = useAppStore((s) => s.uploadedPreviewUrl);
  const setUploadedFile = useAppStore((s) => s.setUploadedFile);
  const galleryFilterClass = useAppStore((s) => s.galleryFilterClass);
  const setGalleryFilterClass = useAppStore((s) => s.setGalleryFilterClass);
  const selectedGalleryFilename = useAppStore((s) => s.selectedGalleryFilename);
  const setSelectedGalleryItem = useAppStore((s) => s.setSelectedGalleryItem);

  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const galleryQuery = useGalleryQuery(galleryFilterClass);
  const galleryItems = galleryQuery.data?.items ?? [];

  // Keep selected gallery item synchronized when filter changes or gallery loads
  useEffect(() => {
    if (galleryItems.length === 0) return;
    const match = galleryItems.find((item) => item.filename === selectedGalleryFilename);
    if (match) {
      setSelectedGalleryItem(match.filename, match.url);
    } else {
      setSelectedGalleryItem(galleryItems[0].filename, galleryItems[0].url);
    }
  }, [galleryItems, selectedGalleryFilename, setSelectedGalleryItem]);

  // Animate stepper progress while pipeline executes
  useEffect(() => {
    if (!isInspecting) {
      setActiveStepIndex(0);
      return;
    }
    setActiveStepIndex(0);
    const interval = window.setInterval(() => {
      setActiveStepIndex((prev) =>
        prev < PIPELINE_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 260);
    return () => window.clearInterval(interval);
  }, [isInspecting]);

  const handleFileSelection = (file: File | undefined | null) => {
    setUploadError(null);
    if (!file) return;

    const extValid = /\.(jpe?g|png)$/i.test(file.name);
    if (!ALLOWED_TYPES.includes(file.type) && !extValid) {
      setUploadError("Unsupported format. Please select a JPG, JPEG, or PNG specimen image.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setUploadError("File exceeds the 15 MB laboratory limit. Please upload a smaller specimen.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setUploadedFile(file, String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const canRun =
    !isInspecting &&
    ((inputMode === "upload" && uploadedFile !== null) ||
      (inputMode === "gallery" && selectedGalleryFilename !== null));

  return (
    <section
      aria-label="Specimen Acquisition"
      className="instrument-panel relative overflow-hidden rounded-panel border-t-2 border-t-accent p-4 sm:p-5"
    >
      <img
        src="/assets/grain-microstructure-bg.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-10 h-64 w-64 opacity-45 select-none"
      />
      <div className="relative z-10 flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-accent">
              Specimen Acquisition Stage
            </span>
            <h2 className="text-sm font-semibold text-foreground">
              Specimen Input &amp; Validation Gallery
            </h2>
          </div>

          <div
            role="radiogroup"
            aria-label="Input Selection Mode"
            className="inline-flex rounded-lab border border-border bg-canvas/70 p-1"
          >
            <button
              type="button"
              role="radio"
              aria-checked={inputMode === "upload"}
              onClick={() => setInputMode("upload")}
              className={`relative flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors ${
                inputMode === "upload" ? "text-[#142024]" : "text-muted hover:text-foreground"
              }`}
            >
              {inputMode === "upload" && (
                <motion.span
                  layoutId="input-mode-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="metalinspect-gradient-fill absolute inset-0 rounded-[4px] shadow-sm"
                />
              )}
              <UploadCloud className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">Upload Specimen Image</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={inputMode === "gallery"}
              onClick={() => setInputMode("gallery")}
              className={`relative flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors ${
                inputMode === "gallery" ? "text-[#142024]" : "text-muted hover:text-foreground"
              }`}
            >
              {inputMode === "gallery" && (
                <motion.span
                  layoutId="input-mode-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="metalinspect-gradient-fill absolute inset-0 rounded-[4px] shadow-sm"
                />
              )}
              <FolderSearch className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">Select From Validation Gallery</span>
            </button>
          </div>
        </div>

        {inputMode === "upload" ? (
          <div className="space-y-3">
            {!uploadedFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFileSelection(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`group flex cursor-pointer flex-col items-center justify-center rounded-panel border-2 border-dashed px-6 py-8 text-center transition-all ${
                  dragActive
                    ? "border-accent bg-accent/10 shadow-[inset_0_0_24px_rgba(168,206,207,0.35)]"
                    : "border-border bg-canvas/40 hover:border-accent/60 hover:bg-elevated/60"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  className="hidden"
                  onChange={(e) => handleFileSelection(e.target.files?.[0])}
                />
                <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-accent group-hover:scale-105 transition-transform">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  Drag and drop steel surface specimen, or click to browse
                </p>
                <p className="mt-1 font-mono text-xs text-muted">
                  Accepted formats: JPG, JPEG, PNG | Max size: 15 MB
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lab border border-border bg-elevated p-3">
                <div className="flex items-center gap-3 min-w-0">
                  {uploadedPreviewUrl ? (
                    <img
                      src={uploadedPreviewUrl}
                      alt={uploadedFile.name}
                      className="h-14 w-14 rounded-lab border border-border object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-lab border border-border bg-surface">
                      <FileImage className="h-6 w-6 text-muted" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-semibold text-foreground">
                      {uploadedFile.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted tabular-nums">
                      {(uploadedFile.size / 1024).toFixed(1)} KB | Ready for inspection
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Replace
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label="Clear uploaded file"
                    onClick={() => {
                      setUploadedFile(null, null);
                      setUploadError(null);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-status-escalate" />
                    <span>Clear</span>
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    className="hidden"
                    onChange={(e) => handleFileSelection(e.target.files?.[0])}
                  />
                </div>
              </div>
            )}

            {uploadError && (
              <div className="flex items-center gap-2 rounded-lab border border-status-escalate/40 bg-status-escalate/10 px-3 py-2 text-xs text-status-escalate">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-4">
                <label
                  htmlFor="defect-class-filter"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted"
                >
                  Filter Defect Class
                </label>
                <select
                  ref={filterSelectRef}
                  id="defect-class-filter"
                  value={galleryFilterClass}
                  onChange={(e) =>
                    setGalleryFilterClass(e.target.value as GalleryFilterClass)
                  }
                  className="h-9 w-full rounded-lab border border-border bg-elevated px-3 text-xs font-medium text-foreground focus:border-accent focus:outline-none"
                >
                  {GALLERY_CLASS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-8">
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="specimen-select"
                    className="text-[11px] font-bold uppercase tracking-wider text-muted"
                  >
                    Select Specimen
                  </label>
                  <span className="font-mono text-[11px] text-muted tabular-nums">
                    {galleryItems.length} specimens available
                  </span>
                </div>
                {galleryQuery.isLoading ? (
                  <Skeleton className="h-9 w-full" />
                ) : (
                  <select
                    id="specimen-select"
                    value={selectedGalleryFilename || ""}
                    onChange={(e) => {
                      const next = galleryItems.find(
                        (item) => item.filename === e.target.value
                      );
                      setSelectedGalleryItem(
                        e.target.value || null,
                        next?.url || null
                      );
                    }}
                    className="h-9 w-full rounded-lab border border-border bg-elevated px-3 font-mono text-xs text-foreground focus:border-accent focus:outline-none"
                  >
                    {galleryItems.map((item) => (
                      <option key={item.filename} value={item.filename}>
                        {item.filename} ({formatDefectLabel(item.defect_class)})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Thumbnail Strip */}
            {galleryQuery.isError ? (
              <div className="flex items-center justify-between rounded-lab border border-status-escalate/40 bg-status-escalate/10 px-3 py-2 text-xs text-status-escalate">
                <span>Failed to load validation gallery specimens.</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => galleryQuery.refetch()}
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry</span>
                </Button>
              </div>
            ) : galleryQuery.isLoading ? (
              <div className="flex gap-2 overflow-hidden">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-16 w-20 shrink-0" />
                ))}
              </div>
            ) : (
              <div
                aria-label="Validation Specimen Thumbnails"
                className="flex gap-2 overflow-x-auto pb-1.5"
              >
                {galleryItems.slice(0, 60).map((item) => {
                  const active = item.filename === selectedGalleryFilename;
                  const clsColor = DEFECT_COLOR_MAP[item.defect_class]?.hex || "#1F686B";
                  return (
                    <motion.button
                      key={item.filename}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => setSelectedGalleryItem(item.filename, item.url)}
                      title={`${item.filename} (${formatDefectLabel(item.defect_class)})`}
                      className={`group relative h-16 w-20 shrink-0 overflow-hidden rounded-lab border transition-colors ${
                        active
                          ? "border-accent ring-2 ring-accent/40"
                          : "border-border hover:border-accent/60"
                      }`}
                    >
                      <img
                        src={item.url}
                        alt={item.filename}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                      <span
                        style={{ backgroundColor: clsColor }}
                        className="absolute right-1 top-1 h-2 w-2 rounded-full ring-1 ring-black/60"
                      />
                      <span className="absolute inset-x-0 bottom-0 truncate bg-black/75 px-1 py-0.5 font-mono text-[9px] text-white">
                        {item.filename.replace(/\.jpg$/i, "")}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Action & Pipeline Progress Footer */}
        <div className="flex flex-col gap-3 border-t border-border/80 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              size="lg"
              disabled={!canRun}
              onClick={onRunInspection}
            >
              {isInspecting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing Specimen...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Run Inspection</span>
                </>
              )}
            </Button>

            {isDebouncedRerunning && (
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-accent">
                <RefreshCw className="h-3 w-3 animate-spin" />
                <span>Parameters changed, re-analyzing</span>
              </span>
            )}
          </div>

          <span className="font-mono text-[11px] text-muted">
            Press Enter to run | [ and ] to cycle instances
          </span>
        </div>

        {/* 6-Stage Pipeline Stepper while inspecting */}
        {isInspecting && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="grid grid-cols-2 gap-2 rounded-lab border border-border bg-canvas/70 p-3 sm:grid-cols-3 lg:grid-cols-6"
          >
            {PIPELINE_STEPS.map((step, idx) => {
              const done = idx < activeStepIndex;
              const current = idx === activeStepIndex;
              return (
                <div
                  key={step}
                  className={`flex items-center gap-2 rounded-[4px] border px-2 py-1.5 text-[11px] transition-colors ${
                    current
                      ? "border-accent/60 bg-accent/15 text-foreground"
                      : done
                      ? "border-status-inspect/40 bg-status-inspect/10 text-status-inspect"
                      : "border-border/60 bg-surface/50 text-muted"
                  }`}
                >
                  {done ? (
                    <Check className="h-3.5 w-3.5 shrink-0" />
                  ) : current ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-accent" />
                  ) : (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-border" />
                  )}
                  <span className="truncate font-medium">{step}</span>
                </div>
              );
            })}
          </motion.div>
        )}
      </div>
    </section>
  );
}
