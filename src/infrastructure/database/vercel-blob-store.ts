import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  get,
  put
} from "@vercel/blob";

export interface BlobJsonSnapshot<T> {
  readonly data: T;
  readonly etag: string;
}

export interface BlobReadOptions {
  readonly bypassCache?: boolean;
}

export interface BlobJsonStoreAdapter<T> {
  read(options?: BlobReadOptions): Promise<BlobJsonSnapshot<T> | null>;
  write(data: T, expectedEtag?: string): Promise<void>;
}

const BLOB_READ_CACHE_TTL_MS = 15_000;

interface CachedBlobEntry {
  readonly data: unknown;
  readonly etag: string;
  readonly expiresAt: number;
}

const blobReadCache = new Map<string, CachedBlobEntry>();

export function clearBlobReadCache(pathname?: string): void {
  if (pathname) {
    blobReadCache.delete(pathname);
  } else {
    blobReadCache.clear();
  }
}

const blobQueues = new Map<string, Promise<unknown>>();

async function withBlobQueue<T>(key: string, task: () => Promise<T>): Promise<T> {
  const previous = blobQueues.get(key) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = previous.catch(() => undefined).then(() => gate);
  blobQueues.set(key, tail);

  await previous.catch(() => undefined);
  try {
    return await task();
  } finally {
    release();
    if (blobQueues.get(key) === tail) {
      blobQueues.delete(key);
    }
  }
}

function isBlobNotFound(error: unknown): boolean {
  if (error instanceof BlobNotFoundError) return true;
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: string }).name === "BlobNotFoundError"
  );
}

export function isBlobPreconditionError(error: unknown): boolean {
  if (error instanceof BlobPreconditionFailedError) return true;
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: string }).name === "BlobPreconditionFailedError"
  );
}

export function createVercelBlobJsonAdapter<T>(
  pathname: string,
  token?: string
): BlobJsonStoreAdapter<T> {
  const resolvedToken = token?.trim() || process.env.BLOB_READ_WRITE_TOKEN?.trim() || undefined;

  return {
    async read(options?: BlobReadOptions): Promise<BlobJsonSnapshot<T> | null> {
      const now = Date.now();
      if (!options?.bypassCache) {
        const cached = blobReadCache.get(pathname);
        if (cached && cached.expiresAt > now) {
          return {
            data: structuredClone(cached.data) as T,
            etag: cached.etag
          };
        }
      }

      try {
        const result = await get(pathname, {
          access: "private",
          useCache: false,
          token: resolvedToken
        });
        if (!result || result.statusCode !== 200 || !result.stream) {
          blobReadCache.delete(pathname);
          return null;
        }
        const text = await new Response(result.stream).text();
        const parsed = JSON.parse(text) as T;
        blobReadCache.set(pathname, {
          data: structuredClone(parsed),
          etag: result.blob.etag,
          expiresAt: Date.now() + BLOB_READ_CACHE_TTL_MS
        });
        return {
          data: parsed,
          etag: result.blob.etag
        };
      } catch (error) {
        if (isBlobNotFound(error)) {
          blobReadCache.delete(pathname);
          return null;
        }
        throw error;
      }
    },

    async write(data: T): Promise<void> {
      const payload = JSON.stringify(data, null, 2);
      try {
        const putResult = await put(pathname, payload, {
          access: "private",
          addRandomSuffix: false,
          allowOverwrite: true,
          contentType: "application/json",
          cacheControlMaxAge: 0,
          token: resolvedToken
        });
        blobReadCache.set(pathname, {
          data: structuredClone(data),
          etag: putResult.etag,
          expiresAt: Date.now() + BLOB_READ_CACHE_TTL_MS
        });
      } catch (error) {
        blobReadCache.delete(pathname);
        throw error;
      }
    }
  };
}

export interface MutateBlobOptions<T> {
  readonly queueKey: string;
  readonly initialFactory: () => T;
  readonly maxRetries?: number;
}

/**
 * Reads the latest JSON state from Vercel Blob and writes back with optimistic
 * concurrency control (ETag `ifMatch`), retrying automatically on cross-instance
 * conflicts so concurrent serverless requests never lose updates.
 */
export async function mutateBlobJson<T, R>(
  adapter: BlobJsonStoreAdapter<T>,
  options: MutateBlobOptions<T>,
  mutator: (current: T) => { readonly next: T; readonly result: R; readonly changed: boolean }
): Promise<R> {
  const maxRetries = options.maxRetries ?? 5;

  return withBlobQueue(options.queueKey, async () => {
    for (let attempt = 0; attempt < maxRetries; attempt += 1) {
      // Always bypass read cache before mutating so concurrent writes never use stale snapshots
      const snapshot = await adapter.read({ bypassCache: true });
      const current = snapshot ? snapshot.data : options.initialFactory();
      const { next, result, changed } = mutator(current);

      if (!changed) {
        return result;
      }

      try {
        await adapter.write(next, snapshot?.etag);
        return result;
      } catch (error) {
        if (!isBlobPreconditionError(error) || attempt === maxRetries - 1) {
          throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, 30 + attempt * 25));
      }
    }

    throw new Error("Gagal menyimpan perubahan ke Vercel Blob setelah beberapa percobaan.");
  });
}

export async function readOrSeedBlobJson<T>(
  adapter: BlobJsonStoreAdapter<T>,
  options: {
    readonly queueKey: string;
    readonly seedFactory?: () => T;
    readonly defaultEmpty: () => T;
  }
): Promise<T> {
  const snapshot = await adapter.read();
  if (snapshot) {
    return snapshot.data;
  }

  if (!options.seedFactory) {
    return options.defaultEmpty();
  }

  return withBlobQueue(options.queueKey, async () => {
    const doubleCheck = await adapter.read();
    if (doubleCheck) {
      return doubleCheck.data;
    }

    const seeded = options.seedFactory!();
    try {
      await adapter.write(seeded);
    } catch (error) {
      if (isBlobPreconditionError(error)) {
        const latest = await adapter.read();
        if (latest) return latest.data;
      }
      // Return seed even if initial write raced or failed transiently
    }
    return seeded;
  });
}
