import type { Logger } from "../types/index.js";
/**
 * @ru Создаёт директорию для логов, если она не существует.
 * @en Creates the log directory if it does not exist.
 */
export declare function ensureLogDirExists(logDir?: string): Promise<void>;
/**
 * @ru Удаляет файлы логов старше указанного количества дней.
 * @en Deletes log files older than the specified number of days.
 */
export declare const cleanupOldLogs: (daysToKeep?: number, logger?: Logger) => Promise<void>;
//# sourceMappingURL=store.d.ts.map