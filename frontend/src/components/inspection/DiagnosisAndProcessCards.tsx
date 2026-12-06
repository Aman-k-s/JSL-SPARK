import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  FileEdit,
  Loader2,
  Microscope,
} from "lucide-react";
import { TELEMETRY_SIMULATION_DISCLAIMER } from "@/config/brand";
import {
  useConfirmFeedbackMutation,
  useCorrectFeedbackMutation,
} from "@/hooks/useMetalinspectApi";
import { useAppStore } from "@/store/useAppStore";
import {
  formatDefectLabel,
  ORDERED_DEFECT_CLASSES,
  sanitizeClinicalText,
} from "@/lib/utils";
import type {
  DefectClass,
  InspectionInstance,
  MetallurgicalDiagnosis,
} from "@/types/inspection";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CopyButton } from "@/components/shared/CopyButton";

export function ProbableHypothesisCard({
  diagnosis,
}: {
  diagnosis: MetallurgicalDiagnosis;
}) {
  const [altOpen, setAltOpen] = useState(false);
  const [passagesOpen, setPassagesOpen] = useState(false);

  const similarityPct = Math.round(diagnosis.confidence * 100);

  return (
    <div className="instrument-panel rounded-panel border-t-2 border-t-accent p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Microscope className="h-4 w-4 text-accent" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Probable Origin Hypothesis
          </h3>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-foreground">
        {sanitizeClinicalText(diagnosis.probable_origin_hypothesis)}
      </p>

      <div className="rounded-lab border-l-4 border-accent border border-border bg-elevated/80 p-3 space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-wider text-accent">
          Recommended Investigation Action
        </div>
        <p className="text-xs leading-relaxed text-foreground">
          {sanitizeClinicalText(diagnosis.recommended_investigation)}
        </p>
      </div>

      {/* Collapsible Alternative Hypotheses (closed by default) */}
      <div className="rounded-lab border border-border/80 bg-elevated/40">
        <button
          type="button"
          onClick={() => setAltOpen(!altOpen)}
          aria-expanded={altOpen}
          className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-muted hover:text-foreground"
        >
          <span className="flex items-center gap-1.5">
            <motion.span
              animate={{ rotate: altOpen ? 90 : 0 }}
              transition={{ duration: 0.16 }}
              className="inline-flex"
            >
              <ChevronRight className={`h-3.5 w-3.5 ${altOpen ? "text-accent" : ""}`} />
            </motion.span>
            <span>Alternative Hypotheses</span>
          </span>
        </button>
        <AnimatePresence initial={false}>
          {altOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <div className="border-t border-border/70 px-3 py-2.5 text-xs leading-relaxed text-foreground/90">
                {sanitizeClinicalText(diagnosis.alternative_hypotheses)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Traceability Footer */}
      <div className="border-t border-border pt-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[11px] font-medium text-muted">Cited KB Passage:</span>
          <span className="rounded border border-border bg-elevated px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
            {diagnosis.cited_passage_id}
          </span>
          <CopyButton value={diagnosis.cited_passage_id} />

          <span className="rounded border border-accent/35 bg-accent/10 px-2 py-0.5 font-mono text-[11px] uppercase text-accent">
            {diagnosis.evidence_level}
          </span>

          <div className="flex items-center gap-1">
            {diagnosis.source_ids.map((sid) => (
              <span
                key={sid}
                className="rounded border border-border bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-foreground"
              >
                {sid}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-muted">{diagnosis.source_citations}</p>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-muted">Retrieval Similarity</span>
            <div className="h-2 w-20 overflow-hidden rounded-full border border-border bg-canvas">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, Math.max(0, similarityPct))}%` }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="h-full bg-accent"
              />
            </div>
            <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
              {similarityPct}%
            </span>
          </div>
        </div>
      </div>

      {/* Collapsible Retrieved Passages (closed by default) */}
      <div className="rounded-lab border border-border/80 bg-elevated/40">
        <button
          type="button"
          onClick={() => setPassagesOpen(!passagesOpen)}
          aria-expanded={passagesOpen}
          className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-muted hover:text-foreground"
        >
          <span className="flex items-center gap-1.5">
            <motion.span
              animate={{ rotate: passagesOpen ? 90 : 0 }}
              transition={{ duration: 0.16 }}
              className="inline-flex"
            >
              <ChevronRight className={`h-3.5 w-3.5 ${passagesOpen ? "text-accent" : ""}`} />
            </motion.span>
            <BookOpen className="h-3.5 w-3.5 text-accent" />
            <span>Retrieved Passages ({diagnosis.retrieved_passages.length})</span>
          </span>
        </button>
        <AnimatePresence initial={false}>
          {passagesOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <div className="border-t border-border/70 p-3 space-y-2.5">
                <div className="rounded bg-canvas px-2.5 py-1.5 font-mono text-[11px] text-muted">
                  Query: {sanitizeClinicalText(diagnosis.query_used)}
                </div>
                {diagnosis.retrieved_passages.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lab border border-border bg-surface p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-accent">
                        [{p.id}]
                      </span>
                      <span className="font-mono text-[11px] text-muted tabular-nums">
                        Score: {p.score.toFixed(3)}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-foreground/90">
                      {sanitizeClinicalText(p.text)}
                    </p>
                    <p className="font-mono text-[10px] text-muted">{p.source}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

interface ProcessAndFeedbackCardsProps {
  instance: InspectionInstance;
  instanceKey: string;
}

export function ProcessAndFeedbackCards({
  instance,
  instanceKey,
}: ProcessAndFeedbackCardsProps) {
  const { fingerprint, diagnosis, process } = instance;
  const confirmedInstanceIds = useAppStore((s) => s.confirmedInstanceIds);
  const markInstanceConfirmed = useAppStore((s) => s.markInstanceConfirmed);
  const pushToast = useAppStore((s) => s.pushToast);

  const [processOpen, setProcessOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [corrClass, setCorrClass] = useState<DefectClass>(fingerprint.class);
  const [corrText, setCorrText] = useState("");
  const [corrResultMsg, setCorrResultMsg] = useState<string | null>(null);
  const [corrError, setCorrError] = useState<string | null>(null);

  const confirmMutation = useConfirmFeedbackMutation();
  const correctMutation = useCorrectFeedbackMutation();

  const confirmedEventId = confirmedInstanceIds[instanceKey];

  const handleConfirm = () => {
    confirmMutation.mutate(
      { fingerprint, diagnosis },
      {
        onSuccess: (res) => {
          markInstanceConfirmed(instanceKey, res.event_id);
          pushToast({
            title: "Diagnosis Confirmed",
            description: `Logged assessment under Event ID ${res.event_id}.`,
            variant: "success",
          });
        },
        onError: (err) => {
          pushToast({
            title: "Confirmation Failed",
            description: (err as { message?: string }).message || "Could not record confirmation.",
            variant: "error",
          });
        },
      }
    );
  };

  const handleCorrectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCorrError(null);
    if (corrText.trim().length < 10) {
      setCorrError("Please provide at least 10 characters explaining the verified metallurgical mechanism.");
      return;
    }

    correctMutation.mutate(
      {
        defect_class: corrClass,
        corrected_origin: corrText.trim(),
        fingerprint,
        original_diagnosis: diagnosis,
      },
      {
        onSuccess: (res) => {
          const msg = `${res.message} Active knowledge base passages: ${res.total_passages}.`;
          setCorrResultMsg(msg);
          setCorrectionOpen(false);
          setCorrText("");
          pushToast({
            title: `Correction Indexed (${res.passage_id})`,
            description: `Knowledge base updated to ${res.total_passages} passages.`,
            variant: "success",
          });
        },
        onError: (err) => {
          setCorrError(
            (err as { message?: string }).message || "Failed to commit correction to knowledge base."
          );
        },
      }
    );
  };

  const anomalyString = process.anomalous_parameters.join(" ").toLowerCase();
  const isMetricAnomalous = (key: string): boolean => {
    const lk = key.toLowerCase();
    if (lk.includes("furnace") && anomalyString.includes("furnace")) return true;
    if (lk.includes("descaling") && anomalyString.includes("descaling")) return true;
    if (lk.includes("speed") && anomalyString.includes("speed")) return true;
    if ((lk.includes("cycles") || lk.includes("tonnage")) && (anomalyString.includes("cycles") || anomalyString.includes("regrind"))) return true;
    if ((lk.includes("composition") || lk.includes("chemistry")) && (anomalyString.includes("copper") || anomalyString.includes("oxygen")))
      return true;
    return false;
  };

  return (
    <div className="space-y-3">
      {/* Collapsible Laboratory Parameter & Process Correlation (closed by default) */}
      <div className="instrument-panel rounded-panel overflow-hidden">
        <button
          type="button"
          onClick={() => setProcessOpen(!processOpen)}
          aria-expanded={processOpen}
          className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-elevated/60 transition-colors"
        >
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted">
            <motion.span
              animate={{ rotate: processOpen ? 90 : 0 }}
              transition={{ duration: 0.16 }}
              className="inline-flex"
            >
              <ChevronRight className={`h-3.5 w-3.5 ${processOpen ? "text-accent" : "text-muted"}`} />
            </motion.span>
            <Activity className="h-3.5 w-3.5 text-accent" />
            <span>Lab Parameter &amp; Process Correlation</span>
          </span>
          <span className="font-mono text-[11px] text-muted">
            {process.batch_id}
          </span>
        </button>

        <AnimatePresence initial={false}>
          {processOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <div className="border-t border-border p-4 space-y-3.5">
            <div className="rounded-lab border border-amber-700/40 bg-amber-700/10 px-3 py-2 text-xs font-medium text-amber-950">
              NOTICE: {TELEMETRY_SIMULATION_DISCLAIMER}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-muted">Lab Sample ID:</span>
                <span className="font-mono font-semibold text-foreground">
                  {process.batch_id}
                </span>
                <CopyButton value={process.batch_id} />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted">Alloy Coupon:</span>
                <span className="font-mono font-semibold text-foreground">
                  {sanitizeClinicalText(process.steel_grade)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(process.telemetry).map(([k, v]) => {
                const flagged = isMetricAnomalous(k);
                const formattedVal =
                  typeof v === "object" && v !== null
                    ? Object.entries(v)
                        .map(([ck, cv]) => `${ck}:${cv}`)
                        .join(" ")
                    : String(v);
                return (
                  <div
                    key={k}
                    className={`rounded-lab border p-2.5 ${
                      flagged
                        ? "border-amber-700/50 bg-amber-700/10"
                        : "border-border bg-elevated/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-medium text-muted">{k}</span>
                      {flagged && (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-800" />
                      )}
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-foreground tabular-nums break-words">
                      {formattedVal}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lab border border-border bg-elevated/40 p-3 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Laboratory Metallurgical Mechanism
              </span>
              <p className="text-xs leading-relaxed text-foreground">
                {sanitizeClinicalText(process.correlation_mechanism)}
              </p>
            </div>

            {process.anomalous_parameters.length > 0 && (
              <div className="rounded-lab border border-amber-700/40 bg-amber-700/10 p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Flagged Lab Parameter Deviations</span>
                </div>
                <ul className="list-disc pl-5 text-xs text-foreground/90 space-y-0.5">
                  {process.anomalous_parameters.map((item) => (
                    <li key={item} className="font-mono text-[11px]">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Collapsible Domain Feedback & Knowledge Validation (closed by default) */}
      <div className="instrument-panel rounded-panel overflow-hidden">
        <button
          type="button"
          onClick={() => setFeedbackOpen(!feedbackOpen)}
          aria-expanded={feedbackOpen}
          className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-elevated/60 transition-colors"
        >
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted">
            <motion.span
              animate={{ rotate: feedbackOpen ? 90 : 0 }}
              transition={{ duration: 0.16 }}
              className="inline-flex"
            >
              <ChevronRight className={`h-3.5 w-3.5 ${feedbackOpen ? "text-accent" : "text-muted"}`} />
            </motion.span>
            <span>Domain Feedback &amp; Knowledge Validation</span>
          </span>
          {confirmedEventId && (
            <span className="font-mono text-[11px] text-status-inspect font-semibold">
              {confirmedEventId}
            </span>
          )}
        </button>

        <AnimatePresence initial={false}>
          {feedbackOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <div className="border-t border-border p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={Boolean(confirmedEventId) || confirmMutation.isPending}
                onClick={handleConfirm}
              >
                {confirmMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-status-inspect" />
                )}
                <span>
                  {confirmedEventId
                    ? "Diagnosis Confirmed"
                    : "Confirm Diagnosis Assessment"}
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCorrClass(fingerprint.class);
                  setCorrError(null);
                  setCorrectionOpen(true);
                }}
              >
                <FileEdit className="h-4 w-4 text-accent" />
                <span>Submit Technical Correction</span>
              </Button>
            </div>

            {confirmedEventId && (
              <div className="flex items-center gap-2 rounded-lab border border-status-inspect/40 bg-status-inspect/10 px-3 py-2 text-xs text-status-inspect">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Assessment recorded under Event ID{" "}
                  <code className="font-mono font-bold">{confirmedEventId}</code>
                </span>
              </div>
            )}

            {corrResultMsg && (
              <div className="flex items-center gap-2 rounded-lab border border-accent/40 bg-accent/10 px-3 py-2 text-xs text-foreground">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />
                <span>{corrResultMsg}</span>
              </div>
            )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Technical Correction Modal */}
      <Dialog open={correctionOpen} onOpenChange={setCorrectionOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Submit Technical Correction</DialogTitle>
            <DialogDescription>
              Register an expert metallurgical correction into the knowledge base vector index.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCorrectSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="corr-defect-class"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted"
              >
                Validated Defect Classification
              </label>
              <select
                id="corr-defect-class"
                value={corrClass}
                onChange={(e) => setCorrClass(e.target.value as DefectClass)}
                className="h-9 w-full rounded-lab border border-border bg-elevated px-3 text-xs font-medium text-foreground focus:border-accent focus:outline-none"
              >
                {ORDERED_DEFECT_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {formatDefectLabel(cls)} ({cls})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="corr-explanation"
                  className="text-[11px] font-bold uppercase tracking-wider text-muted"
                >
                  Corrective Metallurgical Explanation
                </label>
                <span className="font-mono text-[10px] text-muted tabular-nums">
                  {corrText.trim().length} / 10 min chars
                </span>
              </div>
              <textarea
                id="corr-explanation"
                rows={4}
                value={corrText}
                onChange={(e) => setCorrText(e.target.value)}
                placeholder="Specify validated mechanism, thermal/mechanical contact condition, or metallurgical evidence..."
                className="w-full rounded-lab border border-border bg-elevated p-3 text-xs text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>

            {corrError && (
              <p className="text-xs text-status-escalate">{corrError}</p>
            )}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCorrectionOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={correctMutation.isPending}>
                {correctMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Re-indexing...</span>
                  </>
                ) : (
                  <span>Commit to Knowledge Base</span>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
