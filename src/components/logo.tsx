/**
 * File Burger logo: flat two-tone geometric layers — bun, lettuce, patty, base —
 * in crisp ink + signal vermilion. No gradients.
 */
export function BurgerMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="4 4 28 24"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {/* top bun */}
      <path
        d="M5 13C5 7.4 10.6 4 18 4s13 3.4 13 9v1.5a.5.5 0 0 1-.5.5H5.5a.5.5 0 0 1-.5-.5V13Z"
        fill="var(--accent)"
      />
      {/* sesame slots */}
      <rect x="11.5" y="8" width="2.4" height="1.2" rx="0.6" fill="var(--accent-foreground)" opacity="0.8" />
      <rect x="17" y="6.8" width="2.4" height="1.2" rx="0.6" fill="var(--accent-foreground)" opacity="0.8" />
      <rect x="22.2" y="8.6" width="2.4" height="1.2" rx="0.6" fill="var(--accent-foreground)" opacity="0.8" />
      {/* crisp divider layer */}
      <rect x="4" y="17.2" width="28" height="2" rx="1" fill="currentColor" opacity="0.35" />
      {/* patty */}
      <rect x="5.5" y="21.2" width="25" height="3" rx="1" fill="currentColor" />
      {/* bottom bun */}
      <path
        d="M5 26.2h26v.8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-.8Z"
        fill="var(--accent)"
      />
    </svg>
  );
}

/** Full wordmark: flat geometric mark + "File Burger". */
export function BurgerLogo({ className }: { className?: string }) {
  return (
    <span
      translate="no"
      className={`inline-flex items-center gap-2.5 ${className ?? ""}`}
    >
      <BurgerMark className="h-6 w-7 shrink-0 text-foreground" />
      <span className="font-display text-[17px] font-bold tracking-tight text-foreground">
        File Burger
      </span>
    </span>
  );
}
