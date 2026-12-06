"""
Module: src/rag_assistant.py
Description: Interactive Metallurgical RAG (Retrieval-Augmented Generation) Q&A Assistant.
             Enables users/metallurgists to query the steel defect knowledge base conversationally
             (ChatGPT/Gemini-style structured reasoning, multi-turn history, and active specimen context).
Inputs: user_query (str), optional current_fingerprint (dict), optional current_diagnosis (dict),
        optional conversation_history (list), optional k (int)
Outputs: dict with {"answer": str, "cited_passages": list, "query": str}
# OWNER: Domain Systems Engineering
"""

import os
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from dotenv import load_dotenv

# Ensure UTF-8 console output on Windows
if sys.platform.startswith("win"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

ENV_PATH = PROJECT_ROOT / ".env"
load_dotenv(ENV_PATH, override=True)

from src.kb.retrieve import retrieve


def _get_groq_api_key() -> Optional[str]:
    """Retrieve Groq API key from .env (hot-reloaded), environment variable, or Streamlit secrets."""
    if ENV_PATH.exists():
        load_dotenv(ENV_PATH, override=True)
    key = os.environ.get("GROQ_API_KEY")
    if not key:
        try:
            import streamlit as st
            if hasattr(st, "secrets") and "GROQ_API_KEY" in st.secrets:
                key = st.secrets["GROQ_API_KEY"]
        except Exception:
            pass
    return key


def _call_groq_chat(
    system_prompt: str,
    user_prompt: str,
    conversation_history: Optional[List[Dict[str, str]]] = None,
) -> Tuple[Optional[str], Optional[str]]:
    """Call Groq API with multi-turn history and return (answer, error_reason)."""
    api_key = _get_groq_api_key()
    if not api_key:
        return None, "missing_key"

    messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
    if conversation_history:
        for msg in conversation_history[-8:]:
            role = msg.get("role")
            content = (msg.get("content") or "").strip()
            if role in ("user", "assistant") and content:
                messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": user_prompt})

    try:
        from groq import Groq
        client = Groq(api_key=api_key)

        models_to_try = [
            "llama-3.3-70b-versatile",
            "llama-3.1-8b-instant",
            "qwen/qwen3-32b",
            "openai/gpt-oss-120b",
        ]
        last_err = None
        for model in models_to_try:
            try:
                response = client.chat.completions.create(
                    model=model,
                    messages=messages,
                    temperature=0.35,
                    max_tokens=1400,
                )
                if response and response.choices and len(response.choices) > 0:
                    return response.choices[0].message.content, None
            except Exception as e:
                err_str = str(e).lower()
                last_err = str(e)
                if "expired_api_key" in err_str or "invalid_api_key" in err_str or "401" in err_str:
                    return None, "invalid_or_expired_key"
                continue
        return None, last_err or "model_unavailable"
    except Exception as e:
        print(f"Groq API error in RAG assistant: {e}")
        return None, str(e)


_CONCEPT_EXPLANATIONS: List[Tuple[str, str, str]] = [
    (
        "hydraulic descaling",
        "Insufficient Hydraulic Descaling",
        "Before the hot steel slab enters the rolling stand, high-pressure water jets (typically **>= 180 bar**) "
        "blast the surface to fracture and wash away brittle iron oxide scale formed in the reheat furnace. "
        "When **hydraulic descaling is insufficient** (due to dropped header pressure, clogged nozzles, or excessive transit delay), "
        "patches of hard oxide remain attached to the steel. As the strip passes through the work rolls under high compressive force, "
        "that unremoved scale is **crushed and embedded flush into the soft steel matrix**, producing **rolled-in scale**.",
    ),
    (
        "hot shortness",
        "Hot Shortness (Liquid Copper Embrittlement)",
        "Residual copper (Cu) does not oxidize as easily as iron during reheating. As iron turns into surface scale, "
        "copper concentrates right beneath the oxide layer. Above ~1085°C, copper-rich phases melt and infiltrate austenite grain boundaries, "
        "causing localized surface tearing and fine branching micro-cracks (**crazing**) during deformation.",
    ),
    (
        "side guide",
        "Side Guide Mechanical Drag",
        "Side guides center the moving strip before it enters the roll bite. If a guide liner is worn, rough, misaligned, "
        "or traps hard oxide debris, sliding contact under lateral force gouges continuous linear **scratches** near the strip edges.",
    ),
    (
        "roll wear",
        "Work Roll Surface Degradation & Thermal Fatigue",
        "Repeated thermal cycling and rolling tonnage degrade work-roll barrels through fire-cracking or localized spalling/peeling. "
        "Because the strip undergoes plastic deformation against the roll, damaged roll regions imprint repetitive **patches**, "
        "**crazing**, or **pitted** patterns at intervals matching the roll circumference.",
    ),
    (
        "non-metallic inclusion",
        "Non-Metallic Inclusion Elongation",
        "Non-metallic inclusions (such as alumina $Al_2O_3$ clusters or entrapped mold slag) originate during steelmaking and continuous casting. "
        "Because these brittle oxides do not deform plastically like the surrounding steel matrix, rolling stretches them into dark directional stringers.",
    ),
]


def _build_structured_fallback_answer(
    user_query: str,
    retrieved: List[Dict[str, Any]],
    current_fingerprint: Optional[Dict[str, Any]],
    current_diagnosis: Optional[Dict[str, Any]],
    llm_error: Optional[str] = None,
) -> str:
    """Synthesize a ChatGPT-style structured Markdown response across retrieved passages and active specimen results."""
    top = retrieved[0]
    raw_cls = str(
        current_fingerprint.get("class")
        if current_fingerprint
        else top.get("defect_class") or "surface defect"
    )
    cls_label = raw_cls.replace("_", " ").replace("-", " ").title()
    all_source_ids = sorted(
        {sid for p in retrieved for sid in p.get("source_ids", []) if sid}
    )

    sections: List[str] = []
    lower_q = user_query.lower()

    # Check if user asked to explain a specific quoted phrase or metallurgical concept
    quoted = re.findall(r'["\']([^"\']+)["\']', user_query)
    matched_concept = None
    search_blob = (lower_q + " " + " ".join(quoted).lower()).strip()
    for kw, title, explanation in _CONCEPT_EXPLANATIONS:
        if kw in search_blob or any(tok in kw for tok in search_blob.split() if len(tok) > 5 and tok in kw):
            if kw in search_blob:
                matched_concept = (title, explanation)
                break

    if matched_concept:
        title, explanation = matched_concept
        sections.append(
            f"### Explanation: {title}\n\n"
            f"{explanation}\n\n"
            f"**In the context of your retrieved passage ([{top['id']}]):** {top['text']}"
        )
    elif current_fingerprint:
        raw_c = current_fingerprint.get("confidence", 0.0)
        cal_c = current_fingerprint.get("calibrated_confidence", raw_c)
        morph = current_fingerprint.get("morphology", "compact")
        ar = current_fingerprint.get("aspect_ratio", 1.0)
        loc = current_fingerprint.get("location", "center")
        area = current_fingerprint.get("affected_area_pct", 0.0)
        pat = current_fingerprint.get("pattern", "isolated")
        sev = current_fingerprint.get("severity", "Medium")
        sev_score = current_fingerprint.get("severity_score", 0.0)

        sections.append(
            f"Here is a structured explanation of the active **{cls_label}** defect detected on your specimen, "
            f"grounded in curated metallurgical literature (**[{top['id']}]**"
            + (f", sources `{', '.join(all_source_ids)}`" if all_source_ids else "")
            + ")."
        )

        sections.append(
            "### 1. Active Specimen Inspection Summary\n\n"
            "| Metric | Observed Value | Engineering Interpretation |\n"
            "|---|---|---|\n"
            f"| **Defect Class** | `{cls_label}` | Visual signature aligns with `{cls_label.lower()}` morphology |\n"
            f"| **Confidence (Raw / Calibrated)** | `{raw_c:.2f}` / `{cal_c:.2f}` | Temperature-scaled certainty (`T = 2.3972`) |\n"
            f"| **Morphology & Aspect Ratio** | `{morph}` (`{ar:.2f}`) | "
            + ("Directional elongation along rolling axis" if morph == "elongated" else "Localized compact footprint")
            + " |\n"
            f"| **Strip Position & Pattern** | `{loc}` / `{pat}` | "
            + ("Repeated occurrence points toward a cyclic or fixed line source" if pat == "repetitive" else "Isolated localized event")
            + " |\n"
            f"| **Affected Area & Severity** | `{area:.2f}%` (`{sev}`, score `{sev_score:.2f}`) | Determines conditioning vs. escalation priority |"
        )

        if current_diagnosis and (
            current_diagnosis.get("probable_origin_hypothesis")
            or current_diagnosis.get("probable_origin")
        ):
            hyp = current_diagnosis.get("probable_origin_hypothesis") or current_diagnosis.get("probable_origin")
            sections.append(
                f"### 2. Why This Likely Formed (Probable Origin)\n\n"
                f"{hyp}\n\n"
                "**Supporting Literature Evidence:**\n"
                + "\n".join(
                    f"- **[{p['id']}] ({', '.join(p.get('source_ids', [])) or 'KB'}):** {p['text']}"
                    for p in retrieved[:3]
                )
            )
    else:
        sections.append(
            f"### {cls_label} — Metallurgical Analysis\n\n"
            f"Based on curated metallurgical literature (**[{top['id']}]**"
            + (f", sources `{', '.join(all_source_ids)}`" if all_source_ids else "")
            + "), here is a structured breakdown answering your question:"
        )
        sections.append(
            "#### Probable Mechanisms & Literature Evidence\n"
            + "\n".join(
                f"- **[{p['id']}] ({', '.join(p.get('source_ids', [])) or 'KB'}):** {p['text']}"
                for p in retrieved[:3]
            )
        )

    actions = []
    if current_diagnosis and current_diagnosis.get("recommended_investigation"):
        actions.append(f"1. **Primary Specimen Check:** {current_diagnosis['recommended_investigation']}")
    seen_use = set()
    for p in retrieved:
        du = (p.get("diagnostic_use") or "").strip()
        if du and du not in seen_use and "do not assert root cause" not in du.lower():
            seen_use.add(du)
            actions.append(f"{len(actions) + 1}. **[{p['id']}] Guidance:** {du}")
    if len(actions) == 0:
        actions.append(
            "1. **Physical Verification:** Cross-check thermal, descaling, and mechanical contact logs for the corresponding coil batch and confirm via optical metallography or SEM/EDS."
        )
    sections.append("### Recommended Investigation Steps\n" + "\n".join(actions))

    if llm_error in ("invalid_or_expired_key", "missing_key"):
        sections.append(
            "*Note: Live LLM conversational synthesis is currently offline because the `GROQ_API_KEY` in `.env` is "
            + ("missing" if llm_error == "missing_key" else "expired or invalid")
            + ". Update `.env` with an active Groq API key for full dynamic multi-turn LLM responses.*"
        )

    return "\n\n".join(sections)


OUT_OF_DOMAIN_MESSAGE = (
    "I am designed for **Roll Scope**, and this topic is out of domain.\n\n"
    "I can help with steel surface defects (`inclusion`, `patches`, `pitted_surface`, "
    "`rolled-in_scale`, `scratches`, `crazing`), metallurgical mechanisms, rolling and lab "
    "process parameters, materials science concepts, or your active specimen results."
)

_GREETING_MESSAGE = (
    "Hello! I am the **Roll Scope** metallurgical RAG assistant.\n\n"
    "Ask me about:\n"
    "- **Steel surface defect mechanisms** (`inclusion`, `patches`, `pitted_surface`, `rolled-in_scale`, `scratches`, `crazing`)\n"
    "- **Active specimen inspection results**, morphological metrics, and probable origin hypotheses\n"
    "- **Metallurgy & materials science** (phase diagrams, ferrite/pearlite/austenite transformations, descaling, SEM/EDS, lab parameters)"
)

_GREETING_OR_META_RE = re.compile(
    r"^(?:hi|hello|hey|good morning|good afternoon|good evening|help|who are you|what are you|"
    r"what can you do|what do you do|introduce yourself)[?!.\s]*$",
    re.I,
)

_DOMAIN_KEYWORDS_RE = re.compile(
    r"\b(?:roll\s*scope|rollscope|steel|stainless|iron|metal|metallic|metallurg\w*|materials?\s+science|"
    r"alloy\w*|carbon|ferrite|austenite|pearlite|cementite|martensite|bainite|phase\s+diagram|fe-?c|fe3c|"
    r"defect\w*|inclusion\w*|patch(?:es)?|pitted|pitting|pit|rolled-?in|scale|descal\w*|scratch(?:es|ing)?|"
    r"crazing|spall\w*|peeling|scab|stringer\w*|oxide\w*|sliver\w*|crack\w*|corrosion|fatigue|hot\s+shortness|"
    r"copper|alumina|silica|slag|tramp|reheat\w*|furnace|slab|coil|strip|coupon|rolling|roll\s+wear|work\s+roll|"
    r"side\s+guide|finishing|roughing|microstructur\w*|micrograph\w*|metallograph\w*|sem|eds|optical|grain\w*|"
    r"anneal\w*|quench\w*|temper\w*|heat\s+treat\w*|morpholog\w*|aspect\s+ratio|severity|confidence|calibrat\w*|"
    r"anomal\w*|ood|yolo\w*|fingerprint\w*|hypothesis|disposition|telemetry|header\s+pressure|bar|tonnage)\b",
    re.I,
)

_SPECIMEN_OR_FOLLOWUP_RE = re.compile(
    r"(?:\b(?:this specimen|active specimen|current specimen|this defect|active defect|current defect|"
    r"this result|these results|this image|detected|that line|this line)\b|"
    r"^(?:why|how so|tell me more|elaborate|explain more|go on|what else)[?!.\s]*$)",
    re.I,
)


def _is_greeting_or_meta(user_query: str) -> bool:
    """Return True if the query is a simple greeting or capability question."""
    return bool(_GREETING_OR_META_RE.match(user_query.strip()))


def _is_out_of_domain(
    user_query: str,
    raw_retrieved: List[Dict[str, Any]],
    current_fingerprint: Optional[Dict[str, Any]],
    conversation_history: Optional[List[Dict[str, str]]],
) -> bool:
    """Determine whether a query falls outside Roll Scope's metallurgical and inspection domain."""
    q = user_query.strip()
    if not q:
        return True
    if _is_greeting_or_meta(q):
        return False
    if _DOMAIN_KEYWORDS_RE.search(q):
        return False

    # Check quoted fragments against prior assistant responses for multi-turn follow-ups
    if conversation_history:
        quoted = [m.strip().lower() for m in re.findall(r'["\']([^"\']+)["\']', q) if len(m.strip()) >= 4]
        if quoted:
            prev_assistant = " ".join(
                (m.get("content") or "").lower()
                for m in conversation_history
                if m.get("role") == "assistant"
            )
            if any(frag in prev_assistant for frag in quoted):
                return False

    # Allow genuine follow-up questions tied to an active specimen or ongoing metallurgical thread
    if (current_fingerprint or conversation_history) and _SPECIMEN_OR_FOLLOWUP_RE.search(q):
        return False

    max_score = max((float(p.get("score", 0.0)) for p in raw_retrieved), default=0.0)
    return max_score < 0.16


def answer_question(
    user_query: str,
    current_fingerprint: Optional[Dict[str, Any]] = None,
    current_diagnosis: Optional[Dict[str, Any]] = None,
    k: int = 4,
    conversation_history: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, Any]:
    """
    Answer a metallurgical question conversationally using vector retrieval from the KB.
    """
    if _is_greeting_or_meta(user_query):
        return {
            "answer": _GREETING_MESSAGE,
            "cited_passages": [],
            "query": user_query,
        }

    raw_retrieved = retrieve(user_query, k=k)
    if _is_out_of_domain(user_query, raw_retrieved, current_fingerprint, conversation_history):
        return {
            "answer": OUT_OF_DOMAIN_MESSAGE,
            "cited_passages": [],
            "query": user_query,
        }

    retrieved = raw_retrieved
    if current_fingerprint and any(
        w in user_query.lower()
        for w in ["this", "current", "here", "detected", "defect", "specimen", "image", "active", "explain", "result"]
    ):
        search_query = (
            f"{user_query} (Context: defect class '{current_fingerprint.get('class')}', "
            f"morphology '{current_fingerprint.get('morphology')}', "
            f"location '{current_fingerprint.get('location')}', "
            f"severity '{current_fingerprint.get('severity')}')"
        )
        retrieved = retrieve(search_query, k=k)

    context_blocks = []
    for p in retrieved:
        context_blocks.append(
            f"[{p['id']}] (Defect Class: {p['defect_class']} | Similarity: {p['score']:.3f})\n"
            f"Evidence Level: {p.get('evidence_level', 'supported_inference')} | Source IDs: {p.get('source_ids', [])}\n"
            f"Technical References: {p.get('source', '')}\n"
            f"Mechanism Content: {p['text']}\n"
            f"Diagnostic Guidance: {p.get('diagnostic_use', '')}"
        )
    context_str = "\n\n".join(context_blocks) if context_blocks else "No specific KB passage matched; answer directly using general materials science and metallurgy knowledge."

    inspection_ctx = ""
    if current_fingerprint:
        inspection_ctx = (
            f"\nACTIVE SPECIMEN INSPECTION RESULTS:\n"
            f"- Defect Class: {current_fingerprint.get('class')}\n"
            f"- Raw / Calibrated Confidence: {current_fingerprint.get('confidence')} / {current_fingerprint.get('calibrated_confidence')}\n"
            f"- Morphology: {current_fingerprint.get('morphology')} (aspect ratio: {current_fingerprint.get('aspect_ratio')})\n"
            f"- Strip Position: {current_fingerprint.get('location')}\n"
            f"- Affected Area: {current_fingerprint.get('affected_area_pct')}%\n"
            f"- Distribution Pattern: {current_fingerprint.get('pattern')}\n"
            f"- Severity Level: {current_fingerprint.get('severity')} (score: {current_fingerprint.get('severity_score')})\n"
        )
        if current_diagnosis:
            inspection_ctx += (
                f"- Active Hypothesis: {current_diagnosis.get('probable_origin_hypothesis') or current_diagnosis.get('probable_origin')}\n"
                f"- Active Investigation Action: {current_diagnosis.get('recommended_investigation')}\n"
                f"- Primary Cited Passage: [{current_diagnosis.get('cited_passage_id')}] Sources: {current_diagnosis.get('source_ids')}\n"
            )

    system_prompt = (
        "You are an expert metallurgy and materials science assistant built specifically for Roll Scope.\n"
        "Your scope covers steel and alloy surface defects, rolling/descaling/casting/heat-treatment mechanisms, "
        "metallography and materials characterization, laboratory coupon parameters, active specimen inspection results, "
        "and questions about Roll Scope.\n\n"
        "DOMAIN BOUNDARY RULE:\n"
        "- If the user asks about anything off-topic or outside Roll Scope's metallurgy, materials science, and surface-inspection domain "
        "(such as sports, cooking recipes, entertainment, politics, general trivia, or unrelated programming/lifestyle topics) "
        "and it is NOT a follow-up referencing an active specimen or an earlier metallurgical turn, reply clearly with:\n"
        "  \"I am designed for Roll Scope, and this topic is out of domain. Please ask about steel surface defects, "
        "metallurgical mechanisms, materials science concepts, lab testing, or your active specimen results.\"\n\n"
        "STYLE GUIDELINES (for in-domain questions):\n"
        "- Answer directly, naturally, and conversationally like ChatGPT or Gemini without artificial refusals or disclaimers.\n"
        "- Open with a clear direct takeaway answering exactly what the user asked (including quoted lines or follow-ups).\n"
        "- When explaining an active specimen's results, cover what was detected, what the metrics mean in practice, "
        "why the defect likely formed, and practical laboratory checks.\n"
        "- Use clean Markdown (headings, bullet lists, bold terms, and compact tables when helpful).\n"
        "- Reference relevant passage IDs (e.g. [RIS-01], [SCR-02]) inline whenever a retrieved passage applies."
    )

    user_prompt = (
        f"USER QUESTION:\n{user_query}\n"
        f"{inspection_ctx}\n"
        f"RETRIEVED CONTEXT PASSAGES:\n{context_str}\n\n"
        "Provide a clear, natural, well-structured Markdown answer:"
    )

    raw_answer, llm_err = _call_groq_chat(system_prompt, user_prompt, conversation_history)

    if not raw_answer:
        if retrieved:
            raw_answer = _build_structured_fallback_answer(
                user_query, retrieved, current_fingerprint, current_diagnosis, llm_error=llm_err
            )
        else:
            raw_answer = "Could not reach the LLM service to generate an answer. Please check your GROQ_API_KEY in .env."

    cited_passages = [] if "out of domain" in raw_answer.lower() else retrieved

    return {
        "answer": raw_answer,
        "cited_passages": cited_passages,
        "query": user_query,
    }
