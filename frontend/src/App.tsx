import { useEffect, useRef } from "react";
import { MotionConfig, motion } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MessageSquare, ScanSearch } from "lucide-react";
import { DOCUMENT_TITLE } from "@/config/brand";
import { useHealthMonitor } from "@/hooks/useMetalinspectApi";
import { useAppStore } from "@/store/useAppStore";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { Footer } from "@/components/layout/Footer";
import { AboutDialog } from "@/components/layout/AboutDialog";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { ToastContainer } from "@/components/shared/ToastContainer";
import { InspectionWorkspace } from "@/components/inspection/InspectionWorkspace";
import { AssistantWorkspace } from "@/components/assistant/AssistantWorkspace";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

function RollScopeShell() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const inspectionResult = useAppStore((s) => s.inspectionResult);
  const selectedInstanceIndex = useAppStore((s) => s.selectedInstanceIndex);
  const setSelectedInstanceIndex = useAppStore((s) => s.setSelectedInstanceIndex);
  const commandPaletteOpen = useAppStore((s) => s.commandPaletteOpen);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);

  useHealthMonitor();
  const runTriggerRef = useRef<() => void>(() => {});
  const inquiryTriggerRef = useRef<(prompt: string) => void>(() => {});
  const filterSelectRef = useRef<HTMLSelectElement | null>(null);

  useEffect(() => {
    document.title = DOCUMENT_TITLE;
    document.documentElement.classList.remove("dark");
  }, []);

  // Global keyboard shortcuts: Ctrl/Cmd+K, [, ], Enter
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isEditing =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable;
      if (isEditing || commandPaletteOpen) return;

      const totalInstances = inspectionResult?.instances.length ?? 0;
      if (e.key === "[" && totalInstances > 1) {
        e.preventDefault();
        setSelectedInstanceIndex(
          (selectedInstanceIndex - 1 + totalInstances) % totalInstances
        );
      } else if (e.key === "]" && totalInstances > 1) {
        e.preventDefault();
        setSelectedInstanceIndex((selectedInstanceIndex + 1) % totalInstances);
      } else if (
        e.key === "Enter" &&
        activeTab === "inspection" &&
        tag !== "button" &&
        tag !== "a"
      ) {
        e.preventDefault();
        runTriggerRef.current();
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [
    activeTab,
    commandPaletteOpen,
    inspectionResult,
    selectedInstanceIndex,
    setCommandPaletteOpen,
    setSelectedInstanceIndex,
  ]);

  const tabs = [
    {
      id: "inspection" as const,
      label: "Automated Surface Inspection",
      icon: ScanSearch,
    },
    {
      id: "assistant" as const,
      label: "Metallurgical RAG Assistant",
      icon: MessageSquare,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-foreground lab-grid-bg">
      <Header />

      <div className="flex flex-1 min-h-0">
        <Sidebar />

        <div className="flex flex-1 flex-col min-w-0">
          <nav
            aria-label="Workspace Views"
            className="no-print border-b border-border bg-rail/90 px-4 lg:px-6"
          >
            <div role="tablist" className="flex items-center gap-6">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex items-center gap-2 py-3 text-xs sm:text-sm font-semibold transition-colors ${
                      active
                        ? "text-foreground"
                        : "text-muted hover:text-foreground"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${active ? "text-accent" : "text-muted"}`}
                    />
                    <span>{tab.label}</span>
                    {active && (
                      <motion.span
                        layoutId="active-tab-underline"
                        transition={{ duration: 0.2 }}
                        className="absolute inset-x-0 bottom-0 h-[2.5px] bg-accent"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          <main className="relative flex-1 p-4 lg:p-6 overflow-x-hidden">
            {/* Subtle transparent Fe-C equilibrium phase diagram watermark */}
            <img
              src="/assets/fe-c-phase-diagram.svg"
              alt=""
              aria-hidden="true"
              className="no-print pointer-events-none fixed bottom-8 right-6 z-0 w-[380px] max-w-[45vw] opacity-[0.065] mix-blend-multiply select-none"
            />
            <div className="relative z-10">
              <div
                role="tabpanel"
                hidden={activeTab !== "inspection"}
                className={activeTab === "inspection" ? "block" : "hidden"}
              >
                <InspectionWorkspace
                  registerRunTrigger={(fn) => {
                    runTriggerRef.current = fn;
                  }}
                  filterSelectRef={filterSelectRef}
                />
              </div>

              <div
                role="tabpanel"
                hidden={activeTab !== "assistant"}
                className={activeTab === "assistant" ? "block" : "hidden"}
              >
                <AssistantWorkspace
                  registerInquiryTrigger={(fn) => {
                    inquiryTriggerRef.current = fn;
                  }}
                />
              </div>
            </div>
          </main>

          <Footer />
        </div>
      </div>

      <AboutDialog />
      <CommandPalette
        onRunInspection={() => runTriggerRef.current()}
        onFocusSpecimenFilter={() => filterSelectRef.current?.focus()}
        onQuickInquiry={(prompt) => inquiryTriggerRef.current(prompt)}
      />
      <ToastContainer />
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={200}>
        <MotionConfig reducedMotion="user">
          <RollScopeShell />
        </MotionConfig>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
