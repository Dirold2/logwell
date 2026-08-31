import type { Logger, Transport } from "../types/index.js";
import { ModuleState } from "../types/index.js";
/**
 * @ru Основной класс логгера. Создаётся через конструктор или фабричные функции.
 * Реализует уровневую фильтрацию, цепочку транспортов, создание дочерних логгеров.
 * @en Main logger class. Created via constructor or factory functions.
 * Implements level filtering, transport chain, child logger creation.
 */
export declare class LogwellLogger implements Logger {
    private level;
    private transports;
    private childMeta;
    constructor(config: {
        level: string;
        transports: Transport[];
        meta?: Record<string, unknown>;
    });
    error(message: string, meta?: Record<string, unknown>): void;
    warn(message: string, meta?: Record<string, unknown>): void;
    info(message: string, meta?: Record<string, unknown>): void;
    debug(message: string, meta?: Record<string, unknown>): void;
    /**
     * @ru Запись ошибки плеера: принимает Error / строку + опциональный url.
     * @en Player error entry: accepts Error / string + optional url.
     */
    playerError(error: unknown, url?: string): void;
    /**
     * @ru Создаёт дочерний логгер, наследуя уровень и транспорты родителя + расширяя meta.
     * @en Creates a child logger, inheriting level and transports, extending meta.
     */
    child(meta: Record<string, unknown>): Logger;
    /**
     * @ru Финализирует все транспорты (закрытие потоков и т.п.).
     * @en Finalises all transports (close streams, etc.).
     */
    end(): Promise<void>;
    /**
     * @ru Динамически добавляет транспорт в рантайме.
     * @en Dynamically adds a transport at runtime.
     */
    addTransport(t: Transport): void;
    private logEntry;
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
export declare function initLogger(options?: {
    level?: string;
    transports?: Transport[];
    registerHandlers?: boolean;
    logDir?: string;
}): Logger;
/**
 * @ru Возвращает глобальный логгер (создаёт через initLogger, если ещё не был инициализирован).
 * @en Returns the global logger (creates via initLogger if not yet initialised).
 */
export declare function getBaseLogger(): Logger;
/**
 * @ru Создаёт или возвращает кешированный дочерний логгер для указанного модуля/состояния.
 * Ключ кеша — "{module}:{state}". При первом вызове для комбинации создаётся
 * дочерний логгер от getBaseLogger(), последующие возвращают тот же экземпляр.
 * @en Creates or returns a cached child logger for the given module/state.
 * Cache key is "{module}:{state}". First call creates a child from getBaseLogger(),
 * subsequent calls return the same instance.
 */
export declare function createLogger(nameModule?: string, moduleState?: ModuleState): Logger;
export default createLogger;
//# sourceMappingURL=core.d.ts.map