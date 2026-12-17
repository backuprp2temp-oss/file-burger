"use client";

import { cn } from "@/lib/utils";

/**
 * Crisp progress bar driven by `value` (0..1). Solid accent fill, no shimmer.
 */
export function Progress({
  value,
  active = false,
  className,
  ariaLabel,
}: {
  value: number;
  active?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const percent = Math.round(clamped * 100);
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label={ariaLabel}
      data-active={active ? "true" : "false"}
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-sm bg-muted",
        className,
      )}
    >
      <div
        className="progress-fill h-full bg-accent"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
