import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertCircle,
  BookOpen,
  ChevronRight,
  Cpu,
  Eraser,
  FlaskConical,
  Image as ImageIcon,
  Link2Off,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { useAssistantAskMutation } from "@/hooks/useMetalinspectApi";
import { getActiveContextFromStore, useAppStore } from "@/store/useAppStore";
import {
  DEFECT_COLOR_MAP,
  formatDefectLabel,
  sanitizeClinicalText,
} from "@/lib/utils";
import type { ApiError, DefectClass, RetrievedPassage } from "@/types/inspection";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CopyButton } from "@/components/shared/CopyButton";

const DOMAIN_VISUAL_REFS = [
  {
    title: "Ferrite–Pearlite Microstructure (A285 Steel)",
    src: "/assets/ferrite-pearlite.jpg",
    caption: "Optical micrograph showing ferrite grains (light) and pearlite colonies (dark) in structural steel.",
    bgClass: "object-cover",
  },
  {
    title: "Lamellar Pearlite Colony (SEM)",
    src: "/assets/pearlite-sem.jpg",
    caption: "High-magnification scanning electron micrograph of alternating ferrite and cementite lamellae.",
    bgClass: "object-cover",
  },
  {
    title: "Iron–Carbon (Fe–Fe3C) Equilibrium Phase Diagram",
    src: "/assets/fe-c-phase-diagram.svg",
    caption: "Temperature vs. carbon wt% equilibrium phase boundaries governing austenite, ferrite, and cementite transformations.",
    bgClass: "object-contain bg-surface p-1",
  },
] as const;

const QUICK_INQUIRIES = [
  {
    label: "Descaling & rolled-in scale",
    prompt:
      "What causes rolled-in scale, what descaling pressure is required, and what investigation is recommended?",
    requiresActive: false,
  },
  {
    label: "Side guide wear & scratches",
    prompt:
      "How do we prevent scratches caused by side guide wear and alignment?",
    requiresActive: false,
  },
  {
    label: "Copper tramp elements & crazing",
    prompt:
      "Why do residual copper and tramp elements cause hot shortness and crazing?",
    requiresActive: false,
  },
  {
    label: "Contextual analysis of active specimen",
    prompt:
      "Explain the probable root causes of the defect currently detected in the inspection tab and recommend investigation actions.",
    requiresActive: true,
  },
] as const;

function PassageDrawer({ passages }: { passages: RetrievedPassage[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3 rounded-lab border border-border bg-elevated/80 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-muted hover:text-foreground transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <motion.span
            animate={{ rotate: open ? 90 : 0 }}
            transition={{ duration: 0.16 }}
            className="inline-flex"
          >
            <ChevronRight className={`h-3.5 w-3.5 ${open ? "text-accent" : ""}`} />
          </motion.span>
          <BookOpen className="h-3.5 w-3.5 text-accent" />
          <span>Retrieved Evidence Passages &amp; Sources ({passages.length})</span>
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-border p-3 space-y-2.5">
          {passages.map((p) => {
            const cls = p.defect_class as DefectClass;
            const clsStyle = DEFECT_COLOR_MAP[cls];
            const simPct = Math.round(Math.min(1, Math.max(0, p.score)) * 100);

            return (
              <div
                key={p.id}
                className="rounded-lab border border-border bg-surface p-3 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded border border-border bg-elevated px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                      {p.id}
                    </span>
                    <CopyButton value={p.id} />

                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                        clsStyle
                          ? `${clsStyle.bg} ${clsStyle.text} ${clsStyle.border}`
                          : "border-border bg-elevated text-muted"
                      }`}
                    >
                      {formatDefectLabel(p.defect_class)}
                    </span>

                    <span className="rounded border border-accent/30 bg-accent/10 px-2 py-0.5 font-mono text-[10px] uppercase text-accent">
                      {p.evidence_level}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full border border-border bg-canvas">
                      <div
                        style={{ width: `${simPct}%` }}
                        className="h-full bg-accent"
                      />
                    </div>
                    <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                      {p.score.toFixed(3)}
                    </span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-foreground/95">
                  {sanitizeClinicalText(p.text)}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted">
                  <div className="flex flex-wrap items-center gap-1">
                    {p.source_ids.map((sid) => (
                      <span
                        key={sid}
                        className="rounded border border-border bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-foreground"
                      >
                        {sid}
                      </span>
                    ))}
                  </div>
                  <span>{p.source}</span>
                </div>
              </div>
            );
          })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface AssistantWorkspaceProps {
  registerInquiryTrigger: (fn: (prompt: string) => void) => void;
}

export function AssistantWorkspace({
  registerInquiryTrigger,
}: AssistantWorkspaceProps) {
  const storeState = useAppStore();
  const { fingerprint, diagnosis } = getActiveContextFromStore(storeState);
  const detachAssistantContext = useAppStore((s) => s.detachAssistantContext);
  const setDetachAssistantContext = useAppStore((s) => s.setDetachAssistantContext);
  const chatHistory = useAppStore((s) => s.chatHistory);
  const addChatMessage = useAppStore((s) => s.addChatMessage);
  const clearChatHistory = useAppStore((s) => s.clearChatHistory);

  const [inputText, setInputText] = useState("");
  const [refsOpen, setRefsOpen] = useState(false);
  const [activePreviewRef, setActivePreviewRef] = useState<(typeof DOMAIN_VISUAL_REFS)[number] | null>(null);
  const askMutation = useAssistantAskMutation();
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const hasActiveSpecimen = fingerprint !== null;
  const effectiveFingerprint =
    hasActiveSpecimen && !detachAssistantContext ? fingerprint : null;
  const effectiveDiagnosis =
    hasActiveSpecimen && !detachAssistantContext ? diagnosis : null;

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory.length, askMutation.isPending]);

  const sendQuery = useCallback(
    (queryText: string) => {
      const trimmed = queryText.trim();
      if (!trimmed || askMutation.isPending) return;

      const historyPayload = chatHistory
        .filter((m) => !m.error && m.id !== "welcome-msg" && !m.id.startsWith("welcome-"))
        .map((m) => ({ role: m.role, content: m.content }));

      addChatMessage({
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
        timestamp: new Date().toISOString(),
      });
      setInputText("");

      askMutation.mutate(
        {
          query: trimmed,
          fingerprint: effectiveFingerprint,
          diagnosis: effectiveDiagnosis,
          history: historyPayload,
          k: 4,
        },
        {
          onSuccess: (res) => {
            addChatMessage({
              id: `assistant-${Date.now()}`,
              role: "assistant",
              content: sanitizeClinicalText(res.answer),
              citations: res.cited_passages,
              timestamp: new Date().toISOString(),
            });
          },
          onError: (err) => {
            const apiErr = err as unknown as ApiError;
            const errMsg =
              apiErr.code === "MISSING_LLM_API_KEY"
                ? "LLM API key is not configured on the backend (GROQ_API_KEY missing). Configure the key on the server and retry."
                : apiErr.message || "Failed to query metallurgical retrieval assistant.";

            addChatMessage({
              id: `err-${Date.now()}`,
              role: "assistant",
              content: "",
              error: errMsg,
              retryQuery: trimmed,
              timestamp: new Date().toISOString(),
            });
          },
        }
      );
    },
    [
      addChatMessage,
      askMutation,
      chatHistory,
      effectiveDiagnosis,
      effectiveFingerprint,
    ]
  );

  useEffect(() => {
    registerInquiryTrigger(sendQuery);
  }, [registerInquiryTrigger, sendQuery]);

  const activeClsStyle = fingerprint ? DEFECT_COLOR_MAP[fingerprint.class] : null;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* Assistant Header Card */}
      <div className="instrument-panel rounded-panel border-t-2 border-t-accent p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-accent">
              Domain Retrieval-Augmented Generation
            </span>
            <h2 className="text-base font-semibold text-foreground">
              Metallurgical RAG Assistant
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Grounded conversational Q&amp;A synthesized from 48 curated metallurgical
              passages and 11 technical sources.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={clearChatHistory}
            disabled={askMutation.isPending}
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>Clear Chat</span>
          </Button>
        </div>

        {/* Active Specimen Context Banner */}
        {hasActiveSpecimen && fingerprint ? (
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-lab border px-3 py-2.5 text-xs ${
              detachAssistantContext
                ? "border-border bg-elevated text-muted"
                : "border-accent/40 bg-accent/10 text-foreground"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <FlaskConical className="h-4 w-4 shrink-0 text-accent" />
              {!detachAssistantContext ? (
                <>
                  <span className="font-medium">Attached Context:</span>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${activeClsStyle?.bg} ${activeClsStyle?.text} ${activeClsStyle?.border}`}
                  >
                    {formatDefectLabel(fingerprint.class)}
                  </span>
                  <span className="rounded border border-border bg-surface px-2 py-0.5 font-mono text-[11px]">
                    Severity: {fingerprint.severity}
                  </span>
                  <span className="text-muted">
                    Questions are answered with this specimen as context
                  </span>
                </>
              ) : (
                <span>
                  Specimen context detached. Answers are general across the knowledge base.
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDetachAssistantContext(!detachAssistantContext)}
              className="inline-flex items-center gap-1.5 rounded-lab border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-accent/60"
            >
              <Link2Off className="h-3 w-3" />
              <span>
                {detachAssistantContext ? "Attach context" : "Detach context"}
              </span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-lab border border-border bg-elevated px-3 py-2 text-xs text-muted">
            <FlaskConical className="h-4 w-4 shrink-0" />
            <span>No active specimen. Answers are general.</span>
          </div>
        )}

        {/* Quick Inquiry Buttons */}
        <div className="space-y-1.5 pt-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Quick Inquiries
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {QUICK_INQUIRIES.map((item) => {
              const disabled =
                askMutation.isPending ||
                (item.requiresActive && (!hasActiveSpecimen || detachAssistantContext));

              const btn = (
                <Button
                  key={item.label}
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={disabled}
                  onClick={() => sendQuery(item.prompt)}
                  className="h-auto w-full justify-start py-2 px-3 text-left text-xs whitespace-normal"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" />
                  <span>{item.label}</span>
                </Button>
              );

              if (item.requiresActive && disabled && !askMutation.isPending) {
                return (
                  <Tooltip key={item.label}>
                    <TooltipTrigger asChild>
                      <span className="inline-flex w-full">{btn}</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      Run an inspection with at least one detection (and keep context attached) to enable contextual specimen analysis.
                    </TooltipContent>
                  </Tooltip>
                );
              }
              return btn;
            })}
          </div>
        </div>

        {/* Collapsible Metallurgical Visual References (closed by default) */}
        <div className="rounded-lab border border-border/80 bg-elevated/50 overflow-hidden">
          <button
            type="button"
            onClick={() => setRefsOpen((o) => !o)}
            aria-expanded={refsOpen}
            className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-muted hover:text-foreground"
          >
            <span className="flex items-center gap-1.5">
              <motion.span
                animate={{ rotate: refsOpen ? 90 : 0 }}
                transition={{ duration: 0.16 }}
                className="inline-flex"
              >
                <ChevronRight className={`h-3.5 w-3.5 ${refsOpen ? "text-accent" : ""}`} />
              </motion.span>
              <ImageIcon className="h-3.5 w-3.5 text-accent" />
              <span>Metallurgical Reference Micrographs &amp; Fe-C Phase Diagram (3)</span>
            </span>
          </button>

          <AnimatePresence initial={false}>
            {refsOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 gap-3 border-t border-border p-3 sm:grid-cols-3">
                  {DOMAIN_VISUAL_REFS.map((item) => (
                    <motion.button
                      key={item.title}
                      type="button"
                      whileHover={{ y: -2 }}
                      onClick={() => setActivePreviewRef(item)}
                      className="rounded-lab border border-border bg-surface p-2 text-left hover:border-accent/60 transition-colors"
                    >
                      <img
                        src={item.src}
                        alt={item.title}
                        loading="lazy"
                        className={`h-28 w-full rounded ${item.bgClass}`}
                      />
                      <p className="mt-2 text-xs font-semibold text-foreground line-clamp-1">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted line-clamp-2">
                        {item.caption}
                      </p>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Chat Transcript */}
      <div className="instrument-panel flex flex-col rounded-panel overflow-hidden">
        <div className="max-h-[560px] min-h-[360px] overflow-y-auto p-4 sm:p-5 space-y-5">
          <AnimatePresence initial={false}>
            {chatHistory.map((msg) => {
              const isUser = msg.role === "user";

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                {!isUser && (
                  <div className="metalinspect-gradient-fill flex h-8 w-8 shrink-0 items-center justify-center rounded-lab border border-accent/40">
                    <Cpu className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`rounded-panel border px-4 py-3 text-sm ${
                    isUser
                      ? "metalinspect-gradient-fill max-w-[80%] border-[#7FA4A6]"
                      : "w-full max-w-[90%] border-border bg-elevated/90 text-foreground"
                  }`}
                >
                  {msg.error ? (
                    <div className="space-y-2">
                      <div className="flex items-start gap-2 text-xs text-status-escalate">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{msg.error}</span>
                      </div>
                      {msg.retryQuery && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => sendQuery(msg.retryQuery!)}
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>Retry Query</span>
                        </Button>
                      )}
                    </div>
                  ) : isUser ? (
                    <p className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed">
                      {msg.content}
                    </p>
                  ) : (
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2 border-b border-border/70 pb-1.5">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                          Metallurgical Assistant
                        </span>
                        <CopyButton value={msg.content} label="Copy" />
                      </div>
                      <div className="space-y-2.5 text-xs sm:text-[13.5px] leading-relaxed text-foreground [&_h3]:mt-3 [&_h3]:text-sm [&_h3]:font-bold [&_h3]:text-foreground [&_h4]:mt-2.5 [&_h4]:text-xs [&_h4]:font-bold [&_h4]:uppercase [&_h4]:tracking-wide [&_h4]:text-accent [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_code]:rounded [&_code]:border [&_code]:border-border [&_code]:bg-surface [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11px] [&_code]:text-accent [&_table]:w-full [&_table]:border-collapse [&_table]:my-2 [&_table]:text-xs [&_th]:border [&_th]:border-border [&_th]:bg-rail [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold [&_td]:border [&_td]:border-border [&_td]:bg-surface [&_td]:px-2.5 [&_td]:py-1.5">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                      {msg.citations && msg.citations.length > 0 && (
                        <PassageDrawer passages={msg.citations} />
                      )}
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lab border border-border bg-rail text-foreground">
                    <User className="h-4 w-4" />
                  </div>
                )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          {askMutation.isPending && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-3"
            >
              <div className="metalinspect-gradient-fill flex h-8 w-8 shrink-0 items-center justify-center rounded-lab border border-accent/40">
                <Cpu className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-2.5 rounded-panel border border-border bg-elevated px-4 py-3 text-xs text-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                <span>Retrieving passages and synthesizing response</span>
                <span className="inline-flex items-center gap-1">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                      transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.18 }}
                      className="h-1.5 w-1.5 rounded-full bg-accent"
                    />
                  ))}
                </span>
              </div>
            </motion.div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Multi-Line Chat Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery(inputText);
          }}
          className="border-t border-border bg-rail/80 p-3"
        >
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendQuery(inputText);
                }
              }}
              placeholder="Ask anything about surface defects, mechanisms, descaling, or this specimen... (Enter to send, Shift+Enter for newline)"
              className="w-full resize-none rounded-lab border border-border bg-surface px-3 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <Button
              type="submit"
              disabled={!inputText.trim() || askMutation.isPending}
              aria-label="Send inquiry"
              className="h-10 shrink-0 px-4"
            >
              <Send className="h-4 w-4" />
              <span>Send</span>
            </Button>
          </div>
        </form>
      </div>
      <Dialog
        open={activePreviewRef !== null}
        onOpenChange={(open) => {
          if (!open) setActivePreviewRef(null);
        }}
      >
        <DialogContent className="max-w-3xl">
          {activePreviewRef && (
            <>
              <DialogHeader>
                <DialogTitle>{activePreviewRef.title}</DialogTitle>
              </DialogHeader>
              <img
                src={activePreviewRef.src}
                alt={activePreviewRef.title}
                className="max-h-[65vh] w-full rounded-lab border border-border bg-surface object-contain p-2"
              />
              <p className="text-xs text-muted">{activePreviewRef.caption}</p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
