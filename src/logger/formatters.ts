import dayjs from "dayjs";
import type { LogEntry } from "../types/index.js";
import {
  SHOW_SOURCE,
  CALLER_SKIP_PATTERNS,
  LEVEL_COLOR_OPEN,
  LEVEL_COLOR_CLOSE,
  MAX_STACK_LENGTH,
  isDebugEnabledForModule,
  LEVEL_NUMBERS,
} from "./config.js";

function basename(filePath: string): string {
  return filePath.split("/").pop()?.split("\\").pop() ?? filePath;
}

function colorizeLevel(level: string): string {
  const lower = level.toLowerCase();
  const open = LEVEL_COLOR_OPEN[lower] || "";
  const close = LEVEL_COLOR_CLOSE[lower] || "";
  return `${open}${level}${close}`;
}

/**
 * @ru Форматирует текущее время в строку "DD.MM.YYYY HH:mm:ss".
 * @en Formats current time as "DD.MM.YYYY HH:mm:ss".
 */
export function formatTimestamp(): string {
  return dayjs().format("DD.MM.YYYY HH:mm:ss");
}

/**
 * @ru Проверяет, нужно ли логировать запись данного уровня, учитывая
 * настроенный уровень логгера и опциональную модульную фильтрацию debug.
 * @en Checks whether an entry at the given level should be logged,
 * considering the configured logger level and optional per-module debug filtering.
 */
export function shouldLog(configLevel: string, entryLevel: string, module?: string): boolean {
  const levelNum = LEVEL_NUMBERS[entryLevel] ?? 99;
  const configNum = LEVEL_NUMBERS[configLevel] ?? 0;
  if (levelNum > configNum) return false;
  if (entryLevel === "debug" && !isDebugEnabledForModule(module)) return false;
  return true;
}

/**
 * @ru Форматирует LogEntry в человекочитаемую строку (с цветом или без).
 * @en Formats a LogEntry into a human-readable string (with or without color).
 */
export function formatLog(entry: LogEntry, colorize: boolean): string {
  const levelStr = colorize ? colorizeLevel(entry.level) : entry.level;

  let modulePart = "";
  if (entry.module) modulePart += `| [${entry.module}]`;
  if (entry.state) modulePart += ` (${entry.state})`;

  let out = `${entry.timestamp} ${modulePart} | ${levelStr}: ${entry.message}`;
  if (entry.url) out += ` url=${entry.url}`;

  if (entry.stack) {
    const stack =
      entry.stack.length > MAX_STACK_LENGTH
        ? `${entry.stack.slice(0, MAX_STACK_LENGTH)}...[truncated]`
        : entry.stack;
    out += `\n${stack}`;
  }

  if (SHOW_SOURCE && entry.source) out += ` | ${entry.source}`;
  return out;
}

/**
 * @ru Пытается определить файл/строку точки вызова для warn/error по Error.stack.
 * @en Attempts to determine caller file/line for warn/error from Error.stack.
 */
export function addCallerInfo(entry: LogEntry): void {
  if (!SHOW_SOURCE) return;
  if (entry.level !== "warn" && entry.level !== "error") return;

  try {
    const frames: Array<{ filePath: string; line: string; normalizedPath: string }> = [];
    for (const frame of new Error().stack?.split("\n").slice(1) ?? []) {
      const match = frame.match(/(?:\(|@|\s)(.+?):(\d+):\d+\)?$/);
      if (!match) continue;

      const filePath = match[1]!.trim().replace(/^at\s+/, "");
      const normalizedPath = filePath.replaceAll("\\", "/").toLowerCase();
      if (normalizedPath.startsWith("node:")) continue;
      if (CALLER_SKIP_PATTERNS.some((pattern) => normalizedPath.includes(pattern))) continue;

      frames.push({ filePath, line: match[2]!, normalizedPath });
    }

    const caller = frames.find((frame) => frame.normalizedPath.includes("/src/")) ?? frames[0];
    if (caller) entry.source = `${basename(caller.filePath)}:${caller.line}`;
  } catch {
    // Source location is optional and must work across runtimes.
  }
}
