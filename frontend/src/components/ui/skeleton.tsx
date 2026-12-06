import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lab bg-elevated/80 border border-border/50",
        className
      )}
    />
  );
}
