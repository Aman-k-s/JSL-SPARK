import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
}

export function CopyButton({ value, label, className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Copied" : `Copy ${value}`}
      aria-label={copied ? "Copied to clipboard" : `Copy ${value}`}
      className={cn(
        "inline-flex items-center gap-1 rounded border border-border bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-muted hover:border-accent/50 hover:text-foreground transition-colors",
        className
      )}
    >
      {label ? <span>{label}</span> : null}
      {copied ? (
        <Check className="h-3 w-3 text-status-inspect" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
    </button>
  );
}
