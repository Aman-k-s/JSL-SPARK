"""
Module: src/api.py
Description: FastAPI REST backend wrapping the Roll Scope surface defect inspection,
             characterization, anomaly detection, metallurgical RAG diagnosis,
             operational decision, telemetry correlation, feedback, and Q&A modules.
"""

import base64
import mimetypes
import os
import re
import sys
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
import cv2

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.detect import detect
from src.characterize import characterize, detect_pattern
from src.anomaly import get_anomaly_detector
from src.diagnose import diagnose
from src.decide import decide
from src.process_correlate import correlate_process_parameters
from src.feedback import record_confirmation, record_correction
from src.rag_assistant import answer_question

VAL_DIR = PROJECT_ROOT / "data" / "NEU-DET-final" / "images" / "val"
UPLOAD_SCRATCH_DIR = PROJECT_ROOT / "scratch" / "api_uploads"
ORDERED_CLASSES = [
    "inclusion",
    "patches",
    "pitted_surface",
    "rolled-in_scale",
    "scratches",
    "crazing",
]
ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png"}
MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB

app = FastAPI(
    title="Roll Scope Backend API",
    description="REST API for steel surface defect detection, characterization, and metallurgical RAG.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if VAL_DIR.exists():
    app.mount(
        "/api/gallery/images",
        StaticFiles(directory=str(VAL_DIR)),
        name="gallery-images",
    )


class ConfirmFeedbackRequest(BaseModel):
    fingerprint: Dict[str, Any]
    diagnosis: Dict[str, Any]


class CorrectFeedbackRequest(BaseModel):
    defect_class: str
    corrected_origin: str = Field(..., min_length=5)
    fingerprint: Dict[str, Any]
    original_diagnosis: Dict[str, Any]


class AssistantAskRequest(BaseModel):
    query: str = Field(..., min_length=1)
    fingerprint: Optional[Dict[str, Any]] = None
    diagnosis: Optional[Dict[str, Any]] = None
    history: Optional[List[Dict[str, str]]] = None
    k: int = Field(default=4, ge=1, le=10)


def _infer_class_from_filename(filename: str) -> str:
    lower = filename.lower()
    for cls in ORDERED_CLASSES:
        if lower.startswith(f"{cls}_"):
            return cls
    return "unknown"


def _sanitize_payload(obj: Any) -> Any:
    """Recursively normalize legacy domain phrasing for academic laboratory display."""
    if isinstance(obj, str):
        text = re.sub(r"\bHot-Rolled\b", "Rolled", obj, flags=re.IGNORECASE)
        text = re.sub(r"\bhot rolled\b", "rolled", text, flags=re.IGNORECASE)
        text = re.sub(r"\bJSL\b", "Roll Scope", text, flags=re.IGNORECASE)
        text = re.sub(r"\bStrip Mill\b", "Rolling Line", text, flags=re.IGNORECASE)
        text = re.sub(r"\bplant\b", "facility", text, flags=re.IGNORECASE)
        text = re.sub(r"\bGrad-CAM\b", "Saliency", text, flags=re.IGNORECASE)
        return text
    if isinstance(obj, list):
        return [_sanitize_payload(item) for item in obj]
    if isinstance(obj, dict):
        return {k: _sanitize_payload(v) for k, v in obj.items()}
    return obj


@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    """Check backend service availability."""
    return {"status": "ok"}


@app.get("/api/gallery")
def get_gallery(
    request: Request,
    defect_class: str = Query(default="all"),
) -> Dict[str, Any]:
    """List validation specimens ordered by class (crazing last)."""
    if not VAL_DIR.exists():
        return {"total": 0, "items": []}

    normalized = defect_class.strip().lower()
    if normalized != "all" and normalized not in ORDERED_CLASSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid defect_class '{defect_class}'. Must be 'all' or one of {ORDERED_CLASSES}.",
        )

    base_url = str(request.base_url).rstrip("/")
    target_classes = ORDERED_CLASSES if normalized == "all" else [normalized]

    items: List[Dict[str, str]] = []
    for cls in target_classes:
        for file_path in sorted(VAL_DIR.glob(f"{cls}_*.jpg")):
            items.append(
                {
                    "filename": file_path.name,
                    "defect_class": cls,
                    "url": f"{base_url}/api/gallery/images/{file_path.name}",
                }
            )

    return {"total": len(items), "items": items}


@app.post("/api/inspect")
async def inspect_specimen(
    request: Request,
    file: Optional[UploadFile] = File(default=None),
    gallery_filename: Optional[str] = Form(default=None),
    conf_threshold: float = Form(default=0.25),
    ood_threshold: float = Form(default=0.65),
) -> Dict[str, Any]:
    """Run full detection, characterization, OOD anomaly, diagnosis, decision, and correlation pipeline."""
    if not (0.05 <= conf_threshold <= 0.99):
        raise HTTPException(status_code=400, detail="conf_threshold must be between 0.05 and 0.99.")
    if not (0.05 <= ood_threshold <= 0.99):
        raise HTTPException(status_code=400, detail="ood_threshold must be between 0.05 and 0.99.")

    if file is None and not gallery_filename:
        raise HTTPException(
            status_code=400,
            detail="Either an image file upload or gallery_filename must be provided.",
        )

    temp_file_path: Optional[Path] = None
    try:
        if file is not None:
            orig_name = Path(file.filename or "specimen.jpg").name
            ext = Path(orig_name).suffix.lower()
            if ext not in ALLOWED_IMAGE_EXTS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Unsupported file format '{ext}'. Allowed formats: JPG, JPEG, PNG.",
                )

            raw_bytes = await file.read()
            if len(raw_bytes) == 0:
                raise HTTPException(status_code=400, detail="Uploaded file is empty.")
            if len(raw_bytes) > MAX_UPLOAD_BYTES:
                raise HTTPException(
                    status_code=400,
                    detail="Uploaded file exceeds 15 MB limit.",
                )

            os.makedirs(UPLOAD_SCRATCH_DIR, exist_ok=True)
            temp_file_path = UPLOAD_SCRATCH_DIR / f"{uuid.uuid4().hex}_{orig_name}"
            with open(temp_file_path, "wb") as f:
                f.write(raw_bytes)

            target_path = temp_file_path
            display_filename = orig_name
            mime_type = mimetypes.guess_type(orig_name)[0] or "image/jpeg"
            b64_data = base64.b64encode(raw_bytes).decode("ascii")
            image_url = f"data:{mime_type};base64,{b64_data}"
        else:
            safe_name = Path(gallery_filename or "").name
            target_path = VAL_DIR / safe_name
            if not safe_name or not target_path.exists():
                raise HTTPException(
                    status_code=404,
                    detail=f"Gallery specimen '{gallery_filename}' was not found.",
                )
            display_filename = safe_name
            base_url = str(request.base_url).rstrip("/")
            image_url = f"{base_url}/api/gallery/images/{safe_name}"

        img_bgr = cv2.imread(str(target_path))
        if img_bgr is None:
            raise HTTPException(
                status_code=400,
                detail=f"Failed to decode image '{display_filename}'. Ensure it is a valid JPG or PNG.",
            )
        h, w = img_bgr.shape[:2]

        raw_detections = detect(str(target_path), conf_threshold=conf_threshold)
        pattern = detect_pattern(raw_detections)
        max_conf = max([d["confidence"] for d in raw_detections], default=0.0)

        anomaly_detector = get_anomaly_detector()
        anomaly = anomaly_detector.evaluate(
            str(target_path),
            yolo_confidence=max_conf,
            threshold=ood_threshold,
        )

        instances: List[Dict[str, Any]] = []
        for det in raw_detections:
            fp = characterize(det, (h, w))
            fp["pattern"] = pattern
            diag = diagnose(fp, k=3)
            dec = decide(fp, diag)
            proc = correlate_process_parameters(fp["class"])
            instances.append(
                {
                    "fingerprint": fp,
                    "diagnosis": _sanitize_payload(diag),
                    "decision": _sanitize_payload(dec),
                    "process": _sanitize_payload(proc),
                }
            )

        return {
            "specimen": {
                "filename": display_filename,
                "width": int(w),
                "height": int(h),
                "image_url": image_url,
            },
            "detections": raw_detections,
            "pattern": pattern,
            "anomaly": anomaly,
            "instances": instances,
        }
    finally:
        if temp_file_path is not None and temp_file_path.exists():
            try:
                temp_file_path.unlink()
            except OSError:
                pass


@app.post("/api/feedback/confirm")
def confirm_feedback(payload: ConfirmFeedbackRequest) -> Dict[str, Any]:
    """Record operator confirmation of the automated diagnosis."""
    return record_confirmation(payload.fingerprint, payload.diagnosis)


@app.post("/api/feedback/correct")
def correct_feedback(payload: CorrectFeedbackRequest) -> Dict[str, Any]:
    """Record domain correction and trigger ChromaDB index rebuild."""
    norm_cls = payload.defect_class.strip().lower()
    if norm_cls not in ORDERED_CLASSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid defect_class '{payload.defect_class}'. Must be one of {ORDERED_CLASSES}.",
        )
    if len(payload.corrected_origin.strip()) < 10:
        raise HTTPException(
            status_code=400,
            detail="Corrective metallurgical explanation must be at least 10 characters.",
        )

    return record_correction(
        defect_class=norm_cls,
        corrected_origin=payload.corrected_origin,
        fingerprint=payload.fingerprint,
        original_diagnosis=payload.original_diagnosis,
    )


@app.post("/api/assistant/ask")
def assistant_ask(payload: AssistantAskRequest) -> Dict[str, Any]:
    """Answer technical metallurgical questions grounded in the curated KB."""
    query = payload.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query text cannot be empty.")

    return _sanitize_payload(
        answer_question(
            user_query=query,
            current_fingerprint=payload.fingerprint,
            current_diagnosis=payload.diagnosis,
            k=payload.k,
            conversation_history=payload.history,
        )
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("src.api:app", host="0.0.0.0", port=8000, reload=False)
