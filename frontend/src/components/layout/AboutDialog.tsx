import { Cpu, GraduationCap, Info, Microscope } from "lucide-react";
import {
  ABOUT_DESCRIPTION,
  ABOUT_TECHNOLOGIES,
  APP_NAME,
  APP_TAGLINE,
  BATCH,
  CREDITS,
  TELEMETRY_SIMULATION_DISCLAIMER,
} from "@/config/brand";
import { useAppStore } from "@/store/useAppStore";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function AboutDialog() {
  const open = useAppStore((s) => s.aboutOpen);
  const setOpen = useAppStore((s) => s.setAboutOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2 text-accent">
            <Info className="h-4 w-4" />
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Platform Specification
            </span>
          </div>
          <DialogTitle className="text-xl">{APP_NAME}</DialogTitle>
          <DialogDescription>{APP_TAGLINE}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <p className="leading-relaxed text-foreground/90">{ABOUT_DESCRIPTION}</p>

          <div className="rounded-lab border border-border bg-elevated p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
              <GraduationCap className="h-3.5 w-3.5 text-accent" />
              <span>Authors & Cohort</span>
            </div>
            <p className="text-xs font-medium text-foreground">
              {CREDITS.join(" & ")} <span className="text-muted">| {BATCH}</span>
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
              <Cpu className="h-3.5 w-3.5 text-accent" />
              <span>Core Architecture Stack</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ABOUT_TECHNOLOGIES.map((tech) => (
                <span
                  key={tech}
                  className="rounded-lab border border-border bg-elevated px-2.5 py-1 font-mono text-xs text-foreground"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
              <Microscope className="h-3.5 w-3.5 text-accent" />
              <span>Metallurgical Reference Imagery</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lab border border-border bg-elevated p-1.5 text-center">
                <img
                  src="/assets/ferrite-pearlite.jpg"
                  alt="Ferrite-pearlite microstructure"
                  className="h-14 w-full rounded object-cover"
                />
                <span className="mt-1 block truncate font-mono text-[10px] text-muted">
                  Ferrite-Pearlite
                </span>
              </div>
              <div className="rounded-lab border border-border bg-elevated p-1.5 text-center">
                <img
                  src="/assets/pearlite-sem.jpg"
                  alt="Lamellar pearlite SEM micrograph"
                  className="h-14 w-full rounded object-cover"
                />
                <span className="mt-1 block truncate font-mono text-[10px] text-muted">
                  Pearlite SEM
                </span>
              </div>
              <div className="rounded-lab border border-border bg-elevated p-1.5 text-center">
                <img
                  src="/assets/fe-c-phase-diagram.svg"
                  alt="Iron-carbon phase diagram"
                  className="h-14 w-full rounded bg-surface object-contain p-0.5"
                />
                <span className="mt-1 block truncate font-mono text-[10px] text-muted">
                  Fe-C Diagram
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-lab border border-amber-700/40 bg-amber-700/10 px-3 py-2 text-xs text-amber-950 font-medium">
            {TELEMETRY_SIMULATION_DISCLAIMER}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
