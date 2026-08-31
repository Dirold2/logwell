import fs from "fs";
import path from "path";
import dayjs from "dayjs";
import type { LogEntry, Transport } from "../../types/index.js";
import { LOG_DIR } from "../config.js";
import { formatLog } from "../formatters.js";

/**
 * @ru Транспорт записи в файл. Поддерживает ротацию по дате через %DATE%
 * в имени файла и фильтрацию по уровню.
 * @en File transport. Supports date rotation via %DATE% in filename
 * and level-based filtering.
 */
export class FileTransport implements Transport {
  private stream: fs.WriteStream;
  private currentDate: string;
  private filename: string;
  private level?: string;

  constructor(config: { filename: string; level?: string; logDir?: string }) {
    this.filename = config.filename;
    this.level = config.level;
    this.currentDate = dayjs().format("YYYY-MM-DD");

    const dir = path.resolve(config.logDir || LOG_DIR);
    fs.mkdirSync(dir, { recursive: true });
    this.stream = fs.createWriteStream(path.join(dir, this.resolveFilename()), {
      flags: "a",
    });
  }

  private resolveFilename(): string {
    if (this.filename.includes("%DATE%")) {
      return this.filename.replace("%DATE%", this.currentDate);
    }
    return this.filename;
  }

  log(entry: LogEntry): void {
    if (this.level && entry.level !== this.level) return;

    const today = dayjs().format("YYYY-MM-DD");
    if (today !== this.currentDate) {
      this.currentDate = today;
      this.stream.end();
      const dir = path.dirname(this.stream.path as string);
      fs.mkdirSync(dir, { recursive: true });
      this.stream = fs.createWriteStream(path.join(dir, this.resolveFilename()), { flags: "a" });
    }

    const formatted = formatLog(entry, false);
    this.stream.write(formatted + "\n");
  }

  /**
   * @ru Закрывает файловый поток.
   * @en Closes the file stream.
   */
  end(): Promise<void> {
    return new Promise((resolve) => this.stream.end(resolve));
  }
}
