import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Printer,
  ShieldAlert,
} from "lucide-react";
import type { InspectionResponse } from "@/types/inspection";
import { useAppStore } from "@/store/useAppStore";
import {
  DEFECT_COLOR_MAP,
  formatDefectLabel,
  sanitizeClinicalText,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CountUpNumber } from "@/components/shared/CountUpNumber";
import { CopyButton } from "@/components/shared/CopyButton";
import { MorphologyCard } from "@/components/inspection/MorphologyCard";
import {
  ProbableHypothesisCard,
  ProcessAndFeedbackCards,
} from "@/components/inspection/DiagnosisAndProcessCards";
import { PrintableReport } from "@/components/inspection/PrintableReport";

interface InspectionResultsProps {
  data: InspectionResponse;
}

export function InspectionResults({ data }: InspectionResultsProps) {
  const selectedInstanceIndex = useAppStore((s) => s.selectedInstanceIndex);
  const setSelectedInstanceIndex = useAppStore((s) => s.setSelectedInstanceIndex);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dispositionOpen, setDispositionOpen] = useState(false);

  if (data.instances.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-panel border border-status-inspect/40 bg-status-inspect/10 p-6 space-y-2"
      >
        <div className="flex items-center gap-2 text-status-inspect">
          <CheckCircle2 className="h-5 w-5" />
          <h3 className="text-sm font-semibold">
            Clean Surface: No defects detected above the configured confidence cutoff
          </h3>
        </div>
        <p className="text-xs text-muted">
          Specimen meets acceptance thresholds at the active detection cutoff. Lower the
          confidence threshold in the sidebar if weak artifacts should be surfaced.
        </p>
      </motion.div>
    );
  }

  const safeIdx = Math.min(selectedInstanceIndex, data.instances.length - 1);
  const activeInstance = data.instances[safeIdx];
  const { fingerprint: fp, diagnosis: diag, decision: dec } = activeInstance;
  const clsStyle = DEFECT_COLOR_MAP[fp.class];
  const delta = fp.calibrated_confidence - fp.confidence;
  const deltaFormatted = `${delta >= 0 ? "+" : ""}${delta.toFixed(2)}`;
  const instanceKey = `${data.specimen.filename}::${safeIdx}::${fp.class}`;

  const dispositionColors =
    dec.action === "Escalate"
      ? {
          border: "border-l-status-escalate",
          badge: "border-status-escalate/50 bg-status-escalate/15 text-status-escalate",
        }
      : dec.action === "Grind"
      ? {
          border: "border-l-status-grind",
          badge: "border-status-grind/50 bg-status-grind/15 text-status-grind",
        }
      : {
          border: "border-l-status-inspect",
          badge: "border-status-inspect/50 bg-status-inspect/15 text-status-inspect",
        };

  const severityColors =
    fp.severity === "High"
      ? "border-status-escalate/40 bg-status-escalate/15 text-status-escalate"
      : fp.severity === "Medium"
      ? "border-status-grind/40 bg-status-grind/15 text-status-grind"
      : "border-status-inspect/40 bg-status-inspect/15 text-status-inspect";

  return (
    <>
      <motion.div
        key={instanceKey}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="space-y-3.5"
      >
        {/* Header Bar with Multi-Instance Selector & Print Button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[240px]">
            {data.instances.length > 1 ? (
              <div className="relative">
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted">
                  Active Defect Instance
                </label>
                <button
                  type="button"
                  aria-label="Active Defect Instance"
                  aria-expanded={dropdownOpen}
                  onClick={() => setDropdownOpen((o) => !o)}
                  className="flex h-9 w-full items-center justify-between rounded-lab border border-border bg-surface px-3 text-xs font-medium text-foreground hover:border-accent/60"
                >
                  <span className="flex items-center gap-2 truncate font-mono">
                    <span
                      style={{ backgroundColor: clsStyle?.hex || "#1F686B" }}
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                    />
                    <span className="truncate">
                      {`Instance #${safeIdx + 1}: ${fp.class.toUpperCase()} (Conf: ${fp.confidence.toFixed(
                        2
                      )}, Severity: ${fp.severity})`}
                    </span>
                  </span>
                  <ChevronDown className="h-4 w-4 text-muted shrink-0" />
                </button>

                {dropdownOpen && (
                  <div
                    role="listbox"
                    className="absolute left-0 right-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-lab border border-border bg-elevated p-1 shadow-xl"
                  >
                    {data.instances.map((inst, idx) => {
                      const dotColor = DEFECT_COLOR_MAP[inst.fingerprint.class]?.hex || "#1F686B";
                      const label = `Instance #${idx + 1}: ${inst.fingerprint.class.toUpperCase()} (Conf: ${inst.fingerprint.confidence.toFixed(
                        2
                      )}, Severity: ${inst.fingerprint.severity})`;
                      return (
                        <button
                          key={label}
                          type="button"
                          role="option"
                          aria-selected={idx === safeIdx}
                          onClick={() => {
                            setSelectedInstanceIndex(idx);
                            setDropdownOpen(false);
                          }}
                          className={`flex w-full items-center gap-2 rounded-[4px] px-2.5 py-2 text-left font-mono text-xs ${
                            idx === safeIdx
                              ? "bg-accent/20 text-foreground"
                              : "text-muted hover:bg-surface hover:text-foreground"
                          }`}
                        >
                          <span
                            style={{ backgroundColor: dotColor }}
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                          />
                          <span className="truncate">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Defect Characterization &amp; Metallurgical Diagnosis
              </div>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="self-end"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Inspection Report</span>
          </Button>
        </div>

        {/* TOP: Probable Origin Hypothesis Card */}
        <ProbableHypothesisCard key={`hyp-${instanceKey}`} diagnosis={diag} />

        {/* 4-Column KPI Summary Bar */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-panel border border-border bg-surface p-3 space-y-1.5 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
              Class
            </span>
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-xs font-semibold ${clsStyle?.bg} ${clsStyle?.text} ${clsStyle?.border}`}
              >
                <span
                  style={{ backgroundColor: clsStyle?.hex }}
                  className="h-2 w-2 rounded-full"
                />
                <span>{formatDefectLabel(fp.class)}</span>
              </span>
            </div>
          </div>

          <div className="rounded-panel border border-border bg-surface p-3 space-y-1 shadow-sm">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Raw Confidence
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Temperature scaling explanation"
                    className="text-muted hover:text-foreground"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  Post-hoc Temperature Scaling (T = 2.3972) recalibrates raw detector logits to reduce overconfidence and improve Expected Calibration Error.
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="font-mono text-lg font-bold text-foreground">
              <CountUpNumber value={fp.confidence} decimals={2} />
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              <span className="text-muted">Calibrated {fp.calibrated_confidence.toFixed(2)}</span>
              <span
                className={
                  delta >= 0 ? "text-status-inspect" : "text-status-grind"
                }
              >
                ({deltaFormatted})
              </span>
            </div>
          </div>

          <div className="rounded-panel border border-border bg-surface p-3 space-y-1.5 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
              Severity Level
            </span>
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-block rounded border px-2 py-0.5 text-xs font-bold uppercase ${severityColors}`}
              >
                {fp.severity}
              </span>
              <span className="font-mono text-xs text-muted tabular-nums">
                {fp.severity_score.toFixed(2)}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas border border-border">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, fp.severity_score * 100)}%` }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className={`h-full ${
                  fp.severity === "High"
                    ? "bg-status-escalate"
                    : fp.severity === "Medium"
                    ? "bg-status-grind"
                    : "bg-status-inspect"
                }`}
              />
            </div>
          </div>

          <div className="rounded-panel border border-border bg-surface p-3 space-y-1 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
              Affected Area
            </span>
            <div className="font-mono text-lg font-bold text-foreground">
              <CountUpNumber value={fp.affected_area_pct} decimals={2} suffix="%" />
            </div>
            <div className="font-mono text-[11px] text-muted">
              {fp.width.toFixed(0)} x {fp.height.toFixed(0)} px
            </div>
          </div>
        </div>

        {/* ABOVE: Morphological Metrics Summary (closed by default) */}
        <MorphologyCard key={`morph-${instanceKey}`} fingerprint={fp} />

        {/* Collapsible Recommended Operational Disposition (closed by default) */}
        <div
          className={`instrument-panel rounded-panel border-l-4 ${dispositionColors.border} overflow-hidden`}
        >
          <button
            type="button"
            onClick={() => setDispositionOpen((o) => !o)}
            aria-expanded={dispositionOpen}
            className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-elevated/60 transition-colors"
          >
            <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-foreground">
              <motion.span
                animate={{ rotate: dispositionOpen ? 90 : 0 }}
                transition={{ duration: 0.16 }}
                className="inline-flex"
              >
                <ChevronRight className={`h-3.5 w-3.5 ${dispositionOpen ? "text-accent" : "text-muted"}`} />
              </motion.span>
              <ShieldAlert className="h-4 w-4 text-foreground" />
              <span>Recommended Operational Disposition</span>
            </span>
            <span
              className={`inline-flex items-center rounded-lab border px-2.5 py-0.5 font-mono text-[11px] font-extrabold tracking-wider ${dispositionColors.badge}`}
            >
              ACTION: {dec.action.toUpperCase()}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {dispositionOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="overflow-hidden"
              >
                <div className="border-t border-border p-4 space-y-2.5">
                  <p className="text-sm font-medium leading-relaxed text-foreground">
                    {sanitizeClinicalText(dec.rationale)}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-muted">
                    <span>Triggered Protocol:</span>
                    <code className="rounded border border-border bg-elevated px-2 py-0.5 font-mono text-[11px] text-foreground">
                      {dec.rule_triggered}
                    </code>
                    <CopyButton value={dec.rule_triggered} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Collapsible Lab Correlation & Domain Feedback (both closed by default) */}
        <ProcessAndFeedbackCards
          key={`pf-${instanceKey}`}
          instance={activeInstance}
          instanceKey={instanceKey}
        />
      </motion.div>

      <PrintableReport
        specimen={data.specimen}
        instance={activeInstance}
        instanceIndex={safeIdx}
        timestamp={new Date().toISOString()}
      />
    </>
  );
}
