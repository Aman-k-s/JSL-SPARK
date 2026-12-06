import {
  APP_NAME,
  APP_TAGLINE,
  CREDIT_LINE,
  TELEMETRY_SIMULATION_DISCLAIMER,
} from "@/config/brand";
import type { InspectionInstance, SpecimenMetadata } from "@/types/inspection";
import { formatDefectLabel, sanitizeClinicalText } from "@/lib/utils";

interface PrintableReportProps {
  specimen: SpecimenMetadata;
  instance: InspectionInstance;
  instanceIndex: number;
  timestamp: string;
}

export function PrintableReport({
  specimen,
  instance,
  instanceIndex,
  timestamp,
}: PrintableReportProps) {
  const { fingerprint: fp, diagnosis: diag, decision: dec, process: proc } = instance;

  return (
    <div className="print-only p-8 text-slate-900 bg-white">
      <div className="border-b-2 border-slate-800 pb-4 mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {APP_NAME} | {APP_TAGLINE}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Laboratory Surface Defect Inspection &amp; Metallurgical Diagnostic Report
          </p>
        </div>
        <div className="text-right font-mono text-xs text-slate-700">
          <div>Specimen: {specimen.filename}</div>
          <div>Instance: #{instanceIndex + 1}</div>
          <div>Timestamp: {timestamp}</div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6 mb-6">
        <div className="col-span-5">
          <img
            src={specimen.image_url}
            alt={specimen.filename}
            className="w-full rounded border border-slate-300 object-contain max-h-56"
          />
          <p className="mt-1.5 font-mono text-[11px] text-slate-600">
            Resolution: {specimen.width} x {specimen.height} px
          </p>
        </div>

        <div className="col-span-7 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded border border-slate-300 p-2.5">
              <div className="text-[10px] font-bold uppercase text-slate-500">
                Defect Classification
              </div>
              <div className="text-base font-bold text-slate-900">
                {formatDefectLabel(fp.class)}
              </div>
            </div>
            <div className="rounded border border-slate-300 p-2.5">
              <div className="text-[10px] font-bold uppercase text-slate-500">
                Confidence (Raw / Calibrated)
              </div>
              <div className="font-mono text-base font-bold text-slate-900">
                {fp.confidence.toFixed(2)} / {fp.calibrated_confidence.toFixed(2)}
              </div>
            </div>
            <div className="rounded border border-slate-300 p-2.5">
              <div className="text-[10px] font-bold uppercase text-slate-500">
                Severity Level
              </div>
              <div className="text-base font-bold text-slate-900">
                {fp.severity} ({fp.severity_score.toFixed(3)})
              </div>
            </div>
            <div className="rounded border border-slate-300 p-2.5">
              <div className="text-[10px] font-bold uppercase text-slate-500">
                Affected Area
              </div>
              <div className="font-mono text-base font-bold text-slate-900">
                {fp.affected_area_pct.toFixed(2)}%
              </div>
            </div>
          </div>

          <div className="rounded border-l-4 border-slate-900 border border-slate-300 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-600">
                Recommended Operational Disposition
              </span>
              <span className="font-mono text-xs font-bold uppercase px-2 py-0.5 border border-slate-800 rounded">
                ACTION: {dec.action.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-slate-800 mt-1.5 leading-relaxed">
              {sanitizeClinicalText(dec.rationale)}
            </p>
            <p className="font-mono text-[10px] text-slate-600 mt-1">
              Triggered Protocol: {dec.rule_triggered}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded border border-slate-300 p-4 mb-5 space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Probable Origin Hypothesis &amp; Investigation Protocol
        </h2>
        <p className="text-xs leading-relaxed text-slate-900">
          {sanitizeClinicalText(diag.probable_origin_hypothesis)}
        </p>
        <div className="bg-slate-100 p-2.5 rounded text-xs">
          <strong>Recommended Investigation Action: </strong>
          {sanitizeClinicalText(diag.recommended_investigation)}
        </div>
        <div className="font-mono text-[10px] text-slate-600 pt-1">
          Cited Passage: [{diag.cited_passage_id}] | Evidence: {diag.evidence_level} | Sources:{" "}
          {diag.source_ids.join(", ")} | Similarity: {(diag.confidence * 100).toFixed(1)}%
        </div>
      </div>

      <div className="rounded border border-slate-300 p-4 mb-6 space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Process Telemetry Correlation
        </h2>
        <p className="text-[11px] italic text-slate-600">
          NOTICE: {TELEMETRY_SIMULATION_DISCLAIMER}
        </p>
        <div className="font-mono text-xs text-slate-800">
          Lab Sample ID: {proc.batch_id} | Alloy Coupon: {sanitizeClinicalText(proc.steel_grade)}
        </div>
        <p className="text-xs text-slate-800 leading-relaxed">
          {sanitizeClinicalText(proc.correlation_mechanism)}
        </p>
      </div>

      <div className="border-t border-slate-300 pt-3 flex items-center justify-between text-[11px] text-slate-600">
        <span>
          {APP_NAME} | {APP_TAGLINE}
        </span>
        <span>{CREDIT_LINE}</span>
      </div>
    </div>
  );
}
