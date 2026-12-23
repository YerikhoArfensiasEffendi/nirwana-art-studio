import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const fileQueues = new Map<string, Promise<unknown>>();

/**
 * Serializes async read-modify-write operations on the same JSON file path
 * within a Node.js process to prevent lost updates from concurrent requests.
 */
export async function withFileLock<T>(
  filePath: string,
  operation: () => Promise<T>
): Promise<T> {
  const normalized = path.resolve(filePath);
  const previous = fileQueues.get(normalized) ?? Promise.resolve();

  let releaseCurrent!: () => void;
  const currentGate = new Promise<void>((resolve) => {
    releaseCurrent = resolve;
  });

  const queuedTail = previous.catch(() => undefined).then(() => currentGate);
  fileQueues.set(normalized, queuedTail);

  await previous.catch(() => undefined);
  try {
    return await operation();
  } finally {
    releaseCurrent();
    if (fileQueues.get(normalized) === queuedTail) {
      fileQueues.delete(normalized);
    }
  }
}

/**
 * Atomically writes UTF-8 JSON to disk via temp file + rename so partial writes
 * never corrupt the target data file.
 */
export async function writeJsonAtomic(filePath: string, data: unknown): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });

  const suffix = `${process.pid}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
  const tempPath = `${filePath}.${suffix}.tmp`;
  const payload = JSON.stringify(data, null, 2);

  try {
    await fs.writeFile(tempPath, payload, { encoding: "utf8", mode: 0o600 });
    await fs.rename(tempPath, filePath);
  } catch (error) {
    await fs.rm(tempPath, { force: true }).catch(() => undefined);
    throw error;
  }
}

export function isEnoentError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "ENOENT"
  );
}
