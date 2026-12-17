import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          "h-10 w-full rounded-md border border-border bg-input px-3 text-sm text-foreground",
          "placeholder:text-muted-foreground/75",
          "transition-[border-color] duration-150 focus:border-accent",
          className,
        )}
        {...props}
      />
    );
  },
);
