"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { Dropzone } from "@/components/dropzone";
import { FileQueue } from "@/components/file-queue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/error-state";
import { useSenderCreation, clearQueue } from "@/features/sender/use-sender";
import {
  addSelectedFiles,
  removeSelectedFile,
  getSelectedFiles,
  type SelectedFile,
} from "@/lib/files/client-store";
import { formatBytes } from "@/lib/format";

export default function SendPage() {
  const router = useRouter();
  const [files, setFiles] = useState<SelectedFile[]>(() => getSelectedFiles());
  const [passwordEnabled, setPasswordEnabled] = useState(false);
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);

  const { state, createTransfer } = useSenderCreation();

  const totalSize = useMemo(
    () => files.reduce((total, file) => total + file.size, 0),
    [files],
  );

  const handleFiles = useCallback((incoming: File[]) => {
    setFiles(addSelectedFiles(incoming));
  }, []);

  const handleRemove = useCallback((id: string) => {
    setFiles(removeSelectedFile(id));
  }, []);

  const handleClearAll = useCallback(() => {
    clearQueue();
    setFiles([]);
  }, []);

  const handleCreate = useCallback(async () => {
    if (files.length === 0 || creating) return;
    setCreating(true);
    const activePassword =
      passwordEnabled && password.length > 0 ? password : null;
    const result = await createTransfer(activePassword);
    if (result) {
      clearQueue();
      router.push(`/send/${result.roomId}`);
    } else {
      setCreating(false);
    }
  }, [files.length, creating, passwordEnabled, password, createTransfer, router]);

  const creationError = state.phase === "failed" ? state.error : null;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
      <header className="mb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Send files
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Files stay on your device until a recipient accepts the transfer.
        </p>
      </header>

      {creationError && (
        <div className="mb-6">
          <ErrorState error={creationError} title="Couldn’t create the transfer" />
        </div>
      )}

      <div className="rounded-md border border-border bg-card">
        {/* Ticket stub header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5 text-xs text-muted-foreground sm:px-5">
          <span className="font-medium text-foreground">Transfer manifest</span>
          <div className="flex items-center gap-3">
            <span aria-live="polite" className="font-mono tabular-nums">
              {files.length === 0
                ? "No files selected"
                : `${files.length} ${files.length === 1 ? "file" : "files"} · ${formatBytes(totalSize)}`}
            </span>
            {files.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="font-medium text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-danger"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* File selection & queue */}
        <section aria-label="File selection" className="space-y-3 p-4 sm:p-5">
          <FileQueue files={files} onRemove={handleRemove} />
          <Dropzone
            onFiles={handleFiles}
            variant={files.length > 0 ? "compact" : "hero"}
          />
        </section>

        {/* Password protection */}
        <section
          aria-label="Transfer options"
          className="ticket-rule p-4 sm:p-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-accent" aria-hidden="true" />
                <p className="text-sm font-semibold">Require password</p>
              </div>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                The recipient must enter this password before accepting. Only a
                locally derived PBKDF2 verifier reaches the signaling server.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={passwordEnabled}
              aria-label="Require password"
              onClick={() => setPasswordEnabled((value) => !value)}
              className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
                passwordEnabled
                  ? "border-accent bg-accent"
                  : "border-border bg-muted"
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-card transition-[left] duration-150 ${
                  passwordEnabled ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>
          </div>

          {passwordEnabled && (
            <div className="mt-4">
              <label
                htmlFor="transfer-password"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Password
              </label>
              <Input
                id="transfer-password"
                name="transferPassword"
                type="text"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="extra-fries-42…"
                autoComplete="off"
                spellCheck={false}
                maxLength={128}
                className="font-mono"
              />
            </div>
          )}
        </section>

        {/* Action footer */}
        <div className="ticket-rule flex flex-col-reverse items-stretch gap-3 bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Link expires automatically. Keep this tab open until transfer finishes.
          </p>
          <Button
            size="lg"
            onClick={handleCreate}
            loading={creating}
            disabled={files.length === 0}
            className="shrink-0"
          >
            Create transfer
          </Button>
        </div>
      </div>
    </div>
  );
}
