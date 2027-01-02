import { EXPORTS_ROUTE } from './exportStore';

/** Octets gardés avant un envoi. */
const BATCH = 8 * 2 ** 20;

/** Un fichier qui s’écrit dans le dossier des exports, par gros morceaux. */
export class ExportFile {
  private waiting: Uint8Array[] = [];
  private size = 0;
  private from = 0;

  constructor(public readonly name: string) {}

  /** Ce qui suit la fin attend son lot ; ce qui revient en arrière part aussitôt. */
  public readonly write = async (bytes: Uint8Array, at: number): Promise<void> => {
    if (at !== this.from + this.size) {
      await this.flush();
      return this.send(bytes, at);
    }
    this.waiting.push(bytes);
    this.size += bytes.length;
    if (this.size >= BATCH) await this.flush();
  };

  public async flush(): Promise<void> {
    if (this.size === 0) return;
    const { waiting, from } = this;
    this.from += this.size;
    this.waiting = [];
    this.size = 0;
    await this.send(new Blob(waiting as BlobPart[]), from);
  }

  public async remove(): Promise<void> {
    await fetch(`${EXPORTS_ROUTE}/${this.name}`, { method: 'DELETE' });
  }

  private async send(body: Uint8Array | Blob, at: number): Promise<void> {
    const response = await fetch(`${EXPORTS_ROUTE}/${this.name}?at=${at}`, { method: 'PUT', body: body as BodyInit });
    if (!response.ok) throw new Error(`Le fichier n’a pas pu s’écrire : ${await response.text()}`);
  }
}
