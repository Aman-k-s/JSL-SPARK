export type DefectClass =
  | "inclusion"
  | "patches"
  | "pitted_surface"
  | "rolled-in_scale"
  | "scratches"
  | "crazing";

export type GalleryFilterClass = "all" | DefectClass;

export type SeverityLevel = "High" | "Medium" | "Low";
export type OperationalAction = "Escalate" | "Grind" | "Inspect";
export type SurfacePattern = "repetitive" | "isolated" | "none";

export interface Detection {
  class: DefectClass;
  bbox: [number, number, number, number];
  confidence: number;
}

export interface DefectFingerprint {
  class: DefectClass;
  bbox: [number, number, number, number];
  confidence: number;
  calibrated_confidence: number;
  width: number;
  height: number;
  aspect_ratio: number;
  morphology: "elongated" | "compact";
  centroid: [number, number];
  normalized_centroid: [number, number];
  location: "edge" | "center";
  affected_area_pct: number;
  severity: SeverityLevel;
  severity_score: number;
  pattern: SurfacePattern;
}

export interface RetrievedPassage {
  id: string;
  defect_class: string;
  text: string;
  source: string;
  source_ids: string[];
  evidence_level: string;
  relation_type?: string;
  diagnostic_use?: string;
  score: number;
}

export interface MetallurgicalDiagnosis {
  probable_origin?: string;
  probable_origin_hypothesis: string;
  recommended_investigation: string;
  alternative_hypotheses: string;
  cited_passage_id: string;
  source_ids: string[];
  evidence_level: string;
  source_citations: string;
  confidence: number;
  retrieved_passages: RetrievedPassage[];
  query_used: string;
}

export interface OperationalDecision {
  action: OperationalAction;
  rationale: string;
  rule_triggered: string;
}

export interface ProcessTelemetry {
  is_simulated: boolean;
  disclaimer: string;
  batch_id: string;
  steel_grade: string;
  telemetry: Record<string, string | number | Record<string, number>>;
  correlation_mechanism: string;
  anomalous_parameters: string[];
}

export interface InspectionInstance {
  fingerprint: DefectFingerprint;
  diagnosis: MetallurgicalDiagnosis;
  decision: OperationalDecision;
  process: ProcessTelemetry;
}

export interface AnomalyEvaluation {
  anomaly_score: number;
  is_anomaly: boolean;
  status: string;
  threshold: number;
  yolo_confidence: number;
}

export interface SpecimenMetadata {
  filename: string;
  width: number;
  height: number;
  image_url: string;
}

export interface InspectionResponse {
  specimen: SpecimenMetadata;
  detections: Detection[];
  pattern: SurfacePattern;
  anomaly: AnomalyEvaluation;
  instances: InspectionInstance[];
}

export interface GalleryItem {
  filename: string;
  defect_class: DefectClass;
  url: string;
}

export interface GalleryResponse {
  total: number;
  items: GalleryItem[];
}

export interface HealthResponse {
  status: string;
}

export interface ConfirmFeedbackPayload {
  fingerprint: DefectFingerprint;
  diagnosis: MetallurgicalDiagnosis;
}

export interface ConfirmFeedbackResponse {
  status: string;
  event_id: string;
  type: string;
}

export interface CorrectFeedbackPayload {
  defect_class: DefectClass;
  corrected_origin: string;
  fingerprint: DefectFingerprint;
  original_diagnosis: MetallurgicalDiagnosis;
}

export interface CorrectFeedbackResponse {
  status: string;
  passage_id: string;
  total_passages: number;
  message: string;
}

export interface AssistantAskPayload {
  query: string;
  fingerprint: DefectFingerprint | null;
  diagnosis: MetallurgicalDiagnosis | null;
  history?: { role: "user" | "assistant"; content: string }[];
  k?: number;
}

export interface AssistantAskResponse {
  answer: string;
  cited_passages: RetrievedPassage[];
  query: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: RetrievedPassage[];
  timestamp: string;
  error?: string;
  retryQuery?: string;
}

export interface ApiError {
  status: number;
  code: "NETWORK_ERROR" | "VALIDATION_ERROR" | "MISSING_LLM_API_KEY" | "SERVER_ERROR";
  message: string;
  detail?: string;
}
