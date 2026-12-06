import { useMemo, useState } from "react";
import {
  Filter,
  Info,
  MessageSquare,
  Play,
  ScanSearch,
  Search,
  Sparkles,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { Dialog, DialogContent } from "@/components/ui/dialog";

interface CommandPaletteProps {
  onRunInspection: () => void;
  onFocusSpecimenFilter: () => void;
  onQuickInquiry: (prompt: string) => void;
}

export function CommandPalette({
  onRunInspection,
  onFocusSpecimenFilter,
  onQuickInquiry,
}: CommandPaletteProps) {
  const open = useAppStore((s) => s.commandPaletteOpen);
  const setOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setAboutOpen = useAppStore((s) => s.setAboutOpen);
  const [search, setSearch] = useState("");

  const actions = useMemo(
    () => [
      {
        id: "tab-inspection",
        label: "Switch to Automated Surface Inspection",
        group: "Navigation",
        icon: ScanSearch,
        run: () => setActiveTab("inspection"),
      },
      {
        id: "tab-assistant",
        label: "Switch to Metallurgical RAG Assistant",
        group: "Navigation",
        icon: MessageSquare,
        run: () => setActiveTab("assistant"),
      },
      {
        id: "run-inspect",
        label: "Run Surface Inspection",
        group: "Inspection",
        icon: Play,
        run: () => {
          setActiveTab("inspection");
          onRunInspection();
        },
      },
      {
        id: "focus-filter",
        label: "Focus Specimen Defect Class Filter",
        group: "Inspection",
        icon: Filter,
        run: () => {
          setActiveTab("inspection");
          window.setTimeout(onFocusSpecimenFilter, 60);
        },
      },
      {
        id: "open-about",
        label: "Open Platform About Dialog",
        group: "Preferences",
        icon: Info,
        run: () => setAboutOpen(true),
      },
      {
        id: "qi-scale",
        label: "Quick Inquiry: Descaling & rolled-in scale",
        group: "RAG Assistant",
        icon: Sparkles,
        run: () => {
          setActiveTab("assistant");
          onQuickInquiry(
            "What causes rolled-in scale, what descaling pressure is required, and what investigation is recommended?"
          );
        },
      },
      {
        id: "qi-scratches",
        label: "Quick Inquiry: Side guide wear & scratches",
        group: "RAG Assistant",
        icon: Sparkles,
        run: () => {
          setActiveTab("assistant");
          onQuickInquiry(
            "How do we prevent scratches caused by side guide wear and alignment?"
          );
        },
      },
      {
        id: "qi-crazing",
        label: "Quick Inquiry: Copper tramp elements & crazing",
        group: "RAG Assistant",
        icon: Sparkles,
        run: () => {
          setActiveTab("assistant");
          onQuickInquiry(
            "Why do residual copper and tramp elements cause hot shortness and crazing?"
          );
        },
      },
    ],
    [onFocusSpecimenFilter, onQuickInquiry, onRunInspection, setAboutOpen, setActiveTab]
  );

  const filtered = actions.filter((a) =>
    `${a.group} ${a.label}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <DialogContent className="max-w-lg p-0 overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-border bg-elevated px-4 py-3">
          <Search className="h-4 w-4 text-muted" />
          <input
            autoFocus
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search commands, tabs, or metallurgical inquiries..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted">
              No matching commands found.
            </p>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.run();
                    setOpen(false);
                    setSearch("");
                  }}
                  className="flex w-full items-center justify-between rounded-lab px-3 py-2 text-left text-sm text-foreground hover:bg-elevated transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-accent" />
                    <span>{item.label}</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-elevated px-4 py-2 font-mono text-[10px] text-muted">
          <span>[ / ] step instances | Enter run inspection</span>
          <span>ESC close</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
