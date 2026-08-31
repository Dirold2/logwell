/**
 * @ru Директория для файловых логов (из LOG_DIR или по умолчанию ./logs).
 * @en Directory for file logs (from LOG_DIR env or default ./logs).
 */
export declare const LOG_DIR: string;
/**
 * @ru Уровень логирования по умолчанию (из LOG_LEVEL или "info").
 * @en Default log level (from LOG_LEVEL env or "info").
 */
export declare const LOG_LEVEL: string;
/**
 * @ru Показывать источник вызова (файл:строка) в warn/error.
 * @en Show caller source (file:line) in warn/error entries.
 */
export declare const SHOW_SOURCE: boolean;
/**
 * @ru Максимальная длина стектрейса (символов) перед обрезанием.
 * @en Maximum stack trace length (characters) before truncation.
 */
export declare const MAX_STACK_LENGTH = 3000;
/**
 * @ru Множество модулей, для которых включён debug (из DEBUG_MODULES env).
 * @en Set of modules with debug enabled (from DEBUG_MODULES env).
 */
export declare const DEBUG_MODULES: Set<string>;
/**
 * @ru Множество модулей, исключённых из debug (из DEBUG_EXCLUDE env).
 * @en Set of modules excluded from debug (from DEBUG_EXCLUDE env).
 */
export declare const DEBUG_EXCLUDE: Set<string>;
/**
 * @ru Флаг "debug для всех модулей" (из DEBUG_ALL env).
 * @en Flag "debug for all modules" (from DEBUG_ALL env).
 */
export declare const DEBUG_ALL: boolean;
export declare const CALLER_SKIP_PATTERNS: string[];
export declare const LEVEL_COLOR_OPEN: Record<string, string>;
export declare const LEVEL_COLOR_CLOSE: Record<string, string>;
export declare const LEVEL_NUMBERS: Record<string, number>;
/**
 * @ru Проверяет, разрешён ли debug для указанного модуля.
 * @en Checks whether debug is enabled for the given module.
 */
export declare function isDebugEnabledForModule(module?: string): boolean;
//# sourceMappingURL=config.d.ts.map