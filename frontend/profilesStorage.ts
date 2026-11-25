import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { mkdir, open, rename } from 'node:fs/promises';
import { dirname } from 'node:path';

interface EncryptedEnvelope {
    v: 1;
    iv: string;
    tag: string;
    data: string;
}

interface StoreOptions {
    onError?: (message: string, err: unknown) => void;
}

export class EncryptedJsonStore<T> {
    private readonly filePath: string;
    private readonly key: Buffer;
    private readonly options: StoreOptions;
    private writeQueue: Promise<void> = Promise.resolve();

    constructor(filePath: string, keyHex: string, options: StoreOptions = {}) {
        if (!/^[0-9a-f-A-F]{64}$/.test(keyHex)) {
            throw new Error(
                "BFF_STORAGE_KEY must be a at least 64-character long hex string",
            );
        }

        this.filePath = filePath;
        this.key = Buffer.from(keyHex, "hex");
        this.options = options;
    }

    async load(): Promise<T | undefined> {
        try {
            const raw = await readFile(this.filePath, "utf8");
            const data = JSON.parse(this.decrypt(raw)) as T;
            return data;
        } catch (err) {
            if ((err as NodeJS.ErrnoException).code === "ENOENT") {
                return;
            }
            this.options.onError?.(
                `Could not read ${this.filePath}, starting with empty state`,
                err,
            );
            return;
        }
    }

    async save(data: T): Promise<void> {
        const nextWrite = this.writeQueue.then(async () => {
            const payload = this.encrypt(JSON.stringify(data));
            const tmpPath = `${this.filePath}.tmp`;

            await mkdir(dirname(this.filePath), { recursive: true });

            const fh = await open(tmpPath, "w", 0o600);
            try {
                await fh.writeFile(payload, "utf8");
                await fh.sync();
            } finally {
                await fh.close();
            }

            await rename(tmpPath, this.filePath);
        });

        this.writeQueue = nextWrite.catch(() => {});
        await nextWrite;
    }

    private encrypt(plaintext: string): string {
        const iv = randomBytes(12);
        const cipher = createCipheriv("aes-256-gcm", this.key, iv);
        const ciphertext = Buffer.concat([
            cipher.update(plaintext, "utf-8"),
            cipher.final(),
        ]);

        const envelope: EncryptedEnvelope = {
            v: 1,
            iv: iv.toString("base64"),
            tag: cipher.getAuthTag().toString("base64"),
            data: ciphertext.toString("base64"),
        };
        return JSON.stringify(envelope);
    }

    private decrypt(raw: string): string {
        const envelope = JSON.parse(raw) as EncryptedEnvelope;
        if (envelope.v !== 1) {
            throw new Error(`Unsupported store version: ${String(envelope.v)}`);
        }

        const decipher = createDecipheriv(
            "aes-256-gcm",
            this.key,
            Buffer.from(envelope.iv, "base64"),
        );
        decipher.setAuthTag(Buffer.from(envelope.tag, "base64"));

        const plaintext = Buffer.concat([
            decipher.update(Buffer.from(envelope.data, "base64")),
            decipher.final(),
        ]);
        return plaintext.toString("utf8");
    }
}