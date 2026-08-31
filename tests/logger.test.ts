import { describe, test, expect, beforeEach, vi } from "vitest";
import { LogwellLogger, initLogger, ModuleState } from "../src/index.js";
import { shouldLog, formatLog, formatTimestamp } from "../src/logger/formatters.js";
import { CURRENT_RUNTIME, SUPPORTS_FILE_IO } from "../src/logger/platform.js";
import { ConsoleTransport } from "../src/logger/transports/console.js";
import type { LogEntry, Transport } from "../src/types/index.js";

class TestTransport implements Transport {
  entries: LogEntry[] = [];

  log(entry: LogEntry): void {
    this.entries.push(entry);
  }

  clear(): void {
    this.entries = [];
  }
}

let transport: TestTransport;

beforeEach(() => {
  transport = new TestTransport();
});

describe("LogwellLogger", () => {
  test("constructor creates logger with all methods", () => {
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    expect(logger).toBeInstanceOf(LogwellLogger);
    expect(typeof logger.error).toBe("function");
    expect(typeof logger.warn).toBe("function");
    expect(typeof logger.info).toBe("function");
    expect(typeof logger.debug).toBe("function");
    expect(typeof logger.playerError).toBe("function");
    expect(typeof logger.child).toBe("function");
  });

  test("info writes entry to transport", () => {
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    logger.info("test message");
    expect(transport.entries).toHaveLength(1);
    expect(transport.entries[0]!.level).toBe("info");
    expect(transport.entries[0]!.message).toBe("test message");
    expect(transport.entries[0]!.timestamp).toBeDefined();
  });

  test("all level methods write correct level", () => {
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    logger.error("err");
    logger.warn("wrn");
    logger.info("inf");
    expect(transport.entries).toHaveLength(3);
    expect(transport.entries[0]!.level).toBe("error");
    expect(transport.entries[1]!.level).toBe("warn");
    expect(transport.entries[2]!.level).toBe("info");
  });

  test("filters by level (warn blocks info)", () => {
    const logger = new LogwellLogger({ level: "warn", transports: [transport] });
    logger.info("should not appear");
    logger.warn("should appear");
    expect(transport.entries).toHaveLength(1);
    expect(transport.entries[0]!.message).toBe("should appear");
  });

  test("adds a best-effort source location without V8-only dependencies", () => {
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    logger.warn("source location");
    expect(transport.entries[0]!.source).toMatch(/logger\.test\.ts:\d+/);
  });

  test("playerError handles Error object", () => {
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    const err = new Error("something broke");
    logger.playerError(err);
    expect(transport.entries).toHaveLength(1);
    expect(transport.entries[0]!.level).toBe("error");
    expect(transport.entries[0]!.message).toBe("something broke");
    expect(transport.entries[0]!.stack).toContain("Error: something broke");
  });

  test("playerError handles string", () => {
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    logger.playerError("raw string");
    expect(transport.entries).toHaveLength(1);
    expect(transport.entries[0]!.message).toBe("raw string");
  });

  test("playerError accepts url", () => {
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    logger.playerError("err", "https://example.com");
    expect(transport.entries[0]!.url).toBe("https://example.com");
  });

  test("child inherits transports and merges meta", () => {
    const parent = new LogwellLogger({ level: "debug", transports: [transport] });
    const child = parent.child({ module: "ChildMod", state: ModuleState.RUNNING });
    child.info("from child");
    expect(transport.entries).toHaveLength(1);
    expect(transport.entries[0]!.module).toBe("ChildMod");
    expect(transport.entries[0]!.state).toBe(ModuleState.RUNNING);
  });

  test("child meta does not affect parent", () => {
    const parent = new LogwellLogger({ level: "debug", transports: [transport] });
    const child = parent.child({ module: "Child" });
    child.info("child log");
    transport.clear();
    parent.info("parent log");
    expect(transport.entries[0]!.module).toBeUndefined();
  });

  test("end() calls end on all transports", () => {
    let endCount = 0;
    const t1: Transport = { log: () => {}, end: () => { endCount++; } };
    const t2: Transport = { log: () => {}, end: () => { endCount++; } };
    const logger = new LogwellLogger({ level: "debug", transports: [t1, t2] });
    logger.end();
    expect(endCount).toBe(2);
  });

  test("end() is safe if transport has no end method", () => {
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    expect(() => logger.end()).not.toThrow();
  });

  test("addTransport adds transport dynamically", () => {
    const t2 = new TestTransport();
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    logger.addTransport(t2);
    logger.info("both transports");
    expect(transport.entries).toHaveLength(1);
    expect(t2.entries).toHaveLength(1);
  });

  test("continues when a transport throws", () => {
    const failingTransport: Transport = {
      log: () => {
        throw new Error("transport failure");
      },
    };
    const logger = new LogwellLogger({
      level: "debug",
      transports: [failingTransport, transport],
    });

    expect(() => logger.info("continues logging")).not.toThrow();
    expect(transport.entries).toHaveLength(1);
  });

  test("meta (module, state, url) appears in entry", () => {
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    logger.info("with meta", { module: "MyMod", state: "STARTING", url: "/test" });
    expect(transport.entries[0]!.module).toBe("MyMod");
    expect(transport.entries[0]!.state).toBe("STARTING");
    expect(transport.entries[0]!.url).toBe("/test");
  });

  test("passes meta through all log levels", () => {
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    logger.error("e", { module: "M" });
    logger.warn("w", { module: "M" });
    logger.info("i", { module: "M" });
    logger.debug("d", { module: "M" });
    expect(transport.entries.every((e) => e.module === "M")).toBe(true);
  });
});

describe("createLogger via child()", () => {
  test("creates child with module and state", () => {
    const logger = new LogwellLogger({ level: "debug", transports: [transport] });
    const child = logger.child({ module: "TestMod", state: ModuleState.RUNNING });
    child.info("test");
    expect(transport.entries[0]!.module).toBe("TestMod");
    expect(transport.entries[0]!.state).toBe(ModuleState.RUNNING);
  });
});

describe("createLogger (global)", () => {
  test("creates child with module and state via factory", async () => {
    vi.resetModules();
    const { createLogger: createIsolatedLogger, initLogger: initIsolatedLogger } =
      await import("../src/index.js");
    initIsolatedLogger({ transports: [transport] });

    const child = createIsolatedLogger("GlobalMod", ModuleState.STARTING);
    child.info("global child");
    expect(transport.entries[0]!.module).toBe("GlobalMod");
    expect(transport.entries[0]!.state).toBe(ModuleState.STARTING);
  });

  test("caches logger for same key", async () => {
    vi.resetModules();
    const { createLogger: createIsolatedLogger, initLogger: initIsolatedLogger } =
      await import("../src/index.js");
    initIsolatedLogger({ transports: [transport] });

    const a = createIsolatedLogger("CacheKey");
    const b = createIsolatedLogger("CacheKey");
    expect(a).toBe(b);
  });
});

describe("shouldLog", () => {
  test("allows same level", () => {
    expect(shouldLog("info", "info")).toBe(true);
  });

  test("allows higher severity", () => {
    expect(shouldLog("info", "error")).toBe(true);
  });

  test("blocks lower severity", () => {
    expect(shouldLog("warn", "debug")).toBe(false);
  });

  test("allows error at any level", () => {
    expect(shouldLog("error", "error")).toBe(true);
    expect(shouldLog("warn", "error")).toBe(true);
    expect(shouldLog("info", "error")).toBe(true);
    expect(shouldLog("debug", "error")).toBe(true);
  });

  test("debug is blocked at info level", () => {
    expect(shouldLog("info", "debug")).toBe(false);
  });
});

describe("configuration", () => {
  test("parses SHOW_SOURCE=false", async () => {
    const previous = process.env.SHOW_SOURCE;
    process.env.SHOW_SOURCE = "false";
    vi.resetModules();

    try {
      const { SHOW_SOURCE } = await import("../src/logger/config.js");
      expect(SHOW_SOURCE).toBe(false);
    } finally {
      if (previous === undefined) delete process.env.SHOW_SOURCE;
      else process.env.SHOW_SOURCE = previous;
      vi.resetModules();
    }
  });
});

describe("formatLog", () => {
  test("formats basic entry without color", () => {
    const entry: LogEntry = {
      timestamp: "01.01.2024 12:00:00",
      level: "info",
      message: "hello",
    };
    const result = formatLog(entry, false);
    expect(result).toBe("01.01.2024 12:00:00  | info: hello");
  });

  test("includes module and state", () => {
    const entry: LogEntry = {
      timestamp: "01.01.2024 12:00:00",
      level: "error",
      message: "fail",
      module: "Server",
      state: "RUNNING",
    };
    const result = formatLog(entry, false);
    expect(result).toContain("[Server]");
    expect(result).toContain("(RUNNING)");
  });

  test("includes url", () => {
    const entry: LogEntry = {
      timestamp: "01.01.2024 12:00:00",
      level: "info",
      message: "req",
      url: "/api/test",
    };
    const result = formatLog(entry, false);
    expect(result).toContain("url=/api/test");
  });

  test("truncates long stack", () => {
    const longStack = "x".repeat(5000);
    const entry: LogEntry = {
      timestamp: "01.01.2024 12:00:00",
      level: "error",
      message: "fail",
      stack: longStack,
    };
    const result = formatLog(entry, false);
    expect(result).toContain("[truncated]");
    expect(result.length).toBeLessThan(5000 + 200);
  });

  test("adds color when colorize is true", () => {
    const entry: LogEntry = {
      timestamp: "01.01.2024 12:00:00",
      level: "error",
      message: "fail",
    };
    const result = formatLog(entry, true);
    expect(result).toContain("\x1b[31m");
    expect(result).toContain("\x1b[39m");
  });

  test("color matches level", () => {
    const colors: Record<string, string> = {
      error: "\x1b[31m",
      warn: "\x1b[33m",
      info: "\x1b[34m",
      debug: "\x1b[32m",
    };
    for (const [level, code] of Object.entries(colors)) {
      const entry: LogEntry = {
        timestamp: "",
        level,
        message: "test",
      };
      const result = formatLog(entry, true);
      expect(result).toContain(code);
    }
  });
});

describe("formatTimestamp", () => {
  test("returns string in DD.MM.YYYY HH:mm:ss format", () => {
    const ts = formatTimestamp();
    expect(ts).toMatch(/^\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}:\d{2}$/);
  });
});

describe("Runtime detection", () => {
  test("CURRENT_RUNTIME is node in vitest environment", () => {
    expect(CURRENT_RUNTIME).toBe("node");
  });

  test("SUPPORTS_FILE_IO is true on node", () => {
    expect(SUPPORTS_FILE_IO).toBe(true);
  });
});

describe("ConsoleTransport", () => {
  test("log does not throw for all levels", () => {
    const ct = new ConsoleTransport();
    const levels = ["error", "warn", "info", "debug"];
    for (const level of levels) {
      const entry: LogEntry = { timestamp: "", level, message: "test" };
      expect(() => ct.log(entry)).not.toThrow();
    }
  });
});

describe("initLogger", () => {
  test("returns same logger on repeated calls", () => {
    const a = initLogger({ transports: [transport] });
    const b = initLogger();
    expect(a).toBe(b);
  });
});

describe("LogwellLogger meta precedence", () => {
  test("direct meta overrides childMeta", () => {
    const logger = new LogwellLogger({
      level: "debug",
      transports: [transport],
      meta: { module: "ParentMod" },
    });
    logger.info("overridden", { module: "OverrideMod" });
    expect(transport.entries[0]!.module).toBe("OverrideMod");
  });

  test("childMeta appears when no direct meta", () => {
    const logger = new LogwellLogger({
      level: "debug",
      transports: [transport],
      meta: { module: "ParentMod" },
    });
    logger.info("fallback to childMeta");
    expect(transport.entries[0]!.module).toBe("ParentMod");
  });
});
