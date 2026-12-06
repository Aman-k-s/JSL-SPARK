import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Code2, Table2 } from "lucide-react";
import type { DefectFingerprint } from "@/types/inspection";
import { CopyButton } from "@/components/shared/CopyButton";

interface MorphologyCardProps {
  fingerprint: DefectFingerprint;
}

export function MorphologyCard({ fingerprint }: MorphologyCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "json">("table");

  const structuredMetrics = {
    classification: fingerprint.class,
    bounding_box: fingerprint.bbox,
    raw_confidence: fingerprint.confidence,
    calibrated_confidence: fingerprint.calibrated_confidence,
    aspect_ratio: fingerprint.aspect_ratio,
    morphology: fingerprint.morphology,
    strip_location: fingerprint.location,
    normalized_centroid: fingerprint.normalized_centroid,
    affected_area_percent: fingerprint.affected_area_pct,
    distribution_pattern: fingerprint.pattern,
    computed_severity_score: fingerprint.severity_score,
  };

  const rows: { label: string; value: string }[] = [
    { label: "Classification", value: fingerprint.class },
    { label: "Bounding Box [x1, y1, x2, y2]", value: `[${fingerprint.bbox.join(", ")}]` },
    { label: "Raw Confidence", value: fingerprint.confidence.toFixed(4) },
    { label: "Calibrated Confidence", value: fingerprint.calibrated_confidence.toFixed(4) },
    { label: "Aspect Ratio", value: fingerprint.aspect_ratio.toFixed(2) },
    { label: "Morphology", value: fingerprint.morphology },
    { label: "Strip Position", value: fingerprint.location },
    {
      label: "Normalized Centroid",
      value: `(${fingerprint.normalized_centroid[0].toFixed(3)}, ${fingerprint.normalized_centroid[1].toFixed(3)})`,
    },
    { label: "Affected Area (%)", value: `${fingerprint.affected_area_pct.toFixed(2)}%` },
    { label: "Distribution Pattern", value: fingerprint.pattern },
    { label: "Computed Severity Score", value: fingerprint.severity_score.toFixed(3) },
  ];

  const [nx, ny] = fingerprint.normalized_centroid;
  const dotX = Math.min(Math.max(nx * 100, 4), 96);
  const dotY = Math.min(Math.max(ny * 100, 4), 96);
  const jsonString = JSON.stringify(structuredMetrics, null, 2);

  return (
    <div className="instrument-panel rounded-panel overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-elevated/60 transition-colors"
      >
        <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted">
          <motion.span
            animate={{ rotate: expanded ? 90 : 0 }}
            transition={{ duration: 0.16 }}
            className="inline-flex"
          >
            <ChevronRight className={`h-3.5 w-3.5 ${expanded ? "text-accent" : "text-muted"}`} />
          </motion.span>
          <span>Morphological Metrics Summary</span>
        </span>

        <span className="font-mono text-[11px] text-foreground">
          {fingerprint.morphology} | {fingerprint.location} | {fingerprint.pattern}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-border p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-lab border border-border bg-elevated p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={`flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium ${
                      viewMode === "table"
                        ? "bg-surface text-foreground shadow-sm"
                        : "text-muted hover:text-foreground"
                    }`}
                  >
                    <Table2 className="h-3.5 w-3.5" />
                    <span>Table</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("json")}
                    className={`flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium ${
                      viewMode === "json"
                        ? "bg-surface text-foreground shadow-sm"
                        : "text-muted hover:text-foreground"
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>Raw JSON</span>
                  </button>
                </div>

                <CopyButton value={jsonString} label="Copy JSON" />
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                <div className="xl:col-span-8">
                  {viewMode === "table" ? (
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {rows.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between gap-2 rounded-[4px] border border-border/70 bg-elevated/60 px-2.5 py-1.5"
                        >
                          <span className="text-[11px] text-muted">{row.label}</span>
                          <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <pre className="max-h-64 overflow-auto rounded-lab border border-border bg-canvas p-3 font-mono text-[11px] leading-relaxed text-accent">
                      {jsonString}
                    </pre>
                  )}
                </div>

                {/* Strip Coordinate Mini-Map */}
                <div className="xl:col-span-4 rounded-lab border border-border bg-elevated/60 p-3 flex flex-col justify-between">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                      Strip Spatial Map
                    </span>
                    <span className="font-mono text-[10px] text-foreground uppercase">
                      {fingerprint.location}
                    </span>
                  </div>

                  <div className="relative mx-auto aspect-square w-full max-w-[140px] rounded border border-border bg-canvas overflow-hidden">
                    <div className="absolute inset-0 bg-amber-500/10" />
                    <div className="absolute inset-[15%] border border-dashed border-border bg-surface/90" />

                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 360, damping: 20 }}
                      style={{ left: `${dotX}%`, top: `${dotY}%` }}
                      title={`Normalized Centroid (${nx.toFixed(3)}, ${ny.toFixed(3)})`}
                      className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-accent shadow-[0_0_8px_#1F686B]"
                    />
                  </div>

                  <p className="mt-2 text-center font-mono text-[10px] text-muted">
                    Shaded band: 15% edge margin
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
