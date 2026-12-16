/**
 * Stress and edge-case integration tests covering:
 *  - protocol decoding with combined proof + resume
 *  - room store expiry / sweep / ensurePeer validation
 *  - multi-file rapid succession with async slow sinks (IDB/FSA simulation)
 *  - zero-byte files (alone and mixed)
 *  - password-protected transfer with connection drop & resume
 *  - high file-count & concurrent multi-receiver stress
 */

import { describe, expect, it, vi } from "vitest";
import { createChannelPair } from "@/lib/webrtc/channel";
import { decodeControl, encodeControl } from "@/lib/webrtc/protocol";
import { SenderSession, type SenderSessionSnapshot } from "@/lib/webrtc/sender-session";
import {
  ReceiverTransfer,
  type ReceiverState,
  type ReceiverTransferSnapshot,
} from "@/lib/webrtc/receiver-transfer";
import { createInMemoryRoomStore } from "@/lib/signaling/store";

function makeFile(name: string, size: number, seed = 7): File {
  const data = new Uint8Array(size);
  for (let i = 0; i < size; i += 1) data[i] = (i * seed + 3) & 0xff;
  return new File([data], name, { type: "application/octet-stream" });
}

describe("protocol edge cases", () => {
  it("preserves both proof and resume in accept messages", () => {
    const encoded = encodeControl({
      t: "accept",
      files: ["f1", "f2"],
      proof: "a".repeat(64),
      resume: { fileId: "f1", offset: 16384 },
    });
    const decoded = decodeControl(encoded);
    expect(decoded).toEqual({
      t: "accept",
      files: ["f1", "f2"],
      proof: "a".repeat(64),
      resume: { fileId: "f1", offset: 16384 },
    });
  });
});

describe("room store edge cases", () => {
  it("refuses ensurePeer for non-existent or expired rooms", async () => {
    const store = createInMemoryRoomStore();
    const missing = await store.ensurePeer({
      roomId: "MISSING12345",
      peerId: "aaaaaaaaaaaaaaaa",
      role: "receiver",
      transport: "ws",
    });
    expect(missing).toBeNull();

    await store.createRoom({
      id: "EXPIRED12345",
      ownerKey: "owner-1",
      files: [{ id: "f1", name: "a.txt", size: 10, type: "text/plain" }],
      password: null,
      ttlMs: 50,
    });
    await new Promise((r) => setTimeout(r, 70));
    const expired = await store.ensurePeer({
      roomId: "EXPIRED12345",
      peerId: "bbbbbbbbbbbbbbbb",
      role: "receiver",
      transport: "ws",
    });
    expect(expired).toBeNull();
  });

  it("keeps active peers alive across sweep() when touched or consuming signals", async () => {
    const store = createInMemoryRoomStore();
    await store.createRoom({
      id: "ACTIVE123456",
      ownerKey: "owner-1",
      files: [{ id: "f1", name: "a.txt", size: 10, type: "text/plain" }],
      password: null,
      ttlMs: 60 * 60 * 1000,
    });
    const sender = await store.ensurePeer({
      roomId: "ACTIVE123456",
      peerId: "aaaaaaaaaaaaaaaa",
      role: "sender",
      transport: "ws",
    });
    const idle = await store.ensurePeer({
      roomId: "ACTIVE123456",
      peerId: "bbbbbbbbbbbbbbbb",
      role: "receiver",
      transport: "http",
    });
    expect(sender).not.toBeNull();
    expect(idle).not.toBeNull();

    // Advance perceived time by 3 minutes, but touch sender right before sweep
    const realNow = Date.now;
    const future = realNow() + 3 * 60 * 1000;
    Date.now = () => future;
    try {
      await store.touchPeer("ACTIVE123456", "aaaaaaaaaaaaaaaa");
      await store.sweep(future);
      expect(await store.getPeer("ACTIVE123456", "aaaaaaaaaaaaaaaa")).not.toBeNull();
      expect(await store.getPeer("ACTIVE123456", "bbbbbbbbbbbbbbbb")).toBeNull();
    } finally {
      Date.now = realNow;
    }
  });
});

describe("transfer protocol stress & edge cases", () => {
  it("handles zero-byte files alone and mixed with non-empty files", async () => {
    const empty = makeFile("empty.txt", 0);
    const nonEmpty = makeFile("data.bin", 32_768);
    const fileMap = new Map([
      ["f0", empty],
      ["f1", nonEmpty],
    ]);
    const files = [
      { id: "f0", name: "empty.txt", size: 0, type: "text/plain", hash: null },
      { id: "f1", name: "data.bin", size: nonEmpty.size, type: "application/octet-stream", hash: null },
    ];

    const [chanA, chanB] = createChannelPair({ latencyMs: 1 });
    let senderDone: SenderSessionSnapshot | null = null;
    let receiverDone: { snapshot: ReceiverTransferSnapshot; terminal: ReceiverState } | null = null;

    const sender = new SenderSession({
      peerId: "r1",
      files,
      getFile: (id) => fileMap.get(id),
      passwordVerifier: null,
      onSnapshot: () => undefined,
      onFinished: (s) => {
        senderDone = s;
      },
    });
    const receiver = new ReceiverTransfer({
      directoryHandle: null,
      passwordProof: null,
      onSnapshot: () => undefined,
      onFinished: (snapshot, terminal) => {
        receiverDone = { snapshot, terminal };
      },
    });

    sender.attach(chanA);
    receiver.attach(chanB);

    await vi.waitFor(() => expect(receiver.snapshot.state).toBe("awaiting-accept"));
    await receiver.accept(["f0", "f1"]);

    await vi.waitFor(
      () => {
        expect(receiverDone).not.toBeNull();
        expect(senderDone).not.toBeNull();
      },
      { timeout: 10_000 },
    );

    expect(receiverDone!.terminal).toBe("completed");
    expect(receiverDone!.snapshot.results["f0"]!.blob!.size).toBe(0);
    expect(
      new Uint8Array(await receiverDone!.snapshot.results["f1"]!.blob!.arrayBuffer()),
    ).toEqual(new Uint8Array(await nonEmpty.arrayBuffer()));
  });

  it("completes multi-file transfers even when sink writes are async (slow IDB/FSA)", async () => {
    // Simulate IndexedDB / FSA async delay on chunk writes by delaying microtasks/timers
    // Note: we simulate this via ReceiverTransfer + a mock FileSystemDirectoryHandle
    // or by testing multiple files rapidly where file-end overlaps next file-start.
    const filesList = [
      makeFile("tiny-first.bin", 16_384, 1),
      ...Array.from({ length: 6 }, (_, i) =>
        makeFile(`file-${i}.bin`, 120_000 + i * 777, i + 2),
      ),
    ];
    const fileMap = new Map(filesList.map((f, i) => [`f${i}`, f]));
    const files = filesList.map((f, i) => ({
      id: `f${i}`,
      name: f.name,
      size: f.size,
      type: f.type,
      hash: null,
    }));

    // Mock a Chromium FileSystemDirectoryHandle with async write/close delays
    const writtenFiles = new Map<string, Uint8Array>();
    const fakeDirHandle = {
      kind: "directory",
      name: "downloads",
      async getFileHandle(name: string) {
        const chunks: Uint8Array[] = [];
        return {
          kind: "file",
          name,
          async createWritable() {
            return {
              async write(data: ArrayBuffer) {
                await new Promise((r) => setTimeout(r, 3));
                chunks.push(new Uint8Array(data));
              },
              async close() {
                await new Promise((r) => setTimeout(r, 5));
                const total = chunks.reduce((n, c) => n + c.byteLength, 0);
                const out = new Uint8Array(total);
                let off = 0;
                for (const c of chunks) {
                  out.set(c, off);
                  off += c.byteLength;
                }
                writtenFiles.set(name, out);
              },
              async abort() {
                chunks.length = 0;
              },
            };
          },
        };
      },
    } as unknown as FileSystemDirectoryHandle;

    // Temporarily pretend window.showDirectoryPicker exists so chooseSinkKind selects "fsa"
    const origWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window: unknown }).window = { showDirectoryPicker: () => {} };

    try {
      const [chanA, chanB] = createChannelPair({ latencyMs: 0 });
      let senderDone: string | null = null;
      let receiverDone: ReceiverState | null = null;

      const sender = new SenderSession({
        peerId: "r-fsa",
        files,
        getFile: (id) => fileMap.get(id),
        passwordVerifier: null,
        onSnapshot: () => undefined,
        onFinished: (_, terminal) => {
          senderDone = terminal;
        },
      });
      const receiver = new ReceiverTransfer({
        directoryHandle: fakeDirHandle,
        passwordProof: null,
        onSnapshot: () => undefined,
        onFinished: (_, terminal) => {
          receiverDone = terminal;
        },
      });

      sender.attach(chanA);
      receiver.attach(chanB);

      await vi.waitFor(() => expect(receiver.snapshot.state).toBe("awaiting-accept"));
      await receiver.accept(files.map((f) => f.id));

      await vi.waitFor(
        () => {
          expect(receiverDone).not.toBeNull();
          expect(senderDone).not.toBeNull();
        },
        { timeout: 15_000 },
      );

      expect(receiverDone).toBe("completed");
      expect(senderDone).toBe("completed");
      for (const f of filesList) {
        const received = writtenFiles.get(f.name);
        expect(received).toBeDefined();
        expect(received).toEqual(new Uint8Array(await f.arrayBuffer()));
      }
    } finally {
      if (origWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window: unknown }).window = origWindow;
      }
    }
  }, 20_000);

  it("resumes a password-protected transfer after a dropped connection", async () => {
    const file = makeFile("protected-resume.bin", 600_000);
    const fileMap = new Map([["f1", file]]);
    const files = [{ id: "f1", name: file.name, size: file.size, type: file.type, hash: null }];
    const verifier = "f".repeat(64);

    const [chanA, chanB] = createChannelPair({ latencyMs: 2 });
    let receiverFinished: { snapshot: ReceiverTransferSnapshot; terminal: ReceiverState } | null = null;
    let senderFinished: string | null = null;

    const sender = new SenderSession({
      peerId: "r1",
      files,
      getFile: (id) => fileMap.get(id),
      passwordVerifier: verifier,
      onSnapshot: () => undefined,
      onFinished: (_, terminal) => {
        senderFinished = terminal;
      },
    });
    const receiver = new ReceiverTransfer({
      directoryHandle: null,
      passwordProof: verifier,
      onSnapshot: () => undefined,
      onFinished: (snapshot, terminal) => {
        receiverFinished = { snapshot, terminal };
      },
    });

    sender.attach(chanA);
    receiver.attach(chanB);

    await vi.waitFor(() => expect(receiver.snapshot.state).toBe("awaiting-accept"));
    await receiver.accept(["f1"]);
    await vi.waitFor(() => expect(receiver.snapshot.files[0]!.receivedBytes).toBeGreaterThan(0), {
      timeout: 10_000,
    });

    chanA.drop();
    chanB.drop();

    const [newA, newB] = createChannelPair({ latencyMs: 2 });
    sender.attach(newA);
    receiver.attach(newB);

    await vi.waitFor(
      () => {
        expect(receiverFinished).not.toBeNull();
        expect(senderFinished).not.toBeNull();
      },
      { timeout: 15_000 },
    );

    expect(receiverFinished!.terminal).toBe("completed");
    expect(senderFinished).toBe("completed");
    expect(
      new Uint8Array(await receiverFinished!.snapshot.results["f1"]!.blob!.arrayBuffer()),
    ).toEqual(new Uint8Array(await file.arrayBuffer()));
  });

  it("handles 8 concurrent receivers with mixed completions, cancellations, and reconnects", async () => {
    const file1 = makeFile("shared-a.bin", 250_000, 3);
    const file2 = makeFile("shared-b.bin", 120_000, 11);
    const fileMap = new Map([
      ["f1", file1],
      ["f2", file2],
    ]);
    const files = [
      { id: "f1", name: file1.name, size: file1.size, type: file1.type, hash: null },
      { id: "f2", name: file2.name, size: file2.size, type: file2.type, hash: null },
    ];

    const results: Array<{
      id: number;
      senderTerminal: string | null;
      receiverTerminal: ReceiverState | null;
      receiver: ReceiverTransfer;
      sender: SenderSession;
      chanA: ReturnType<typeof createChannelPair>[0];
      chanB: ReturnType<typeof createChannelPair>[1];
      snapshot: ReceiverTransferSnapshot | null;
    }> = [];

    for (let i = 0; i < 8; i += 1) {
      const [chanA, chanB] = createChannelPair({ latencyMs: (i % 3) + 1 });
      const entry = {
        id: i,
        senderTerminal: null as string | null,
        receiverTerminal: null as ReceiverState | null,
        receiver: null as unknown as ReceiverTransfer,
        sender: null as unknown as SenderSession,
        chanA,
        chanB,
        snapshot: null as ReceiverTransferSnapshot | null,
      };
      entry.sender = new SenderSession({
        peerId: `peer-${i}`,
        files,
        getFile: (id) => fileMap.get(id),
        passwordVerifier: null,
        highWaterMark: 32 * 1024,
        lowWaterMark: 8 * 1024,
        onSnapshot: () => undefined,
        onFinished: (_, terminal) => {
          entry.senderTerminal = terminal;
        },
      });
      entry.receiver = new ReceiverTransfer({
        directoryHandle: null,
        passwordProof: null,
        onSnapshot: () => undefined,
        onFinished: (snapshot, terminal) => {
          entry.snapshot = snapshot;
          entry.receiverTerminal = terminal;
        },
        onConnectionLost: i === 2 ? () => undefined : undefined,
      });
      entry.sender.attach(chanA);
      entry.receiver.attach(chanB);
      results.push(entry);
    }

    await vi.waitFor(() =>
      expect(results.every((r) => r.receiver.snapshot.state === "awaiting-accept")).toBe(true),
    );

    await Promise.all(results.map((r) => r.receiver.accept(["f1", "f2"])));

    // Cancel peer 0 and peer 1 mid-transfer
    await vi.waitFor(() =>
      expect(results[0]!.receiver.snapshot.totalReceivedBytes).toBeGreaterThan(0),
    );
    results[0]!.receiver.cancel();
    results[1]!.sender.cancel();

    // Drop and reconnect peer 2
    await vi.waitFor(() =>
      expect(results[2]!.receiver.snapshot.totalReceivedBytes).toBeGreaterThan(0),
    );
    results[2]!.chanA.drop();
    results[2]!.chanB.drop();
    results[2]!.senderTerminal = null;
    const [newA, newB] = createChannelPair({ latencyMs: 1 });
    results[2]!.sender.attach(newA);
    results[2]!.receiver.attach(newB);

    await vi.waitFor(
      () => {
        expect(results.every((r) => r.receiverTerminal !== null && r.senderTerminal !== null)).toBe(
          true,
        );
      },
      { timeout: 15_000 },
    );

    expect(results[0]!.receiverTerminal).toBe("cancelled");
    expect(results[0]!.senderTerminal).toBe("cancelled");
    expect(results[1]!.receiverTerminal).toBe("cancelled");
    expect(results[1]!.senderTerminal).toBe("cancelled");

    const expected1 = new Uint8Array(await file1.arrayBuffer());
    const expected2 = new Uint8Array(await file2.arrayBuffer());
    for (let i = 2; i < 8; i += 1) {
      expect(results[i]!.receiverTerminal).toBe("completed");
      expect(results[i]!.senderTerminal).toBe("completed");
      expect(
        new Uint8Array(await results[i]!.snapshot!.results["f1"]!.blob!.arrayBuffer()),
      ).toEqual(expected1);
      expect(
        new Uint8Array(await results[i]!.snapshot!.results["f2"]!.blob!.arrayBuffer()),
      ).toEqual(expected2);
    }
  }, 20_000);

  it("synchronizes sender-initiated pause and resume to the receiver", async () => {
    const file = makeFile("sync-pause.bin", 600_000);
    const fileMap = new Map([["f1", file]]);
    const files = [{ id: "f1", name: file.name, size: file.size, type: file.type, hash: null }];

    const [chanA, chanB] = createChannelPair({ latencyMs: 15 });
    let receiverFinished: ReceiverState | null = null;
    const sender = new SenderSession({
      peerId: "r1",
      files,
      getFile: (id) => fileMap.get(id),
      passwordVerifier: null,
      highWaterMark: 32 * 1024,
      lowWaterMark: 8 * 1024,
      onSnapshot: () => undefined,
      onFinished: () => undefined,
    });
    const receiver = new ReceiverTransfer({
      directoryHandle: null,
      passwordProof: null,
      onSnapshot: () => undefined,
      onFinished: (_, terminal) => {
        receiverFinished = terminal;
      },
    });
    sender.attach(chanA);
    receiver.attach(chanB);

    await vi.waitFor(() => expect(receiver.snapshot.state).toBe("awaiting-accept"));
    await receiver.accept(["f1"]);
    await vi.waitFor(() => expect(receiver.snapshot.state).toBe("transferring"));

    sender.pause();
    await vi.waitFor(() => expect(receiver.snapshot.state).toBe("paused"), { timeout: 5_000 });

    sender.resume();
    await vi.waitFor(() => expect(receiver.snapshot.state).toBe("transferring"), { timeout: 5_000 });
    await vi.waitFor(() => expect(receiverFinished).toBe("completed"), { timeout: 15_000 });
  });
});
