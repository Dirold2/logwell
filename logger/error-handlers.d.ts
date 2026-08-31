import type { Logger } from "../types/index.js";
/**
 * @ru Регистрирует обработчики process-событий: SIGINT/SIGTERM (graceful shutdown),
 * unhandledRejection и uncaughtException (логирование с подавлением известных ложных срабатываний).
 * @en Registers process event handlers: SIGINT/SIGTERM (graceful shutdown),
 * unhandledRejection and uncaughtException (logging with suppression of known false positives).
 */
export declare function registerErrorHandlers(logger: Logger): void;
//# sourceMappingURL=error-handlers.d.ts.map