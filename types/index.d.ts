/**
 * @ru Жизненный цикл модуля. Передаётся в meta для контекста в логах.
 * @en Module lifecycle state. Passed in meta for log context.
 */
export declare enum ModuleState {
    UNINITIALIZED = "UNINITIALIZED",
    INITIALIZING = "INITIALIZING",
    INITIALIZED = "INITIALIZED",
    STARTING = "STARTING",
    RUNNING = "RUNNING",
    STOPPING = "STOPPING",
    STOPPED = "STOPPED",
    ERROR = "ERROR",
    WARNING = "WARNING",
    DEBUG = "DEBUG"
}
/**
 * @ru Нормализованная запись лога, проходящая через конвейер транспортов.
 * @en Normalised log entry that flows through the transport pipeline.
 */
export interface LogEntry {
    /** @ru Временная метка в формате DD.MM.YYYY HH:mm:ss. @en Timestamp in DD.MM.YYYY HH:mm:ss format. */
    timestamp: string;
    /** @ru Уровень: error / warn / info / debug. @en Log level: error / warn / info / debug. */
    level: string;
    /** @ru Текст сообщения. @en Log message text. */
    message: string;
    /** @ru Имя модуля-источника. @en Source module name. */
    module?: string;
    /** @ru Состояние модуля (ModuleState). @en Module state (ModuleState). */
    state?: string;
    /** @ru URL запроса (для контекста плеера). @en Request URL (player error context). */
    url?: string;
    /** @ru Стек вызова при ошибке. @en Error stack trace. */
    stack?: string;
    /** @ru Файл и строка точки вызова (warn/error). @en Caller file and line (warn/error). */
    source?: string;
}
/**
 * @ru Абстракция транспорта — получает LogEntry и выводит его куда-либо (консоль, файл и т.д.).
 * @en Transport abstraction — receives a LogEntry and outputs it (console, file, etc.).
 */
export interface Transport {
    /**
     * @ru Обработать запись лога.
     * @en Process a log entry.
     */
    log(entry: LogEntry): void;
    /**
     * @ru Опционально: финализировать транспорт (закрыть поток и т.п.).
     * @en Optional: finalise the transport (close stream, etc.).
     */
    end?(): void | Promise<void>;
}
/**
 * @ru Единый интерфейс логгера, который возвращают factory-функции.
 * @en Unified logger interface returned by factory functions.
 */
export interface Logger {
    error(message: string, meta?: Record<string, unknown>): void;
    warn(message: string, meta?: Record<string, unknown>): void;
    info(message: string, meta?: Record<string, unknown>): void;
    debug(message: string, meta?: Record<string, unknown>): void;
    playerError(error: unknown, url?: string): void;
    child(meta: Record<string, unknown>): Logger;
    end?(): void | Promise<void>;
}
//# sourceMappingURL=index.d.ts.map