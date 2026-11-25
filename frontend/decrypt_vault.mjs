import { createDecipheriv } from "node:crypto";
import { readFile } from "node:fs/promises";

const filePath = process.argv[2] || process.env.BFF_PROFILES_FILE;
const keyHex = process.argv[3] || process.env.BFF_STORAGE_KEY;

if (!filePath || !keyHex) {
    console.error("Usage: node decrypt-vault.mjs <vault-file> <64-char-hex-key>");
    console.error("   or: node --env-file=/opt/kackplaner.env decrypt-vault.mjs");
    process.exit(1);
}

if (!/^[0-9a-fA-F]{64}$/.test(keyHex)) {
    console.error("Error: key must be a 64-character hex string (32 bytes).");
    process.exit(1);
}

try {
    const raw = await readFile(filePath, "utf8");
    const envelope = JSON.parse(raw);

    if (envelope.v !== 1) {
        throw new Error(`Unsupported vault version: ${String(envelope.v)}`);
    }

    const decipher = createDecipheriv(
        "aes-256-gcm",
        Buffer.from(keyHex, "hex"),
        Buffer.from(envelope.iv, "base64"),
    );
    decipher.setAuthTag(Buffer.from(envelope.tag, "base64"));

    const plaintext = Buffer.concat([
        decipher.update(Buffer.from(envelope.data, "base64")),
        decipher.final(),
    ]).toString("utf8");

    console.log(JSON.stringify(JSON.parse(plaintext), null, 2));
} catch (err) {
    console.error("Failed to decrypt vault:", err.message);
    process.exit(1);
}