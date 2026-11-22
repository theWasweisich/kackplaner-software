import crypto from "node:crypto";

class PendingLink {
    private _userId: number;
    private _expiresAt: number;

    constructor(userId: number, timeToLiveMs: number) {
        this._userId = userId;
        this._expiresAt = Date.now() + timeToLiveMs;
    }

    public get userId() {
        return this._userId;
    }

    public get expiresAt() {
        return this._expiresAt;
    }

    public isExpired() {
        return this.expiresAt <= Date.now();
    }
}

function secondsToMilliseconds(seconds: number): number {
    return seconds * 60 * 1000;
}

const CODE_TTL_MS = secondsToMilliseconds(5);
const pendingCodes = new Map<string, PendingLink>();

export function generateLinkCode(userId: number): { code: string; expiresAt: number; } {
    const now = Date.now();

    for (const [existingCode, entry] of pendingCodes.entries()) {
        if (entry.isExpired() || entry.userId === userId) {
            pendingCodes.delete(existingCode);
        }
    }

    let code: string;
    do {
        code = crypto.randomInt(100_000, 1_000_000).toString();
    } while (pendingCodes.has(code));

    const newEntry = new PendingLink(userId, CODE_TTL_MS);
    pendingCodes.set(code, newEntry);

    return { code, expiresAt: newEntry.expiresAt }
}

export function consumeLinkCode(code: string): number | null {
    const entry = pendingCodes.get(code.trim());
    if (!entry) return null;

    pendingCodes.delete(code.trim());

    if (entry.isExpired()) return null;
    return entry.userId;
}