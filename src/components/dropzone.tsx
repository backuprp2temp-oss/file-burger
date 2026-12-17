"use client";

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { FolderPlus, Plus } from "lucide-react";
import { usePaste } from "@/hooks/use-paste";
import { cn } from "@/lib/utils";

export interface DropzoneProps {
  onFiles: (files: File[]) => void;
  /** hero: primary workbench dropzone; compact: "add more files" variant. */
  variant?: "hero" | "compact";
  title?: string;
  subtitle?: string;
  pasteEnabled?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Drag-and-drop + click-to-browse + clipboard paste.
 * Keyboard accessible: focusable button; Enter or Space opens the file picker.
 */
export function Dropzone({
  onFiles,
  variant = "hero",
  title,
  subtitle,
  pasteEnabled = true,
  disabled = false,
  className,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragActive, setDragActive] = useState(false);

  const isHero = variant === "hero";
  const heading = title ?? (isHero ? "Drop your files here" : "Add more files");
  const sub = subtitle ?? "or click to browse";

  const handleFiles = useCallback(
    (files: File[]) => {
      if (disabled || files.length === 0) return;
      onFiles(files);
    },
    [disabled, onFiles],
  );

  usePaste(handleFiles, pasteEnabled && !disabled);

  const onDragEnter = useCallback((event: DragEvent) => {
    event.preventDefault();
    dragDepth.current += 1;
    setDragActive(true);
  }, []);

  const onDragLeave = useCallback((event: DragEvent) => {
    event.preventDefault();
    dragDepth.current -= 1;
    if (dragDepth.current <= 0) {
      dragDepth.current = 0;
      setDragActive(false);
    }
  }, []);

  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
  }, []);

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault();
      dragDepth.current = 0;
      setDragActive(false);
      if (disabled) return;
      const files = Array.from(event.dataTransfer?.files ?? []);
      handleFiles(files);
    },
    [disabled, handleFiles],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        inputRef.current?.click();
      }
    },
    [disabled],
  );

  const icon = useMemo(
    () =>
      isHero ? (
        <FolderPlus
          className={cn(
            "h-6 w-6 text-accent transition-transform duration-150",
            dragActive && "-translate-y-0.5",
          )}
          aria-hidden="true"
        />
      ) : (
        <Plus className="h-4 w-4 text-accent" aria-hidden="true" />
      ),
    [isHero, dragActive],
  );

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={`${heading}. ${sub}. Opens the file picker.`}
      aria-disabled={disabled}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={onKeyDown}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
      data-active={dragActive}
      className={cn(
        "dropzone-border group flex cursor-pointer select-none flex-col items-center justify-center rounded-md text-center",
        isHero ? "min-h-56 gap-3 p-6 sm:min-h-64 sm:p-8" : "min-h-24 gap-1.5 p-4",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          handleFiles(files);
          event.target.value = "";
        }}
      />

      <div
        className={cn(
          "flex items-center justify-center rounded-md border border-border bg-muted",
          isHero ? "h-11 w-11" : "h-8 w-8",
        )}
      >
        {icon}
      </div>

      <div>
        <p
          className={cn(
            "font-display font-semibold tracking-tight text-foreground",
            isHero ? "text-lg sm:text-xl" : "text-sm",
          )}
        >
          {heading}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{sub}</p>
      </div>

      {isHero && pasteEnabled && (
        <p className="hidden text-xs text-muted-foreground sm:block">
          Or paste from clipboard with{" "}
          <kbd className="rounded-sm border border-border bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
            Ctrl
          </kbd>{" "}
          /{" "}
          <kbd className="rounded-sm border border-border bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
            Cmd+V
          </kbd>
        </p>
      )}
    </div>
  );
}
