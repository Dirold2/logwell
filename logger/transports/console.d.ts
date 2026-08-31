import type { LogEntry, Transport } from "../../types/index.js";
/**
 * @ru Транспорт вывода в консоль. Использует console.error/warn/info/debug
 * в зависимости от уровня записи, с цветным форматированием.
 * @en Console output transport. Uses console.error/warn/info/debug
 * depending on entry level, with coloured formatting.
 */
export declare class ConsoleTransport implements Transport {
    log(entry: LogEntry): void;
}
//# sourceMappingURL=console.d.ts.map