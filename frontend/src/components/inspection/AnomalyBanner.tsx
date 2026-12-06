import { motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import type { AnomalyEvaluation } from "@/types/inspection";

export function AnomalyBanner({ anomaly }: { anomaly: AnomalyEvaluation }) {
  if (!anomaly.is_anomaly) return null;

  const scorePct = Math.min(Math.max(anomaly.anomaly_score * 100, 0), 100);
  const thresholdPct = Math.min(Math.max(anomaly.threshold * 100, 0), 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{
        opacity: 1,
        y: 0,
        boxShadow: [
          "0 0 0 0 rgba(225, 29, 72, 0)",
          "0 0 0 6px rgba(225, 29, 72, 0.25)",
          "0 0 0 0 rgba(225, 29, 72, 0)",
        ],
      }}
      transition={{ duration: 0.55 }}
      role="alert"
      className="hazard-stripe-border rounded-panel bg-surface p-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded border border-rose-700/50 bg-rose-700/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-rose-900">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Alert: Out-of-Distribution Defect Candidate</span>
          </div>
          <p className="text-xs leading-relaxed text-foreground">
            This specimen deviates from the training distribution. Metallurgist review is
            required before any disposition is acted upon.
          </p>
        </div>

        <div className="w-full max-w-sm rounded-lab border border-border bg-elevated/90 p-3 space-y-2">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="text-muted">Max YOLO Conf</span>
            <span className="font-semibold text-foreground tabular-nums">
              {anomaly.yolo_confidence.toFixed(2)}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-muted">Anomaly Score vs Threshold</span>
              <span className="font-semibold text-rose-900 tabular-nums">
                {anomaly.anomaly_score.toFixed(3)} / {anomaly.threshold.toFixed(2)}
              </span>
            </div>

            <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-border bg-canvas">
              <div
                style={{ width: `${scorePct}%` }}
                className="h-full bg-gradient-to-r from-amber-500 to-rose-600 transition-all duration-300"
              />
              <div
                style={{ left: `${thresholdPct}%` }}
                title={`Threshold: ${anomaly.threshold.toFixed(2)}`}
                className="absolute inset-y-0 w-0.5 bg-foreground shadow-[0_0_4px_#fff]"
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
