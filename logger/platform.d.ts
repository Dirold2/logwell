/**
 * Supported runtime environments.
 */
export type Runtime = "bun" | "node" | "deno" | "browser";
/**
 * Detects the current runtime at module load time.
 */
export declare const CURRENT_RUNTIME: Runtime;
/**
 * Returns true if the current runtime supports this package's Node fs transport.
 */
export declare const SUPPORTS_FILE_IO: boolean;
/**
 * Returns true if the current runtime supports Node process signals.
 */
export declare const SUPPORTS_PROCESS_SIGNALS: boolean;
/**
 * Safe process.env access (guarded for browser).
 */
export declare function getEnv(key: string): string | undefined;
/**
 * Safe NODE_ENV check.
 */
export declare function isDevelopment(): boolean;
//# sourceMappingURL=platform.d.ts.map