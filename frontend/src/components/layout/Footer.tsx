import { APP_NAME, APP_TAGLINE, CREDIT_LINE } from "@/config/brand";

export function Footer() {
  return (
    <footer className="no-print border-t border-border bg-surface/80 px-4 py-2.5 text-[11px] text-muted lg:px-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <span className="font-medium text-foreground/80">
          {APP_NAME} | {APP_TAGLINE}
        </span>
        <span>{CREDIT_LINE}</span>
      </div>
    </footer>
  );
}
