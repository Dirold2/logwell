import type { LogEntry } from "../types/index.js";
/**
 * @ru Форматирует текущее время в строку "DD.MM.YYYY HH:mm:ss".
 * @en Formats current time as "DD.MM.YYYY HH:mm:ss".
 */
export declare function formatTimestamp(): string;
/**
 * @ru Проверяет, нужно ли логировать запись данного уровня, учитывая
 * настроенный уровень логгера и опциональную модульную фильтрацию debug.
 * @en Checks whether an entry at the given level should be logged,
 * considering the configured logger level and optional per-module debug filtering.
 */
export declare function shouldLog(configLevel: string, entryLevel: string, module?: string): boolean;
/**
 * @ru Форматирует LogEntry в человекочитаемую строку (с цветом или без).
 * @en Formats a LogEntry into a human-readable string (with or without color).
 */
export declare function formatLog(entry: LogEntry, colorize: boolean): string;
/**
 * @ru Пытается определить файл/строку точки вызова для warn/error по Error.stack.
 * @en Attempts to determine caller file/line for warn/error from Error.stack.
 */
export declare function addCallerInfo(entry: LogEntry): void;
//# sourceMappingURL=formatters.d.ts.map