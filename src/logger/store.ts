import fs from "fs/promises";
import path from "path";
import type { Logger } from "../types/index.js";
import { LOG_DIR } from "./config.js";

/**
 * @ru Создаёт директорию для логов, если она не существует.
 * @en Creates the log directory if it does not exist.
 */
export async function ensureLogDirExists(logDir = LOG_DIR): Promise<void> {
  try {
    await fs.access(logDir);
  } catch {
    await fs.mkdir(logDir, { recursive: true });
  }
}

/**
 * @ru Удаляет файлы логов старше указанного количества дней.
 * @en Deletes log files older than the specified number of days.
 */
export const cleanupOldLogs = async (daysToKeep = 14, logger?: Logger): Promise<void> => {
  try {
    const entries = await fs.readdir(LOG_DIR);
    if (entries.length === 0) return;

    const now = Date.now();
    const maxAge = daysToKeep * 86400000;
    let deletedCount = 0;

    await Promise.all(
      entries.map(async (name) => {
        const filePath = path.join(LOG_DIR, name);
        try {
          const stat = await fs.stat(filePath);
          if (!stat.isFile()) return;
          if (now - stat.mtime.getTime() > maxAge) {
            await fs.unlink(filePath);
            deletedCount++;
          }
        } catch {
          // ignore
        }
      }),
    );

    if (deletedCount > 0) {
      logger?.debug(`Cleaned up ${deletedCount} old log files (older than ${daysToKeep} days)`);
    }
  } catch {
    // ignore
  }
};
