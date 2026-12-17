"use client";

import { useState } from "react";
import { Check, HardDrive, KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileIcon } from "@/components/file-icon";
import { fileExtension, formatBytes } from "@/lib/format";
import { supportsFileSystemAccess } from "@/lib/files/sink";
import type { FileMeta } from "@/types/transfer";

/**
 * Receiver consent gate: ruled incoming manifest with explicit accept,
 * optional password verification, and Chromium direct-to-disk toggle.
 */
export function AcceptGate({
  files,
  requiresPassword,
  onVerify,
  onAccept,
  onDecline,
  connecting,
}: {
  files: FileMeta[];
  requiresPassword: boolean;
  onVerify: (password: string) => Promise<{ ok: boolean; error?: { message: string } }>;
  onAccept: (options: { saveToDisk: boolean }) => void;
  onDecline: () => void;
  connecting: boolean;
}) {
  const [password, setPassword] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveToDisk, setSaveToDisk] = useState(false);

  const totalSize = files.reduce((total, file) => total + file.size, 0);
  const canAccept = !requiresPassword || verified;
  const fsaAvailable = supportsFileSystemAccess();

  const handleVerify = async () => {
    if (!password || verifying) return;
    setVerifying(true);
    setError(null);
    const result = await onVerify(password);
    setVerifying(false);
    if (result.ok) {
      setVerified(true);
    } else {
      setError(result.error?.message ?? "That password doesn't match.");
    }
  };

  return (
    <section
      aria-label="Incoming transfer"
      className="rounded-md border border-border bg-card"
    >
      {/* Ticket stub header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5 text-xs sm:px-5">
        <span className="font-medium text-foreground">Incoming transfer</span>
        <span className="font-mono tabular-nums text-muted-foreground">
          {files.length > 0
            ? `${files.length} ${files.length === 1 ? "file" : "files"} · ${formatBytes(totalSize)}`
            : "DTLS encrypted"}
        </span>
      </div>

      <div className="p-4 sm:p-6">
        <h1 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
          {connecting
            ? "Connecting…"
            : requiresPassword && !verified
              ? "Password-protected transfer"
              : `Someone wants to send you ${files.length} ${
                  files.length === 1 ? "file" : "files"
                }`}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {connecting
            ? "Establishing a direct connection with the sender."
            : requiresPassword && !verified
              ? "Enter the password from the sender to unlock the file list."
              : `${formatBytes(totalSize)} total · nothing is transferred until you accept.`}
        </p>

        {files.length > 0 && (
          <ul
            className="mt-5 divide-y divide-border overflow-hidden rounded-md border border-border"
            aria-label="Files offered"
          >
            {files.map((file) => {
              const ext = fileExtension(file.name);
              return (
                <li
                  key={file.id}
                  className="flex items-center gap-3 px-3.5 py-2.5"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-border bg-muted">
                    <FileIcon name={file.name} />
                  </div>
                  <span
                    className="min-w-0 flex-1 truncate text-sm font-medium"
                    title={file.name}
                  >
                    {file.name}
                  </span>
                  <div className="flex shrink-0 items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
                    {ext && <span className="uppercase">{ext}</span>}
                    <span className="text-foreground">{formatBytes(file.size)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {requiresPassword && !verified && (
          <div className="mt-5 rounded-md border border-border bg-muted/40 p-4">
            <label
              htmlFor="receive-password"
              className="mb-2 flex items-center gap-1.5 text-xs font-medium text-foreground"
            >
              <KeyRound className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Password required
            </label>
            <div className="flex gap-2">
              <Input
                id="receive-password"
                name="receivePassword"
                type="text"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void handleVerify();
                }}
                placeholder="Enter sender password…"
                autoComplete="off"
                spellCheck={false}
                maxLength={128}
                className="font-mono"
              />
              <Button
                variant="secondary"
                onClick={() => void handleVerify()}
                loading={verifying}
                disabled={!password}
              >
                Unlock
              </Button>
            </div>
            {error && (
              <p className="mt-2 text-xs text-danger" role="alert">
                {error}
              </p>
            )}
          </div>
        )}

        {requiresPassword && verified && (
          <p className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-success">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Password verified
          </p>
        )}

        {fsaAvailable && (
          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-md border border-border bg-muted/40 p-3.5">
            <input
              type="checkbox"
              checked={saveToDisk}
              onChange={(event) => setSaveToDisk(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
            />
            <span className="text-xs leading-relaxed text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
                Save directly to disk
              </span>
              <br />
              Pick a folder when accepting — files stream straight to disk with
              no browser memory limit.
            </span>
          </label>
        )}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Button
            size="lg"
            className="flex-1"
            disabled={!canAccept}
            onClick={() => onAccept({ saveToDisk })}
          >
            Accept Transfer
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="flex-1"
            onClick={onDecline}
          >
            Decline
          </Button>
        </div>
      </div>

      <div className="ticket-rule flex items-start gap-2 bg-muted/30 px-4 py-3 text-xs leading-relaxed text-muted-foreground sm:px-6">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Files travel directly from the sender’s browser over an encrypted
          WebRTC channel. Scan received files before opening them — the password
          only gates access to this session.
        </span>
      </div>
    </section>
  );
}
