import type { LogEntry, Transport } from "../../types/index.js";
/**
 * @ru Транспорт записи в файл. Поддерживает ротацию по дате через %DATE%
 * в имени файла и фильтрацию по уровню.
 * @en File transport. Supports date rotation via %DATE% in filename
 * and level-based filtering.
 */
export declare class FileTransport implements Transport {
    private stream;
    private currentDate;
    private filename;
    private level?;
    constructor(config: {
        filename: string;
        level?: string;
        logDir?: string;
    });
    private resolveFilename;
    log(entry: LogEntry): void;
    /**
     * @ru Закрывает файловый поток.
     * @en Closes the file stream.
     */
    end(): Promise<void>;
}
//# sourceMappingURL=file.d.ts.map