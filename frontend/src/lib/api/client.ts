import type {
  ApiError,
  AssistantAskPayload,
  AssistantAskResponse,
  ConfirmFeedbackPayload,
  ConfirmFeedbackResponse,
  CorrectFeedbackPayload,
  CorrectFeedbackResponse,
  GalleryFilterClass,
  GalleryResponse,
  HealthResponse,
  InspectionResponse,
} from "@/types/inspection";
import {
  getMockAssistantAnswer,
  getMockConfirmFeedback,
  getMockCorrectFeedback,
  getMockGallery,
  getMockInspection,
} from "@/lib/mocks/mockData";

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") ||
  "http://localhost:8000";

export const ENV_FORCE_MOCKS = import.meta.env.VITE_USE_MOCKS === "true";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read uploaded image file."));
    reader.readAsDataURL(file);
  });
}

function normalizeHttpError(status: number, bodyText: string): ApiError {
  let detail = bodyText;
  try {
    const parsed = JSON.parse(bodyText) as { detail?: string; message?: string };
    detail = parsed.detail || parsed.message || bodyText;
  } catch {
    // plain text
  }

  const lower = detail.toLowerCase();
  if (lower.includes("groq_api_key") || lower.includes("missing_llm_api_key") || lower.includes("api key")) {
    return {
      status,
      code: "MISSING_LLM_API_KEY",
      message: "Backend LLM API key is missing or invalid. Set GROQ_API_KEY in the server environment.",
      detail,
    };
  }
  if (status >= 400 && status < 500) {
    return {
      status,
      code: "VALIDATION_ERROR",
      message: detail || "The request could not be validated by the backend.",
      detail,
    };
  }
  return {
    status,
    code: "SERVER_ERROR",
    message: detail || "Backend server encountered an internal error.",
    detail,
  };
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<Response> {
  const { timeoutMs = 20000, ...rest } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...rest,
      signal: controller.signal,
    });
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === "AbortError";
    const apiErr: ApiError = {
      status: 0,
      code: "NETWORK_ERROR",
      message: isAbort
        ? "Request timed out while waiting for the backend server."
        : "Unable to reach the backend server. Check that FastAPI is running on " + API_BASE_URL,
      detail: err instanceof Error ? err.message : String(err),
    };
    throw apiErr;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function checkBackendHealth(): Promise<{ online: boolean; data: HealthResponse }> {
  if (ENV_FORCE_MOCKS) {
    return { online: false, data: { status: "demo" } };
  }
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/api/health`, {
      method: "GET",
      timeoutMs: 3500,
    });
    if (!res.ok) {
      return { online: false, data: { status: "unreachable" } };
    }
    const json = (await res.json()) as HealthResponse;
    return { online: json.status === "ok", data: json };
  } catch {
    return { online: false, data: { status: "unreachable" } };
  }
}

export async function fetchGallery(
  defectClass: GalleryFilterClass,
  useDemoMode: boolean
): Promise<GalleryResponse> {
  if (useDemoMode) {
    return getMockGallery(defectClass);
  }
  const url = `${API_BASE_URL}/api/gallery?defect_class=${encodeURIComponent(defectClass)}`;
  const res = await fetchWithTimeout(url, { method: "GET", timeoutMs: 10000 });
  if (!res.ok) {
    throw normalizeHttpError(res.status, await res.text());
  }
  return (await res.json()) as GalleryResponse;
}

export async function runInspectionRequest(params: {
  file?: File | null;
  galleryFilename?: string | null;
  galleryUrl?: string | null;
  confThreshold: number;
  oodThreshold: number;
  useDemoMode: boolean;
}): Promise<InspectionResponse> {
  if (params.useDemoMode) {
    await new Promise((r) => setTimeout(r, 650));
    const filename = params.file?.name || params.galleryFilename || "rolled-in_scale_198.jpg";
    const imageUrl = params.file
      ? await fileToDataUrl(params.file)
      : params.galleryUrl || undefined;
    return getMockInspection({
      filename,
      imageUrl,
      confThreshold: params.confThreshold,
      oodThreshold: params.oodThreshold,
    });
  }

  const form = new FormData();
  if (params.file) {
    form.append("file", params.file);
  } else if (params.galleryFilename) {
    form.append("gallery_filename", params.galleryFilename);
  }
  form.append("conf_threshold", String(params.confThreshold));
  form.append("ood_threshold", String(params.oodThreshold));

  const res = await fetchWithTimeout(`${API_BASE_URL}/api/inspect`, {
    method: "POST",
    body: form,
    timeoutMs: 90000,
  });
  if (!res.ok) {
    throw normalizeHttpError(res.status, await res.text());
  }
  return (await res.json()) as InspectionResponse;
}

export async function confirmFeedbackRequest(
  payload: ConfirmFeedbackPayload,
  useDemoMode: boolean
): Promise<ConfirmFeedbackResponse> {
  if (useDemoMode) {
    await new Promise((r) => setTimeout(r, 300));
    return getMockConfirmFeedback();
  }
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/feedback/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    timeoutMs: 15000,
  });
  if (!res.ok) {
    throw normalizeHttpError(res.status, await res.text());
  }
  return (await res.json()) as ConfirmFeedbackResponse;
}

export async function correctFeedbackRequest(
  payload: CorrectFeedbackPayload,
  useDemoMode: boolean
): Promise<CorrectFeedbackResponse> {
  if (useDemoMode) {
    await new Promise((r) => setTimeout(r, 500));
    return getMockCorrectFeedback();
  }
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/feedback/correct`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    timeoutMs: 30000,
  });
  if (!res.ok) {
    throw normalizeHttpError(res.status, await res.text());
  }
  return (await res.json()) as CorrectFeedbackResponse;
}

export async function askAssistantRequest(
  payload: AssistantAskPayload,
  useDemoMode: boolean
): Promise<AssistantAskResponse> {
  if (useDemoMode) {
    await new Promise((r) => setTimeout(r, 450));
    return getMockAssistantAnswer({
      query: payload.query,
      defectClass: payload.fingerprint?.class || null,
    });
  }
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/assistant/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: payload.query,
      fingerprint: payload.fingerprint,
      diagnosis: payload.diagnosis,
      history: payload.history ?? [],
      k: payload.k ?? 4,
    }),
    timeoutMs: 30000,
  });
  if (!res.ok) {
    throw normalizeHttpError(res.status, await res.text());
  }
  return (await res.json()) as AssistantAskResponse;
}
