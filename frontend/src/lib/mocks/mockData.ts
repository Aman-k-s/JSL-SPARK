import type {
  AssistantAskResponse,
  ConfirmFeedbackResponse,
  CorrectFeedbackResponse,
  DefectClass,
  GalleryFilterClass,
  GalleryItem,
  GalleryResponse,
  InspectionResponse,
  RetrievedPassage,
} from "@/types/inspection";
import { DEFECT_COLOR_MAP, ORDERED_DEFECT_CLASSES } from "@/lib/utils";

function makeSteelTextureDataUrl(defectClass: DefectClass, label: string): string {
  const color = DEFECT_COLOR_MAP[defectClass]?.hex ?? "#1F686B";
  let defectShapes = "";

  switch (defectClass) {
    case "inclusion":
      defectShapes = `
        <rect x="48" y="42" width="12" height="72" rx="3" fill="#17191C" stroke="${color}" stroke-width="1" opacity="0.88"/>
        <rect x="132" y="96" width="8" height="44" rx="2" fill="#111316" opacity="0.8"/>
      `;
      break;
    case "patches":
      defectShapes = `
        <path d="M40 50 Q78 34 102 68 Q94 114 48 106 Q26 84 40 50 Z" fill="#1B1F24" opacity="0.86"/>
        <path d="M120 112 Q160 100 172 138 Q154 166 118 154 Z" fill="#181C21" opacity="0.78"/>
      `;
      break;
    case "pitted_surface":
      defectShapes = `
        <circle cx="58" cy="64" r="7" fill="#0D0F12" opacity="0.9"/>
        <circle cx="76" cy="72" r="5" fill="#0D0F12" opacity="0.85"/>
        <circle cx="66" cy="90" r="6" fill="#0D0F12" opacity="0.85"/>
        <circle cx="136" cy="118" r="8" fill="#0D0F12" opacity="0.88"/>
        <circle cx="152" cy="134" r="5" fill="#0D0F12" opacity="0.8"/>
      `;
      break;
    case "rolled-in_scale":
      defectShapes = `
        <polygon points="44,58 94,48 112,76 76,92 38,80" fill="#16191D" opacity="0.9"/>
        <polygon points="116,118 158,112 164,142 128,150" fill="#16191D" opacity="0.84"/>
      `;
      break;
    case "scratches":
      defectShapes = `
        <line x1="26" y1="30" x2="174" y2="162" stroke="#101216" stroke-width="4" stroke-linecap="round"/>
        <line x1="34" y1="24" x2="180" y2="152" stroke="#D1D5DB" stroke-width="1" opacity="0.4"/>
        <line x1="88" y1="28" x2="176" y2="108" stroke="#121418" stroke-width="2.5" stroke-linecap="round"/>
      `;
      break;
    case "crazing":
      defectShapes = `
        <path d="M35 45 L72 62 L58 104 L98 118 M72 62 L114 52 L138 88 L170 76 M58 104 L40 152 M114 52 L124 128 L164 148"
              stroke="#141619" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      `;
      break;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
    <defs>
      <linearGradient id="steelGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#6B7280"/>
        <stop offset="35%" stop-color="#8A939E"/>
        <stop offset="70%" stop-color="#5A626D"/>
        <stop offset="100%" stop-color="#767F8B"/>
      </linearGradient>
      <pattern id="grain" width="200" height="6" patternUnits="userSpaceOnUse">
        <line x1="0" y1="1" x2="200" y2="1" stroke="#FFFFFF" stroke-opacity="0.06" stroke-width="1"/>
        <line x1="0" y1="4" x2="200" y2="4" stroke="#000000" stroke-opacity="0.09" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="200" height="200" fill="url(#steelGrad)"/>
    <rect width="200" height="200" fill="url(#grain)"/>
    ${defectShapes}
    <rect x="6" y="176" width="188" height="18" rx="3" fill="#0B0E11" fill-opacity="0.72"/>
    <text x="12" y="189" font-family="monospace" font-size="10" fill="#E6EAEE">${label}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const DEMO_FILENAMES_BY_CLASS: Record<DefectClass, string[]> = {
  inclusion: ["inclusion_258.jpg", "inclusion_102.jpg", "inclusion_145.jpg"],
  patches: ["patches_200.jpg", "patches_140.jpg", "patches_149.jpg"],
  pitted_surface: ["pitted_surface_166.jpg", "pitted_surface_112.jpg", "pitted_surface_189.jpg"],
  "rolled-in_scale": ["rolled-in_scale_198.jpg", "rolled-in_scale_10.jpg", "rolled-in_scale_124.jpg"],
  scratches: ["scratches_141.jpg", "scratches_101.jpg", "scratches_178.jpg"],
  crazing: ["crazing_102.jpg", "crazing_114.jpg", "crazing_160.jpg"],
};

export const DEMO_GALLERY_ITEMS: GalleryItem[] = ORDERED_DEFECT_CLASSES.flatMap((cls) =>
  DEMO_FILENAMES_BY_CLASS[cls].map((filename) => ({
    filename,
    defect_class: cls,
    url: makeSteelTextureDataUrl(cls, filename),
  }))
);

export function getMockGallery(defectClass: GalleryFilterClass): GalleryResponse {
  const items =
    defectClass === "all"
      ? DEMO_GALLERY_ITEMS
      : DEMO_GALLERY_ITEMS.filter((item) => item.defect_class === defectClass);
  return {
    total: items.length,
    items,
  };
}

const MOCK_PASSAGES: Record<DefectClass, RetrievedPassage[]> = {
  inclusion: [
    {
      id: "INC-02",
      defect_class: "inclusion",
      text: "Elongated dark streaks aligned parallel to the rolling direction are consistent with non-metallic inclusions such as alumina clusters or entrapped mold slag elongated during thermomechanical reduction.",
      source: "S1: ASM Handbook Vol. 11; S4: Metallurgical Failure Analysis (2019)",
      source_ids: ["S1", "S4"],
      evidence_level: "supported_inference",
      relation_type: "morphology_mechanism",
      diagnostic_use: "Generate a probable-origin hypothesis and investigation action.",
      score: 0.842,
    },
    {
      id: "INC-05",
      defect_class: "inclusion",
      text: "Elevated total oxygen excursions or submerged entry nozzle clogging during continuous casting correlate with subsurface inclusion stringers exposed after finishing reduction.",
      source: "S4: Metallurgical Failure Analysis (2019); S8: Continuous Casting Quality (2021)",
      source_ids: ["S4", "S8"],
      evidence_level: "supported_inference",
      relation_type: "process_to_defect",
      diagnostic_use: "Review ladle deoxidation and tundish shroud integrity.",
      score: 0.781,
    },
  ],
  patches: [
    {
      id: "PAT-03",
      defect_class: "patches",
      text: "Irregular dark oxidized surface patches appearing periodically along strip length are consistent with work roll surface fatigue peeling or uneven thermal oxide breakdown.",
      source: "S2: Steel Surface Engineering (2018); S7: Roll Wear Mechanisms (2020)",
      source_ids: ["S2", "S7"],
      evidence_level: "supported_inference",
      relation_type: "pattern_mechanism",
      diagnostic_use: "Inspect roll barrel surface integrity and stand cooling headers.",
      score: 0.819,
    },
  ],
  pitted_surface: [
    {
      id: "PIT-01",
      defect_class: "pitted_surface",
      text: "Clustered shallow surface cavities are consistent with embedded oxide scale dislodged during pickling or severe localized work-roll spalling imprinted under compressive load.",
      source: "S3: Tribology in Metal Forming (2017); S5: Scale & Descaling (2020)",
      source_ids: ["S3", "S5"],
      evidence_level: "supported_inference",
      relation_type: "defect_mechanism",
      diagnostic_use: "Audit descaling spray uniformity and pickling bath inhibitor levels.",
      score: 0.856,
    },
  ],
  "rolled-in_scale": [
    {
      id: "RIS-01",
      defect_class: "rolled-in_scale",
      text: "Compact dark flakes pressed flush into the steel substrate are consistent with primary or secondary iron oxide scale not fully removed prior to finishing stand entry.",
      source: "S5: Scale & Descaling (2020); S9: Oxide Adhesion Kinetics (2022)",
      source_ids: ["S5", "S9"],
      evidence_level: "strong_literature_match",
      relation_type: "defect_mechanism",
      diagnostic_use: "Verify hydraulic descaling header pressure and furnace excess oxygen.",
      score: 0.874,
    },
  ],
  scratches: [
    {
      id: "SCR-02",
      defect_class: "scratches",
      text: "Elongated directional linear gouges are consistent with sustained sliding contact between the moving steel strip and stationary guides, aprons, or seized looper rollers.",
      source: "S6: Chang-sheng Li (2014); S10: Surface Tribology Study (2023)",
      source_ids: ["S6", "S10"],
      evidence_level: "supported_inference",
      relation_type: "morphology_mechanism",
      diagnostic_use: "Check side guide clearances and looper roll rotation freedom.",
      score: 0.864,
    },
  ],
  crazing: [
    {
      id: "CRZ-01",
      defect_class: "crazing",
      text: "Interconnected networks of fine shallow surface micro-cracks are consistent with thermal fatigue checking transferred from work rolls or grain-boundary liquid copper embrittlement.",
      source: "S1: ASM Handbook Vol. 11; S11: Residual Tramp Elements in Steel (2021)",
      source_ids: ["S1", "S11"],
      evidence_level: "strong_literature_match",
      relation_type: "defect_mechanism",
      diagnostic_use: "Review residual Cu/Sn chemistry and work-roll thermal crown records.",
      score: 0.831,
    },
  ],
};

function inferClassFromName(name: string): DefectClass {
  const lower = name.toLowerCase();
  for (const cls of ORDERED_DEFECT_CLASSES) {
    if (lower.includes(cls)) return cls;
  }
  return "rolled-in_scale";
}

export function getMockInspection(params: {
  filename: string;
  imageUrl?: string;
  confThreshold: number;
  oodThreshold: number;
}): InspectionResponse {
  const cls = inferClassFromName(params.filename);
  const imageUrl = params.imageUrl || makeSteelTextureDataUrl(cls, params.filename);

  const primaryConf = cls === "pitted_surface" ? 0.95 : cls === "patches" ? 0.94 : cls === "scratches" ? 0.92 : cls === "rolled-in_scale" ? 0.91 : cls === "inclusion" ? 0.90 : 0.78;
  const secondaryConf = Number(Math.max(0.32, primaryConf - 0.24).toFixed(2));

  const candidateDetections = [
    {
      class: cls,
      bbox:
        cls === "scratches"
          ? ([28, 32, 172, 158] as [number, number, number, number])
          : cls === "inclusion"
          ? ([42, 36, 70, 128] as [number, number, number, number])
          : ([34, 42, 118, 108] as [number, number, number, number]),
      confidence: primaryConf,
    },
    {
      class: cls,
      bbox: [116, 106, 174, 156] as [number, number, number, number],
      confidence: secondaryConf,
    },
  ].filter((d) => d.confidence >= params.confThreshold);

  const maxConf = candidateDetections.reduce((m, d) => Math.max(m, d.confidence), 0);
  const anomalyScore = cls === "crazing" ? 0.68 : 0.44;
  const isAnomaly = anomalyScore >= params.oodThreshold && maxConf < 0.4;
  const pattern =
    candidateDetections.length >= 2 ? "repetitive" : candidateDetections.length === 1 ? "isolated" : "none";

  const instances = candidateDetections.map((det) => {
    const w = Number((det.bbox[2] - det.bbox[0]).toFixed(2));
    const h = Number((det.bbox[3] - det.bbox[1]).toFixed(2));
    const minDim = Math.max(Math.min(w, h), 0.001);
    const maxDim = Math.max(w, h);
    const aspectRatio = Number((maxDim / minDim).toFixed(2));
    const morphology: "elongated" | "compact" = aspectRatio > 2.5 ? "elongated" : "compact";
    const cx = Number(((det.bbox[0] + det.bbox[2]) / 2).toFixed(2));
    const cy = Number(((det.bbox[1] + det.bbox[3]) / 2).toFixed(2));
    const normX = Number((cx / 200).toFixed(3));
    const normY = Number((cy / 200).toFixed(3));
    const location: "edge" | "center" =
      normX < 0.15 || normX > 0.85 || normY < 0.15 || normY > 0.85 ? "edge" : "center";
    const affectedArea = Number((((w * h) / (200 * 200)) * 100).toFixed(2));
    const calibrated = Number((1 / (1 + Math.exp(-Math.log(det.confidence / (1 - det.confidence)) / 2.3972))).toFixed(4));
    const sevScore = Number((0.45 * calibrated + 0.55 * Math.min(affectedArea / 15, 1)).toFixed(3));
    const severity = sevScore >= 0.6 || affectedArea >= 12 ? "High" : sevScore >= 0.35 || affectedArea >= 4 ? "Medium" : "Low";

    const passages = MOCK_PASSAGES[det.class];
    const topPassage = passages[0];

    const action =
      severity === "High" && (affectedArea >= 15 || (["crazing", "inclusion"].includes(det.class) && affectedArea >= 8))
        ? "Escalate"
        : (severity === "Medium" || severity === "High" || affectedArea >= 3) &&
          ["scratches", "patches", "rolled-in_scale", "inclusion"].includes(det.class)
        ? "Grind"
        : "Inspect";

    const ruleTriggered =
      action === "Escalate"
        ? "RULE_1_CRITICAL_INTERNAL_RISK"
        : action === "Grind"
        ? "RULE_3_SURFACE_CONDITIONING"
        : "RULE_4_ROUTINE_INSPECTION";

    const rationale =
      action === "Escalate"
        ? `Critical defect '${det.class}' at ${affectedArea.toFixed(1)}% area poses severe metallurgical integrity risk. Grounded hypothesis [${topPassage.id}] warrants immediate metallurgical engineering review.`
        : action === "Grind"
        ? `Defect '${det.class}' (severity: ${severity}, area: ${affectedArea.toFixed(1)}%) is localized and suitable for surface conditioning grinding. Cited passage [${topPassage.id}] supports surface or scale origin.`
        : `Defect '${det.class}' exhibits ${severity} severity (${affectedArea.toFixed(1)}% coverage). Route to optical verification bench for visual confirmation.`;

    return {
      fingerprint: {
        class: det.class,
        bbox: det.bbox,
        confidence: det.confidence,
        calibrated_confidence: calibrated,
        width: w,
        height: h,
        aspect_ratio: aspectRatio,
        morphology,
        centroid: [cx, cy] as [number, number],
        normalized_centroid: [normX, normY] as [number, number],
        location,
        affected_area_pct: affectedArea,
        severity: severity as "High" | "Medium" | "Low",
        severity_score: sevScore,
        pattern: pattern as "repetitive" | "isolated" | "none",
      },
      diagnosis: {
        probable_origin_hypothesis: `Visual morphology (${morphology}, ${location}, ${pattern}) is consistent with mechanism documented in [${topPassage.id}]: ${topPassage.text} Laboratory metallography is required to confirm definitive root cause.`,
        recommended_investigation:
          det.class === "rolled-in_scale"
            ? "Inspect primary and secondary descaling header pressures (verify >= 180 bar), nozzle spray overlap, and reheat furnace atmosphere O2 logs."
            : det.class === "scratches"
            ? "Inspect side-guide wear liners, entry table aprons, and looper roller bearings along the rolling axis for mechanical drag."
            : det.class === "inclusion"
            ? "Audit continuous casting tundish slag thickness, ladle shroud sealing, and total oxygen concentration logs for the corresponding heat."
            : det.class === "crazing"
            ? "Check residual Cu/Sn alloy levels against threshold limits and inspect finishing work-roll thermal fatigue crack density."
            : "Perform surface profilometry, audit stand coolant header balance, and review finishing roll campaign tonnage.",
        alternative_hypotheses:
          "Secondary abrasion or handling contact downstream of the finishing stand cannot be excluded from surface imagery alone.",
        cited_passage_id: topPassage.id,
        source_ids: topPassage.source_ids,
        evidence_level: topPassage.evidence_level,
        source_citations: topPassage.source,
        confidence: topPassage.score,
        retrieved_passages: passages,
        query_used: `${det.class} ${morphology} ${location} ${pattern} defect mechanism`,
      },
      decision: {
        action: action as "Escalate" | "Grind" | "Inspect",
        rationale,
        rule_triggered: ruleTriggered,
      },
      process: {
        is_simulated: true,
        disclaimer: "Simulated laboratory parameters for academic and training evaluation.",
        batch_id: `LAB-COUPON-${det.class.slice(0, 3).toUpperCase()}-04`,
        steel_grade: det.class === "crazing" ? "AISI 304 (Cu-Doped Lab Specimen)" : det.class === "inclusion" ? "Al-Killed Low-Carbon Coupon" : "Si-Bearing HSLA Test Alloy",
        telemetry: {
          "Muffle Furnace Temp (°C)": det.class === "rolled-in_scale" || det.class === "crazing" ? 1272 : 1205,
          "Deformation Entry Temp (°C)": 985,
          "Lab Mill Speed (m/min)": det.class === "scratches" ? 34 : 19,
          "Descaling Pressure (bar)": det.class === "rolled-in_scale" || det.class === "pitted_surface" ? 142 : 196,
          "Cumulative Lab Cycles (passes)": det.class === "patches" || det.class === "crazing" ? 420 : 140,
          "Alloy Composition (wt%)": { C: 0.06, Mn: 1.12, Si: 0.34, Cu: det.class === "crazing" ? 0.31 : 0.08 },
        },
        correlation_mechanism:
          det.class === "rolled-in_scale"
            ? "Low laboratory descaling spray pressure (142 bar) combined with high muffle furnace temperature (1272°C) retained adherent furnace oxide that rolled flush into the coupon."
            : det.class === "crazing"
            ? "Elevated residual copper (0.31 wt%) and 420 cumulative two-high lab mill cycles increased susceptibility to grain-boundary hot shortness and surface checking."
            : "Simulated laboratory parameters indicate localized thermal or contact deviation matching the observed specimen morphology.",
        anomalous_parameters:
          det.class === "rolled-in_scale"
            ? ["Elevated muffle furnace soak temp (1272°C > 1250°C lab guideline)", "Low descaling spray pressure (142 bar < 180 bar baseline)"]
            : det.class === "crazing"
            ? ["Elevated residual copper (0.31 wt% Cu > 0.20 wt%)", "Roll surface cycles exceeded regrind limit (420 passes > 300 passes)"]
            : [],
      },
    };
  });

  return {
    specimen: {
      filename: params.filename,
      width: 200,
      height: 200,
      image_url: imageUrl,
    },
    detections: candidateDetections,
    pattern,
    anomaly: {
      anomaly_score: anomalyScore,
      is_anomaly: isAnomaly,
      status: isAnomaly
        ? "Unknown Defect Candidate — needs human review"
        : "Known Distribution — nominal defect profile",
      threshold: params.oodThreshold,
      yolo_confidence: maxConf,
    },
    instances,
  };
}

export function getMockConfirmFeedback(): ConfirmFeedbackResponse {
  return {
    status: "success",
    event_id: `CONF-${String(Math.floor(100 + Math.random() * 900)).padStart(4, "0")}`,
    type: "confirmation",
  };
}

export function getMockCorrectFeedback(): CorrectFeedbackResponse {
  return {
    status: "success",
    passage_id: "CORR-001",
    total_passages: 49,
    message: "Successfully registered correction [CORR-001] and re-indexed knowledge base.",
  };
}

export function getMockAssistantAnswer(params: {
  query: string;
  defectClass?: DefectClass | null;
}): AssistantAskResponse {
  const lower = params.query.toLowerCase();
  const cls: DefectClass =
    params.defectClass ||
    (lower.includes("scale") || lower.includes("descal")
      ? "rolled-in_scale"
      : lower.includes("scratch") || lower.includes("guide")
      ? "scratches"
      : lower.includes("copper") || lower.includes("crazing") || lower.includes("tramp")
      ? "crazing"
      : lower.includes("pit")
      ? "pitted_surface"
      : lower.includes("patch")
      ? "patches"
      : "inclusion");

  const passages = MOCK_PASSAGES[cls];
  const primary = passages[0];
  const label = cls.replace(/[_-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  let detailTable = "";
  if (cls === "rolled-in_scale") {
    detailTable = `
| Process Variable | Target Range | Observed Risk Mechanism |
|---|---|---|
| Descaling Header Pressure | >= 180 bar | Below 150 bar leaves adherent secondary scale intact |
| Reheat Exit Temperature | <= 1250 °C | Overheating accelerates thick wustite/fayalite scale growth |
| Nozzle Overlap | Uniform fan sweep | Blocked nozzles create longitudinal scale bands |`;
  } else if (cls === "scratches") {
    detailTable = `
| Inspection Target | Signature Morphology | Verification Check |
|---|---|---|
| Entry / Exit Side Guides | Edge-localized linear gouges | Measure liner wear grooves and clearance alignment |
| Looper & Table Rollers | Central longitudinal streaks | Verify free bearing rotation and surface buildup |`;
  } else if (cls === "crazing") {
    detailTable = `
| Contributing Factor | Physical Mechanism | Laboratory Audit |
|---|---|---|
| Residual Copper (Cu) | Grain-boundary liquid metal embrittlement | Review spectrometer heat log (flag Cu > 0.20 wt%) |
| Work Roll Thermal Fatigue | Fire-crack network transferred under load | Inspect stand cooling headers and roll tonnage |`;
  }

  return {
    answer: `**Direct Takeaway:** For **${label}**, the visual pattern is **consistent with** the mechanism documented in **[${primary.id}]** (${primary.source_ids.join(", ")}), though physical verification is required before confirming definitive root cause.

### Probable Metallurgical Mechanism
- **Primary Evidence ([${primary.id}]):** ${primary.text}
- **Diagnostic Interpretation:** Surface morphology provides strong prioritization clues (orientation, edge vs. center position, and periodicity), rather than standalone proof of upstream equipment failure.
${detailTable}

### Recommended Verification Steps
1. ${primary.diagnostic_use || "Correlate defect coordinates with upstream roll kinematics and process logs."}
2. Perform cross-sectional optical microscopy or SEM/EDS analysis on an excised sample if disposition requires structural verification.

### Next Steps / Follow-up
- Would you like to compare **${label}** against visually similar defect classes or examine the simulated process parameters associated with this mechanism?`,
    cited_passages: passages,
    query: params.query,
  };
}
