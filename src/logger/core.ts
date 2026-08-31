import type { LogEntry, Logger, Transport } from "../types/index.js";
import { ModuleState } from "../types/index.js";
import {
  LOG_LEVEL,
  LOG_DIR,
  MAX_STACK_LENGTH,
  DEBUG_ALL,
  DEBUG_MODULES,
  DEBUG_EXCLUDE,
} from "./config.js";
import { formatTimestamp, addCallerInfo, shouldLog } from "./formatters.js";
import { ConsoleTransport } from "./transports/console.js";
import {
  CURRENT_RUNTIME,
  SUPPORTS_FILE_IO,
  SUPPORTS_PROCESS_SIGNALS,
  isDevelopment,
} from "./platform.js";

let baseLogger: Logger | null = null;

class SimpleCache<K, V> {
  private map = new Map<K, V>();

  constructor(private max: number) {}

  get(key: K): V | undefined {
    return this.map.get(key);
  }

  set(key: K, value: V): void {
    if (this.map.size >= this.max && !this.map.has(key)) {
      const firstKey = this.map.keys().next().value;
      if (firstKey !== undefined) this.map.delete(firstKey);
    }
    this.map.set(key, value);
  }
}

const loggerCache = new SimpleCache<string, Logger>(100);

class BufferedTransport implements Transport {
  private entries: LogEntry[] = [];
  private acceptingEntries = true;

  log(entry: LogEntry): void {
    if (this.acceptingEntries) this.entries.push({ ...entry });
  }

  drain(): LogEntry[] {
    this.acceptingEntries = false;
    const entries = this.entries;
    this.entries = [];
    return entries;
  }
}

/**
 * @ru Основной класс логгера. Создаётся через конструктор или фабричные функции.
 * Реализует уровневую фильтрацию, цепочку транспортов, создание дочерних логгеров.
 * @en Main logger class. Created via constructor or factory functions.
 * Implements level filtering, transport chain, child logger creation.
 */
export class LogwellLogger implements Logger {
  private level: string;
  private transports: Transport[];
  private childMeta: Record<string, unknown>;

  constructor(config: { level: string; transports: Transport[]; meta?: Record<string, unknown> }) {
    this.level = config.level;
    this.transports = config.transports;
    this.childMeta = config.meta ?? {};
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.logEntry("error", message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.logEntry("warn", message, meta);
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.logEntry("info", message, meta);
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    this.logEntry("debug", message, meta);
  }

  /**
   * @ru Запись ошибки плеера: принимает Error / строку + опциональный url.
   * @en Player error entry: accepts Error / string + optional url.
   */
  playerError(error: unknown, url?: string): void {
    const message = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : undefined;
    const truncatedStack =
      stack && stack.length > MAX_STACK_LENGTH
        ? `${stack.slice(0, MAX_STACK_LENGTH)}...[truncated]`
        : stack;
    this.error(message, { url, stack: truncatedStack });
  }

  /**
   * @ru Создаёт дочерний логгер, наследуя уровень и транспорты родителя + расширяя meta.
   * @en Creates a child logger, inheriting level and transports, extending meta.
   */
  child(meta: Record<string, unknown>): Logger {
    return new LogwellLogger({
      level: this.level,
      transports: this.transports,
      meta: { ...this.childMeta, ...meta },
    });
  }

  /**
   * @ru Финализирует все транспорты (закрытие потоков и т.п.).
   * @en Finalises all transports (close streams, etc.).
   */
  async end(): Promise<void> {
    await Promise.allSettled(this.transports.map((transport) => transport.end?.()));
  }

  /**
   * @ru Динамически добавляет транспорт в рантайме.
   * @en Dynamically adds a transport at runtime.
   */
  addTransport(t: Transport): void {
    this.transports.push(t);
  }

  private logEntry(level: string, message: string, meta?: Record<string, unknown>): void {
    if (!shouldLog(this.level, level, meta?.module as string | undefined)) return;

    const mergedMeta = { ...this.childMeta, ...meta } as Record<string, unknown>;

    const entry: LogEntry = {
      timestamp: formatTimestamp(),
      level,
      message,
      module: mergedMeta.module as string | undefined,
      state: mergedMeta.state as string | undefined,
      url: mergedMeta.url as string | undefined,
      stack: mergedMeta.stack as string | undefined,
    };

    if (entry.level === "warn" || entry.level === "error") {
      addCallerInfo(entry);
    }

    for (const transport of this.transports) {
      try {
        transport.log(entry);
      } catch (error) {
        try {
          console.error("[Logwell] Transport failed", error);
        } catch {
          // Logging must not interrupt the application.
        }
      }
    }
  }
}

function logDebugConfig(logger: Logger): void {
  const enabled =
    DEBUG_ALL && DEBUG_EXCLUDE.size === 0
      ? "all modules"
      : DEBUG_MODULES.size > 0
        ? Array.from(DEBUG_MODULES).join(", ")
        : "none";
  const excluded = DEBUG_EXCLUDE.size > 0 ? Array.from(DEBUG_EXCLUDE).join(", ") : "none";
  logger.debug(
    `[Logwell] runtime=${CURRENT_RUNTIME}, level=${LOG_LEVEL}, debug=[${enabled}], exclude=[${excluded}]`,
  );
}

async function upgradeWithFileTransports(
  logger: LogwellLogger,
  logDir: string,
  buffer: BufferedTransport,
): Promise<void> {
  const { FileTransport } = await import("./transports/file.js");
  const { ensureLogDirExists } = await import("./store.js");

  await ensureLogDirExists(logDir);

  const fileTransports = [
    new FileTransport({ filename: "application-%DATE%.log", logDir }),
    new FileTransport({ filename: "error-%DATE%.log", level: "error", logDir }),
    new FileTransport({ filename: "player-error.log", level: "error", logDir }),
  ];
  for (const transport of fileTransports) logger.addTransport(transport);

  for (const entry of buffer.drain()) {
    for (const transport of fileTransports) transport.log(entry);
  }

  logger.debug("[Logwell] File transports initialized");
}

async function loadNodeHandlers(logger: Logger): Promise<void> {
  const { registerErrorHandlers } = await import("./error-handlers.js");
  registerErrorHandlers(logger);
  logger.debug("[Logwell] Error handlers registered");
}

/**
 * @ru Инициализирует глобальный синглтон-логгер. При первом вызове создаёт логгер
 * с переданными опциями; повторные вызовы возвращают тот же экземпляр.
 * Если транспорты не указаны — в dev-режиме подключает ConsoleTransport,
 * на Node — дополнительно FileTransport.
 * @en Initialises the global singleton logger. First call creates a logger
 * with the given options; subsequent calls return the same instance.
 * If no transports are provided — uses ConsoleTransport in dev mode,
 * on Node also adds FileTransport.
 */
export function initLogger(options?: {
  level?: string;
  transports?: Transport[];
  registerHandlers?: boolean;
  logDir?: string;
}): Logger {
  if (baseLogger) return baseLogger;

  const level = options?.level ?? LOG_LEVEL;
  const userTransports = options?.transports;

  if (userTransports) {
    const logger = new LogwellLogger({ level, transports: userTransports });
    baseLogger = logger;
    if (options?.registerHandlers && SUPPORTS_PROCESS_SIGNALS) {
      void loadNodeHandlers(logger);
    }
    logDebugConfig(logger);
    return logger;
  }

  const transports: Transport[] = [];
  if (isDevelopment()) {
    transports.push(new ConsoleTransport());
  }

  const buffer = SUPPORTS_FILE_IO ? new BufferedTransport() : undefined;
  if (buffer) transports.push(buffer);

  const logger = new LogwellLogger({
    level,
    transports: transports.length > 0 ? transports : [new ConsoleTransport()],
  });
  baseLogger = logger;

  if (buffer) {
    void upgradeWithFileTransports(logger, options?.logDir ?? LOG_DIR, buffer).catch((error) => {
      buffer.drain();
      logger.warn("[Logwell] File transports could not be initialized", {
        stack: error instanceof Error ? error.stack : String(error),
      });
    });
  }

  if (options?.registerHandlers && SUPPORTS_PROCESS_SIGNALS) {
    void loadNodeHandlers(logger);
  }

  logDebugConfig(logger);
  return logger;
}

/**
 * @ru Возвращает глобальный логгер (создаёт через initLogger, если ещё не был инициализирован).
 * @en Returns the global logger (creates via initLogger if not yet initialised).
 */
export function getBaseLogger(): Logger {
  return baseLogger ?? initLogger();
}

/**
 * @ru Создаёт или возвращает кешированный дочерний логгер для указанного модуля/состояния.
 * Ключ кеша — "{module}:{state}". При первом вызове для комбинации создаётся
 * дочерний логгер от getBaseLogger(), последующие возвращают тот же экземпляр.
 * @en Creates or returns a cached child logger for the given module/state.
 * Cache key is "{module}:{state}". First call creates a child from getBaseLogger(),
 * subsequent calls return the same instance.
 */
export function createLogger(nameModule?: string, moduleState?: ModuleState): Logger {
  const key = `${nameModule ?? "default"}:${moduleState ?? ""}`;
  const cached = loggerCache.get(key);
  if (cached) return cached;

  const logger = getBaseLogger().child({
    module: nameModule || "",
    state: moduleState,
  });

  loggerCache.set(key, logger);
  return logger;
}

export default createLogger;
