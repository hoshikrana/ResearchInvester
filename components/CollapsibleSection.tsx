type CollapsibleSectionProps = {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
};

export function CollapsibleSection({ title, children, defaultOpen }: CollapsibleSectionProps) {
  return (
    <details
      open={defaultOpen}
      className="group rounded-xl border border-white/10 bg-panel/40 backdrop-blur-sm p-4 transition-all duration-300 open:border-teal-500/25 open:shadow-lg open:shadow-teal-950/5"
    >
      <summary className="flex cursor-pointer items-center justify-between list-none text-sm font-semibold text-ink select-none [&::-webkit-details-marker]:hidden">
        <span className="tracking-wide">{title}</span>
        <svg
          className="h-4 w-4 stroke-teal-400/90 transition-transform duration-300 group-open:rotate-180"
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="2.5"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </summary>
      <div className="mt-4 border-t border-white/5 pt-4 text-sm leading-relaxed text-muted/90">
        {children}
      </div>
    </details>
  );
}
