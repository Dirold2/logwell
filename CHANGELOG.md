# Changelog

## 0.1.3 (2026-09-01)

### Fixed

- Buffered log entries emitted while default file transports initialise, preventing them from being lost.
- Applied the `logDir` option when default file transports are created.
- Isolated transport failures so logging cannot interrupt application execution.
- Waited for asynchronous transport shutdown before process exit, with a 200 ms limit; uncaught exceptions now exit with code 1.
- Correctly parse `SHOW_SOURCE=false` and `DEBUG_ALL=true` environment values.
- Removed Vitest's future native-config-loader warning and isolated singleton tests.
- Removed the V8-only `callsites` dependency; source locations are now best-effort and portable across runtimes.
- Restrict built-in file and process-signal support to Node and Bun; Deno and browsers use console or custom transports.

### Changed

- `Logger.end()` may now return a `Promise` when transports shut down asynchronously.
