import {
  Activity,
  ChevronLeft,
  ChevronRight,
  FileImage,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { SIDEBAR_TITLE } from "@/config/brand";
import { useAppStore } from "@/store/useAppStore";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

function SidebarContent({ collapsed }: { collapsed: boolean }) {
  const confThreshold = useAppStore((s) => s.confThreshold);
  const setConfThreshold = useAppStore((s) => s.setConfThreshold);
  const oodThreshold = useAppStore((s) => s.oodThreshold);
  const setOodThreshold = useAppStore((s) => s.setOodThreshold);
  const inputMode = useAppStore((s) => s.inputMode);
  const uploadedFile = useAppStore((s) => s.uploadedFile);
  const selectedGalleryFilename = useAppStore((s) => s.selectedGalleryFilename);
  const inspectionResult = useAppStore((s) => s.inspectionResult);
  const sessionInspectionCount = useAppStore((s) => s.sessionInspectionCount);
  const resetSession = useAppStore((s) => s.resetSession);
  const pushToast = useAppStore((s) => s.pushToast);

  const currentFilename =
    inspectionResult?.specimen.filename ||
    (inputMode === "upload" ? uploadedFile?.name : selectedGalleryFilename) ||
    "None selected";

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-4 py-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex h-9 w-9 items-center justify-center rounded-lab border border-border bg-surface text-accent">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
          </TooltipTrigger>
          <TooltipContent side="right">
            Confidence Cutoff: {confThreshold.toFixed(2)}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex h-9 w-9 items-center justify-center rounded-lab border border-border bg-surface text-muted">
              <ShieldAlert className="h-4 w-4" />
            </div>
          </TooltipTrigger>
          <TooltipContent side="right">
            OOD Sensitivity: {oodThreshold.toFixed(2)}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex h-9 w-9 items-center justify-center rounded-lab border border-border bg-surface font-mono text-xs text-foreground tabular-nums">
              {sessionInspectionCount}
            </div>
          </TooltipTrigger>
          <TooltipContent side="right">
            Inspections this session: {sessionInspectionCount}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              aria-label="Reset Session"
              onClick={() => {
                resetSession();
                pushToast({
                  title: "Session Reset",
                  description: "Parameters and inspection workspace cleared.",
                  variant: "info",
                });
              }}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">Reset Session</TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-accent" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Inference Parameters
            </span>
          </div>

          <div className="rounded-lab border border-border bg-surface p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="conf-slider"
                className="text-xs font-medium text-foreground"
              >
                Detection Confidence Cutoff
              </label>
              <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-xs font-semibold text-accent border border-border tabular-nums">
                {confThreshold.toFixed(2)}
              </span>
            </div>
            <Slider
              id="conf-slider"
              aria-label="Detection Confidence Cutoff"
              min={0.1}
              max={0.9}
              step={0.05}
              value={[confThreshold]}
              onValueChange={([v]) => setConfThreshold(Number(v.toFixed(2)))}
            />
            <div className="flex justify-between font-mono text-[10px] text-muted">
              <span>0.10</span>
              <span>0.50</span>
              <span>0.90</span>
            </div>
          </div>

          <div className="rounded-lab border border-border bg-surface p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ood-slider"
                className="text-xs font-medium text-foreground"
              >
                Out-of-Distribution Sensitivity
              </label>
              <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-xs font-semibold text-accent border border-border tabular-nums">
                {oodThreshold.toFixed(2)}
              </span>
            </div>
            <Slider
              id="ood-slider"
              aria-label="Out-of-Distribution Sensitivity"
              min={0.4}
              max={0.9}
              step={0.05}
              value={[oodThreshold]}
              onValueChange={([v]) => setOodThreshold(Number(v.toFixed(2)))}
            />
            <p className="text-[11px] leading-relaxed text-muted">
              Higher values flag more specimens as out-of-distribution.
            </p>
          </div>
        </div>

        <div className="space-y-3 border-t border-border pt-4">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-accent" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Session Telemetry
            </span>
          </div>

          <div className="rounded-lab border border-border bg-surface p-3 space-y-2.5">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-muted">
                Active Specimen
              </span>
              <div className="mt-1 flex items-center gap-1.5">
                <FileImage className="h-3.5 w-3.5 shrink-0 text-muted" />
                <span className="truncate font-mono text-xs text-foreground">
                  {currentFilename}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border/70 pt-2">
              <span className="text-xs text-muted">Inspections this session</span>
              <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                {sessionInspectionCount}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <Button
          variant="outline"
          className="w-full justify-center bg-surface"
          onClick={() => {
            resetSession();
            pushToast({
              title: "Session Reset",
              description: "Thresholds, results, and chat context restored to defaults.",
              variant: "info",
            });
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Session</span>
        </Button>
      </div>
    </div>
  );
}

export function Sidebar() {
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const setCollapsed = useAppStore((s) => s.setSidebarCollapsed);
  const mobileDrawerOpen = useAppStore((s) => s.mobileDrawerOpen);
  const setMobileDrawerOpen = useAppStore((s) => s.setMobileDrawerOpen);

  return (
    <>
      <aside
        aria-label={SIDEBAR_TITLE}
        className={`no-print hidden lg:flex flex-col shrink-0 border-r border-border bg-rail transition-[width] duration-200 ${
          collapsed ? "w-14" : "w-72"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border bg-rail px-3 py-2.5">
          {!collapsed && (
            <span className="truncate text-[11px] font-bold uppercase tracking-wider text-foreground">
              {SIDEBAR_TITLE}
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-lab p-1 text-muted hover:bg-surface hover:text-foreground transition-colors ml-auto"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <SidebarContent collapsed={collapsed} />
        </div>
      </aside>

      {mobileDrawerOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 flex-col border-r border-border bg-rail shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-foreground">
                {SIDEBAR_TITLE}
              </span>
              <button
                type="button"
                aria-label="Close sidebar drawer"
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-lab p-1 text-muted hover:bg-surface hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SidebarContent collapsed={false} />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
