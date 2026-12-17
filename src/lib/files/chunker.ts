/**
 * Chunked file reading with adaptive chunk sizes.
 *
 * Chunks start small (safe in every browser) and grow while the data channel
 * keeps up, capped at a conservative maximum. Only one small slice is in
 * memory at a time — never the whole file.
 */

import { TRANSFER } from "@/lib/config";

export interface Chunk {
  /** Byte offset of this chunk within the file. */
  offset: number;
  data: ArrayBuffer;
}

export interface ReadChunkOptions {
  chunkSize?: number;
  maxChunkSize?: number;
  onChunkSizeChange?: (chunkSize: number) => void;
}

/**
 * Async generator over a file's chunks with read-ahead blocking and adaptive sizing.
 *
 * Reads a bounded block (`TRANSFER.readBlockSize`) from the Blob per File-IPC
 * call and yields `chunkSize` ArrayBuffer slices synchronously from it, keeping
 * memory bounded while avoiding thousands of per-chunk Blob IPC round-trips.
 */
export async function* readChunks(
  file: Blob,
  options: ReadChunkOptions = {},
): AsyncGenerator<Chunk> {
  const maxChunkSize = Math.min(
    options.maxChunkSize ?? TRANSFER.maxChunkSize,
    TRANSFER.maxChunkSize,
  );
  let chunkSize = Math.min(
    options.chunkSize ?? TRANSFER.minChunkSize,
    maxChunkSize,
  );
  let chunksAtSize = 0;

  let blockOffset = 0;
  while (blockOffset < file.size) {
    const blockEnd = Math.min(blockOffset + TRANSFER.readBlockSize, file.size);
    const block = await file.slice(blockOffset, blockEnd).arrayBuffer();
    if (block.byteLength === 0) break;

    let pos = 0;
    while (pos < block.byteLength) {
      const end = Math.min(pos + chunkSize, block.byteLength);
      const data = block.slice(pos, end);
      yield { offset: blockOffset + pos, data };
      pos = end;

      // Adaptive sizing: grow chunk size once the channel keeps up.
      chunksAtSize += 1;
      if (
        chunksAtSize >= 16 &&
        chunkSize < maxChunkSize &&
        options.onChunkSizeChange
      ) {
        chunkSize = Math.min(maxChunkSize, chunkSize * 2);
        chunksAtSize = 0;
        options.onChunkSizeChange(chunkSize);
      }
    }

    blockOffset += block.byteLength;
  }
}
