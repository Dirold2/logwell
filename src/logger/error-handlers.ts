import type { Logger } from "../types/index.js";

function shutdownLogger(logger: Logger, signal: string, exitCode: number): void {
  logger.info(`Graceful shutdown initiated (${signal})`);

  void Promise.race([
    Promise.resolve(logger.end?.()),
    new Promise<void>((resolve) => setTimeout(resolve, 200)),
  ]).finally(() => process.exit(exitCode));
}

/**
 * @ru Регистрирует обработчики process-событий: SIGINT/SIGTERM (graceful shutdown),
 * unhandledRejection и uncaughtException (логирование с подавлением известных ложных срабатываний).
 * @en Registers process event handlers: SIGINT/SIGTERM (graceful shutdown),
 * unhandledRejection and uncaughtException (logging with suppression of known false positives).
 */
export function registerErrorHandlers(logger: Logger): void {
  ["SIGINT", "SIGTERM"].forEach((signal) => {
    process.once(signal, () => shutdownLogger(logger, signal, 0));
  });

  process.on("unhandledRejection", (reason) => {
    try {
      const msg = reason instanceof Error ? reason.stack || reason.message : String(reason);
      logger.error(`UNHANDLED_REJECTION: ${msg}`);
    } catch {
      console.error("Error logging unhandled rejection:", reason);
    }
  });

  process.on("uncaughtException", (error) => {
    try {
      const msg = (error?.message || "").toLowerCase();
      const ignorable = ["err_stream_premature_close", "write after end", "epipe"];

      if (ignorable.some((p) => msg.includes(p))) {
        logger.debug(`IGNORED_UNCAUGHT_EXCEPTION: ${error.message}`, {
          stack: error.stack,
        });
        return;
      }

      logger.error(`UNCAUGHT_EXCEPTION: ${error.message}`, {
        stack: error.stack,
      });
      shutdownLogger(logger, "uncaughtException", 1);
    } catch {
      console.error("Error logging uncaught exception:", error);
    }
  });
}
