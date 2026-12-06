import { useState } from "react";
import { motion } from "framer-motion";
import {
  Eye,
  EyeOff,
  ImageOff,
  Maximize2,
  RefreshCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Detection, SpecimenMetadata } from "@/types/inspection";
import { useAppStore } from "@/store/useAppStore";
import { DEFECT_COLOR_MAP } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CopyButton } from "@/components/shared/CopyButton";

interface SpecimenCanvasProps {
  specimen: SpecimenMetadata;
  detections: Detection[];
  isInspecting: boolean;
}

export function SpecimenCanvas({
  specimen,
  detections,
  isInspecting,
}: SpecimenCanvasProps) {
  const selectedInstanceIndex = useAppStore((s) => s.selectedInstanceIndex);
  const setSelectedInstanceIndex = useAppStore((s) => s.setSelectedInstanceIndex);
  const showBoxLabels = useAppStore((s) => s.showBoxLabels);
  const setShowBoxLabels = useAppStore((s) => s.setShowBoxLabels);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [retrySeed, setRetrySeed] = useState(0);

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const renderViewport = (inModal: boolean) => (
    <div
      onWheel={(e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.15 : -0.15;
        setZoom((z) => Math.min(4, Math.max(1, Number((z + delta).toFixed(2)))));
      }}
      onMouseDown={(e) => {
        if (zoom <= 1) return;
        setDragging(true);
        setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      }}
      onMouseMove={(e) => {
        if (!dragging) return;
        setPan({ x: e.clientX - dragOrigin.x, y: e.clientY - dragOrigin.y });
      }}
      onMouseUp={() => setDragging(false)}
      onMouseLeave={() => setDragging(false)}
      className={`relative overflow-hidden rounded-lab border border-border bg-[#0B1C2C] select-none ${
        inModal ? "h-[70vh]" : "aspect-square w-full"
      } ${zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-default"}`}
    >
      {imgError ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
          <ImageOff className="h-8 w-8 text-status-escalate" />
          <p className="text-xs text-slate-300">
            Failed to load specimen image from source URL.
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setImgError(false);
              setRetrySeed((s) => s + 1);
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Image Load</span>
          </Button>
        </div>
      ) : (
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "center center",
          }}
          className="relative h-full w-full transition-transform duration-75"
        >
          <img
            key={`${specimen.image_url}-${retrySeed}`}
            src={specimen.image_url}
            alt={specimen.filename}
            onError={() => setImgError(true)}
            draggable={false}
            className="h-full w-full object-contain"
          />

          {/* SVG Spatial Bounding Box Overlay */}
          <svg
            viewBox={`0 0 ${specimen.width} ${specimen.height}`}
            preserveAspectRatio="xMidYMid meet"
            className="pointer-events-auto absolute inset-0 h-full w-full"
          >
            {detections.map((det, idx) => {
              const [x1, y1, x2, y2] = det.bbox;
              const bw = Math.max(x2 - x1, 2);
              const bh = Math.max(y2 - y1, 2);
              const color = DEFECT_COLOR_MAP[det.class]?.hex ?? "#1F686B";
              const isActive = idx === selectedInstanceIndex;
              const isHovered = idx === hoveredIdx;
              const dimmed =
                hoveredIdx !== null && !isHovered && !isActive;

              const bracketLen = Math.min(bw, bh) * 0.25;
              const labelStr = `[${det.class.toUpperCase()}] [${det.confidence.toFixed(2)}]`;
              const labelY = y1 > 16 ? y1 - 13 : y1 + 2;

              return (
                <motion.g
                  key={`${specimen.filename}-${det.class}-${idx}`}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: dimmed ? 0.35 : 1, scale: 1 }}
                  transition={{ duration: 0.2, delay: idx * 0.04 }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select Instance #${idx + 1}: ${det.class}, confidence ${det.confidence.toFixed(2)}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedInstanceIndex(idx);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedInstanceIndex(idx);
                    }
                  }}
                  style={{
                    cursor: "pointer",
                  }}
                >
                  <rect
                    x={x1}
                    y={y1}
                    width={bw}
                    height={bh}
                    fill={isActive ? `${color}1A` : "transparent"}
                    stroke={color}
                    strokeWidth={isActive || isHovered ? 2.2 : 1.4}
                  />

                  {/* Active corner brackets with subtle breathing pulse */}
                  {isActive && (
                    <motion.g
                      stroke="#FFFFFF"
                      strokeWidth={1.6}
                      fill="none"
                      animate={{ opacity: [0.65, 1, 0.65] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <path d={`M ${x1} ${y1 + bracketLen} L ${x1} ${y1} L ${x1 + bracketLen} ${y1}`} />
                      <path d={`M ${x2 - bracketLen} ${y1} L ${x2} ${y1} L ${x2} ${y1 + bracketLen}`} />
                      <path d={`M ${x1} ${y2 - bracketLen} L ${x1} ${y2} L ${x1 + bracketLen} ${y2}`} />
                      <path d={`M ${x2 - bracketLen} ${y2} L ${x2} ${y2} L ${x2} ${y2 - bracketLen}`} />
                    </motion.g>
                  )}

                  {showBoxLabels && (
                    <g>
                      <rect
                        x={x1}
                        y={labelY}
                        width={Math.min(labelStr.length * 4.5 + 8, specimen.width - x1)}
                        height={11}
                        rx={1.5}
                        fill={color}
                      />
                      <text
                        x={x1 + 3}
                        y={labelY + 8}
                        fill="#FFFFFF"
                        fontSize="6.8"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                      >
                        {labelStr}
                      </text>
                    </g>
                  )}
                </motion.g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Optical Microscope Reticle Corner Ticks */}
      <div className="pointer-events-none absolute inset-2 z-10 border border-[#a8cecf]/20">
        <span className="absolute -left-px -top-px h-2.5 w-2.5 border-l-2 border-t-2 border-[#e6ae8c]/80" />
        <span className="absolute -right-px -top-px h-2.5 w-2.5 border-r-2 border-t-2 border-[#e6ae8c]/80" />
        <span className="absolute -bottom-px -left-px h-2.5 w-2.5 border-b-2 border-l-2 border-[#a8cecf]/80" />
        <span className="absolute -bottom-px -right-px h-2.5 w-2.5 border-b-2 border-r-2 border-[#a8cecf]/80" />
      </div>

      {/* Glowing Scan Line while running */}
      {isInspecting && (
        <div className="scan-line-beam pointer-events-none absolute inset-x-0 z-20 h-1 bg-gradient-to-r from-[#e6ae8c] via-[#a8cecf] to-[#e6ae8c] shadow-[0_0_16px_4px_rgba(168,206,207,0.75)]" />
      )}
    </div>
  );

  return (
    <div className="instrument-panel rounded-panel border-t-2 border-t-accent p-4 space-y-3 lg:sticky lg:top-20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
          Specimen Imagery &amp; Spatial Annotations
        </span>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowBoxLabels(!showBoxLabels)}
            aria-label="Toggle bounding box labels"
          >
            {showBoxLabels ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            <span>Labels</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))))}
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Reset zoom"
            onClick={resetView}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Open fullscreen specimen view"
            onClick={() => setFullscreenOpen(true)}
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {renderViewport(false)}

      {/* Metadata Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 font-mono text-[11px] text-muted">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="truncate text-foreground">{specimen.filename}</span>
          <CopyButton value={specimen.filename} />
        </div>
        <div className="flex items-center gap-3 tabular-nums">
          <span>
            {specimen.width} x {specimen.height}
          </span>
          <span className="text-foreground font-semibold">
            Detections: {detections.length}
          </span>
        </div>
      </div>

      <Dialog open={fullscreenOpen} onOpenChange={setFullscreenOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">
              {specimen.filename} ({specimen.width} x {specimen.height})
            </DialogTitle>
          </DialogHeader>
          {renderViewport(true)}
        </DialogContent>
      </Dialog>
    </div>
  );
}
