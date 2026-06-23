import type { LogEntry, Transport } from "../../types/index.js";
import { formatLog } from "../formatters.js";

/**
 * @ru Транспорт вывода в консоль. Использует console.error/warn/info/debug
 * в зависимости от уровня записи, с цветным форматированием.
 * @en Console output transport. Uses console.error/warn/info/debug
 * depending on entry level, with coloured formatting.
 */
export class ConsoleTransport implements Transport {
  log(entry: LogEntry): void {
    const formatted = formatLog(entry, true);
    switch (entry.level) {
      case "error":
        console.error(formatted);
        break;
      case "warn":
        console.warn(formatted);
        break;
      case "info":
        console.info(formatted);
        break;
      case "debug":
        console.debug(formatted);
        break;
      default:
        console.log(formatted);
    }
  }
}
