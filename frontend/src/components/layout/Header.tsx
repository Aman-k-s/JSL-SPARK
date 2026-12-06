import { Command, Info, Menu, ScanLine } from "lucide-react";
import {
  APP_NAME,
  APP_SUBTITLE,
  APP_TAGLINE,
  CREDIT_LINE,
} from "@/config/brand";
import { useAppStore } from "@/store/useAppStore";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function Header() {
  const demoMode = useAppStore((s) => s.demoMode);
  const setAboutOpen = useAppStore((s) => s.setAboutOpen);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const setMobileDrawerOpen = useAppStore((s) => s.setMobileDrawerOpen);

  return (
    <header className="no-print metalinspect-header sticky top-0 z-40 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lab border border-[#061826]/30 bg-[#061826]/10 text-[#061826] hover:bg-[#061826]/20 lg:hidden"
            aria-label="Open control sidebar"
            onClick={() => setMobileDrawerOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lab border border-[#142024]/30 bg-[#142024] text-[#a8cecf]">
            <ScanLine className="h-4 w-4" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <span className="text-lg font-extrabold tracking-tight text-[#061826]">
                {APP_NAME}
              </span>
              <span className="text-xs font-semibold text-[#0B2A3E]">
                {APP_TAGLINE}
              </span>
            </div>
            <p className="truncate text-[11px] font-medium text-[#0B2A3E]/90">
              {APP_SUBTITLE}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <span className="hidden xl:inline-block pr-2.5 text-[11px] font-medium text-[#061826] border-r border-[#061826]/25">
            {CREDIT_LINE}
          </span>

          {demoMode && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center rounded-lab border border-[#142024]/30 bg-[#142024] px-2 py-1 font-mono text-[11px] font-semibold text-[#e6ae8c]">
                  Demo Data
                </span>
              </TooltipTrigger>
              <TooltipContent>
                Running with bundled simulated responses because the external FastAPI server is offline or mock mode is enabled.
              </TooltipContent>
            </Tooltip>
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                className="hidden sm:inline-flex h-7 items-center gap-1.5 rounded-lab border border-[#061826]/35 bg-[#061826]/10 px-2.5 font-mono text-[11px] font-semibold text-[#061826] hover:bg-[#061826]/20 transition-colors"
                aria-label="Open command palette"
              >
                <Command className="h-3 w-3" />
                <span>K</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>Open Command Palette (Ctrl/Cmd + K)</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setAboutOpen(true)}
                aria-label="About platform"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lab border border-[#061826]/35 bg-[#061826]/10 text-[#061826] hover:bg-[#061826]/20 transition-colors"
              >
                <Info className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent>About {APP_NAME}</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <div className="temper-spectrum-bar" />
    </header>
  );
}
