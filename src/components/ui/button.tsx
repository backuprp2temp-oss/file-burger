"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-foreground hover:bg-accent-strong active:translate-y-px disabled:bg-muted disabled:text-muted-foreground",
  secondary:
    "bg-muted text-foreground hover:bg-border/80 active:translate-y-px disabled:opacity-50",
  ghost:
    "text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50",
  danger:
    "bg-danger text-white hover:opacity-90 active:translate-y-px disabled:opacity-50",
  outline:
    "border border-border bg-card text-foreground hover:bg-muted active:translate-y-px disabled:opacity-50",
};

const sizes: Record<Size, string> = {
  sm: "h-9 gap-1.5 rounded-md px-3 text-sm font-medium",
  md: "h-10 gap-2 rounded-md px-4 text-sm font-medium",
  lg: "h-11 gap-2 rounded-md px-5 text-sm font-semibold sm:text-base",
  icon: "h-9 w-9 rounded-md",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    { className, variant = "primary", size = "md", loading, children, disabled, ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex select-none items-center justify-center whitespace-nowrap",
          "transition-[background-color,border-color,color,transform] duration-150",
          "disabled:pointer-events-none",
          variants[variant],
          sizes[size],
          className,
        )}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : null}
        {children}
      </button>
    );
  },
);
