"""
Module: src/process_correlate.py
Description: Correlates university/college metallurgy laboratory rolling and heat-treatment parameters
             with defect fingerprints for academic evaluation and root-cause study.
             NOTE: Simulated laboratory example — not real production data.
Inputs: defect_class (str), optional batch_id (str)
Outputs: dict with laboratory parameters, metallurgical correlation mechanism, and deviation flags
# OWNER: Mill Process Metallurgy Node
"""

import json
from pathlib import Path
from typing import Dict, Any, List, Optional

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SYNTHETIC_DATA_PATH = PROJECT_ROOT / "src" / "kb" / "synthetic_process_data.json"


def load_process_batches() -> List[Dict[str, Any]]:
    """Load simulated laboratory parameter runs from JSON."""
    if not SYNTHETIC_DATA_PATH.exists():
        return []
    with open(SYNTHETIC_DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def get_batch_by_id(batch_id: str) -> Optional[Dict[str, Any]]:
    """Retrieve laboratory run data for a specific coupon/sample ID."""
    batches = load_process_batches()
    for b in batches:
        if b["batch_id"].lower() == batch_id.lower():
            return b
    return None


def correlate_process_parameters(defect_class: str, batch_id: Optional[str] = None) -> Dict[str, Any]:
    """
    Correlate defect classification with simulated college metallurgy laboratory parameters.
    """
    batches = load_process_batches()
    matched_batch = None

    if batch_id:
        matched_batch = get_batch_by_id(batch_id)

    if not matched_batch:
        for b in batches:
            if b.get("correlated_defect_risk") == defect_class:
                matched_batch = b
                break

    if not matched_batch:
        matched_batch = batches[0] if batches else {}

    anomalies = []
    furnace_temp = matched_batch.get("furnace_exit_temp_c", 1200)
    descaling_pres = matched_batch.get("descaling_pressure_bar", 190)
    roll_speed = matched_batch.get("roll_speed_mpm", 20)
    cycles = matched_batch.get("roll_campaign_tonnage", 150)
    chem = matched_batch.get("chemistry_wt_pct", {})

    if furnace_temp > 1250:
        anomalies.append(f"Elevated muffle furnace soak temp ({furnace_temp}°C > 1250°C lab guideline)")
    if descaling_pres < 160:
        anomalies.append(f"Low descaling spray pressure ({descaling_pres} bar < 180 bar baseline)")
    if roll_speed > 28:
        anomalies.append(f"High lab mill pass speed ({roll_speed} m/min > 28 m/min baseline)")
    if cycles > 300:
        anomalies.append(f"Roll surface cycles exceeded regrind limit ({cycles} passes > 300 passes)")
    if chem.get("Cu", 0.0) > 0.20:
        anomalies.append(f"Elevated residual copper ({chem['Cu']} wt% Cu > 0.20 wt%)")
    if chem.get("total_oxygen_ppm", 0) > 25:
        anomalies.append(f"High total oxygen in melt ({chem['total_oxygen_ppm']} ppm > 25 ppm)")

    return {
        "is_simulated": True,
        "disclaimer": "Simulated laboratory parameters for academic and training evaluation.",
        "batch_id": matched_batch.get("batch_id", "LAB-COUPON-00"),
        "steel_grade": matched_batch.get("steel_grade", "Carbon Steel Coupon"),
        "telemetry": {
            "Muffle Furnace Temp (°C)": furnace_temp,
            "Deformation Entry Temp (°C)": matched_batch.get("finishing_entry_temp_c", 970),
            "Lab Mill Speed (m/min)": roll_speed,
            "Descaling Pressure (bar)": descaling_pres,
            "Cumulative Lab Cycles (passes)": cycles,
            "Alloy Composition (wt%)": chem,
        },
        "correlation_mechanism": matched_batch.get(
            "correlation_mechanism",
            "Nominal laboratory parameters observed; surface feature likely driven by localized mechanical contact.",
        ),
        "anomalous_parameters": anomalies,
    }


if __name__ == "__main__":
    print("Testing college lab correlation module...")
    corr = correlate_process_parameters("rolled-in_scale")
    print(f"Coupon: {corr['batch_id']} | Grade: {corr['steel_grade']}")
    print(f"Mechanism: {corr['correlation_mechanism']}")
    print(f"Flagged Deviations: {corr['anomalous_parameters']}")
