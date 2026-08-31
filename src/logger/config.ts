import dayjs from "dayjs";

let env: Record<string, string | undefined> = {};
try {
  env = process.env;
} catch {
  // browser
}

try {
  if (env.LOG_LANG?.trim()) dayjs.locale(env.LOG_LANG.trim());
} catch {
  // ignore
}

/**
 * @ru Директория для файловых логов (из LOG_DIR или по умолчанию ./logs).
 * @en Directory for file logs (from LOG_DIR env or default ./logs).
 */
export const LOG_DIR = env.LOG_DIR || "./logs";
/**
 * @ru Уровень логирования по умолчанию (из LOG_LEVEL или "info").
 * @en Default log level (from LOG_LEVEL env or "info").
 */
export const LOG_LEVEL = env.LOG_LEVEL || "info";
/**
 * @ru Показывать источник вызова (файл:строка) в warn/error.
 * @en Show caller source (file:line) in warn/error entries.
 */
export const SHOW_SOURCE = env.SHOW_SOURCE?.toLowerCase() !== "false";
/**
 * @ru Максимальная длина стектрейса (символов) перед обрезанием.
 * @en Maximum stack trace length (characters) before truncation.
 */
export const MAX_STACK_LENGTH = 3000;

/**
 * @ru Множество модулей, для которых включён debug (из DEBUG_MODULES env).
 * @en Set of modules with debug enabled (from DEBUG_MODULES env).
 */
export const DEBUG_MODULES = new Set((env.DEBUG_MODULES || "").split(",").filter(Boolean));
/**
 * @ru Множество модулей, исключённых из debug (из DEBUG_EXCLUDE env).
 * @en Set of modules excluded from debug (from DEBUG_EXCLUDE env).
 */
export const DEBUG_EXCLUDE = new Set((env.DEBUG_EXCLUDE || "").split(",").filter(Boolean));
/**
 * @ru Флаг "debug для всех модулей" (из DEBUG_ALL env).
 * @en Flag "debug for all modules" (from DEBUG_ALL env).
 */
export const DEBUG_ALL = env.DEBUG_ALL?.toLowerCase() === "true";

export const CALLER_SKIP_PATTERNS = [
  "node_modules",
  "internal",
  "native",
  "/logger/formatters.",
  "/logger/core.",
];

export const LEVEL_COLOR_OPEN: Record<string, string> = {
  error: "\x1b[31m",
  warn: "\x1b[33m",
  info: "\x1b[34m",
  debug: "\x1b[32m",
};

export const LEVEL_COLOR_CLOSE: Record<string, string> = {
  error: "\x1b[39m",
  warn: "\x1b[39m",
  info: "\x1b[39m",
  debug: "\x1b[39m",
};

export const LEVEL_NUMBERS: Record<string, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

/**
 * @ru Проверяет, разрешён ли debug для указанного модуля.
 * @en Checks whether debug is enabled for the given module.
 */
export function isDebugEnabledForModule(module?: string): boolean {
  if (!module) return DEBUG_ALL;
  if (DEBUG_ALL) return !DEBUG_EXCLUDE.has(module);
  return DEBUG_MODULES.has(module);
}
