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
 * Node-compatible APIs are available in Node and Bun only. Deno and browsers
 * use console transports unless the consumer supplies a compatible transport.
 */
const SUPPORTS_NODE_APIS = CURRENT_RUNTIME === "node" || CURRENT_RUNTIME === "bun";

/**
 * Returns true if the current runtime supports this package's Node fs transport.
 */
export const SUPPORTS_FILE_IO = SUPPORTS_NODE_APIS;

/**
 * Returns true if the current runtime supports Node process signals.
 */
export const SUPPORTS_PROCESS_SIGNALS = SUPPORTS_NODE_APIS;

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
