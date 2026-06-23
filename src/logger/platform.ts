/**
 * Supported runtime environments.
 */
export type Runtime = "bun" | "node" | "deno" | "browser";

/**
 * Detects the current runtime at module load time.
 */
export const CURRENT_RUNTIME: Runtime = (() => {
  if (typeof Bun !== "undefined") return "bun";
  if (typeof Deno !== "undefined") return "deno";
  if (typeof process !== "undefined" && process.versions?.node) return "node";
  return "browser";
})();

/**
 * Returns true if the current runtime supports file I/O (fs, streams).
 */
export const SUPPORTS_FILE_IO = CURRENT_RUNTIME !== "browser";

/**
 * Returns true if the current runtime supports process signals (SIGINT, etc.).
 */
export const SUPPORTS_PROCESS_SIGNALS = CURRENT_RUNTIME !== "browser";

/**
 * Returns true if the current runtime supports Error.stack traces via callsites.
 */
export const SUPPORTS_CALLSITES = CURRENT_RUNTIME !== "browser";

/**
 * Safe process.env access (guarded for browser).
 */
export function getEnv(key: string): string | undefined {
  try {
    return process.env[key] as string | undefined;
  } catch {
    return undefined;
  }
}

/**
 * Safe NODE_ENV check.
 */
export function isDevelopment(): boolean {
  return getEnv("NODE_ENV") !== "production";
}
