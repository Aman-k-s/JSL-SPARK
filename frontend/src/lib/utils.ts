import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { DefectClass, GalleryFilterClass } from "@/types/inspection";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const ORDERED_DEFECT_CLASSES: DefectClass[] = [
  "inclusion",
  "patches",
  "pitted_surface",
  "rolled-in_scale",
  "scratches",
  "crazing",
];

export const DEFECT_CLASS_LABELS: Record<DefectClass, string> = {
  inclusion: "Inclusion",
  patches: "Patches",
  pitted_surface: "Pitted Surface",
  "rolled-in_scale": "Rolled-in Scale",
  scratches: "Scratches",
  crazing: "Crazing",
};

export const GALLERY_CLASS_OPTIONS: { value: GalleryFilterClass; label: string }[] = [
  { value: "all", label: "All Defect Classes" },
  { value: "inclusion", label: "Inclusion" },
  { value: "patches", label: "Patches" },
  { value: "pitted_surface", label: "Pitted Surface" },
  { value: "rolled-in_scale", label: "Rolled-in Scale" },
  { value: "scratches", label: "Scratches" },
  { value: "crazing", label: "Crazing" },
];

export const DEFECT_COLOR_MAP: Record<DefectClass, { hex: string; bg: string; text: string; border: string }> = {
  inclusion: {
    hex: "#EA580C",
    bg: "bg-orange-700/10",
    text: "text-orange-900",
    border: "border-orange-700/40",
  },
  patches: {
    hex: "#CA8A04",
    bg: "bg-amber-700/10",
    text: "text-amber-900",
    border: "border-amber-700/40",
  },
  pitted_surface: {
    hex: "#0D9488",
    bg: "bg-teal-700/10",
    text: "text-teal-900",
    border: "border-teal-700/40",
  },
  "rolled-in_scale": {
    hex: "#1D4ED8",
    bg: "bg-blue-700/10",
    text: "text-blue-900",
    border: "border-blue-700/40",
  },
  scratches: {
    hex: "#7E22CE",
    bg: "bg-purple-700/10",
    text: "text-purple-900",
    border: "border-purple-700/40",
  },
  crazing: {
    hex: "#DC2626",
    bg: "bg-red-700/10",
    text: "text-red-900",
    border: "border-red-700/40",
  },
};

export function formatDefectLabel(cls: string): string {
  if (cls in DEFECT_CLASS_LABELS) {
    return DEFECT_CLASS_LABELS[cls as DefectClass];
  }
  return cls.replace(/[_-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Normalize text fields for clean laboratory display.
 */
export function sanitizeClinicalText(input: string): string {
  return input ? input.trim() : "";
}
