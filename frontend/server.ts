import express, { type Request, type Response } from 'express';
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import {createProxyMiddleware, responseInterceptor} from "http-proxy-middleware";
import winston from 'winston';
import {EncryptedJsonStore} from "./profilesStorage.js";
import {Server} from "node:http";

type Username = string;
type Password = string;

interface UserData {
    username: Username;
    password: Password;
    hasProfilePicture?: boolean;
    profilePicture?: Blob;
}

class UsersVault {
    private readonly vault: Map<Username, UserData> = new Map<Username, UserData>();
    private readonly storage: EncryptedJsonStore<UserData[]>;

    constructor(vaultFilePath: string, vaultKey: string) {
        this.storage = new EncryptedJsonStore(
            vaultFilePath,
            vaultKey,
            { onError: this.onError }
        );
    }

    public async loadValues() {
        const res = await this.storage.load();
        if (!res) {
            logger.error("Loaded 0 users!");
            return this;
        }
        for (let userData of res) {
            this.vault.set(userData.username, userData);
        }
        logger.info(`Loaded ${this.size} users`);
        return this;
    }

    private async persist(): Promise<void> {
        try {
            await this.storage.save(Array.from(this.vault.values()));
        } catch (e) {
            this.onError("Failed to persist vault to disk", e);
        }
    }

    private onError(message: string, data: any) {
        logger.error(`Vault Error: ${message} (${data})`);
    }

    public get size(): number {
        return this.vault.size;
    }
    public usernames(): Username[] {
        return Array.from(this.vault.keys());
    }
    public getPassword(username: Username): Password | undefined {
        return this.vault.get(username)?.password;
    }
    public async set(username: Username, password: Password): Promise<this> {
        this.vault.set(username, { username, password });
        await this.persist();
        return this;
    }
    public has(username: Username): boolean {
        return this.vault.has(username);
    }
    public async delete(username: Username): Promise<boolean> {
        const deleted = this.vault.delete(username);
        if (deleted) {
            await this.persist();
        }
        return deleted;
    }
}

const logger = winston.createLogger({
    level: "info",
    format: winston.format.combine(
        winston.format.errors({ stack: true }),
        winston.format.timestamp(),
        winston.format.json()
    ),
    transports: [
        new winston.transports.Console()
    ]
});

const __filename = fileURLToPath(import.meta.url);

const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.FRONTEND_PORT || 2222;

const BACKEND_PORT = process.env.BACKEND_PORT || 8090;
const backendTarget = `http://localhost:${BACKEND_PORT}`;
const VAULT_FILE = process.env.BFF_PROFILES_FILE || path.join(__dirname, "data", "bff-profiles.json.enc");
const VAULT_KEY = process.env.BFF_STORAGE_KEY || "";

const usersVault = await new UsersVault(
    VAULT_FILE,
    VAULT_KEY
).loadValues();

const STATUS_CODES = {
    SUCCESS: 200,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    SERVER_ERROR: 500,
}

async function dropSessionCookie(req: Request, res: Response) {
    try {
        const backendRes = await fetch(backendTarget + "/api/frontend/users/logout", {
            method: "POST",
            headers: { 'cookie': req.headers.cookie || '' }
        });
        translateHeaders(backendRes.headers, res);
        const resText = await backendRes.text();
        res.status(backendRes.status).send(resText);
    } catch (e) {
        logger.error(`Logout proxy error: ${e}`);
        res.sendStatus(STATUS_CODES.SERVER_ERROR);
    }
}

function translateHeaders(headers: Headers, response: Response) {
    const doNotForwardHeaderKeys = [
        'content-length',
        'transfer-encoding',
        'content-encoding',
        'connection',
        'keep-alive'
    ];

    headers.forEach((value, key) => {
        if (doNotForwardHeaderKeys.includes(key.toLowerCase())) return;
        response.setHeader(key, value);
    });
}

app.use((req, res, next) => {
    logger.info(`Request: ${req.method} ${req.url}`);
    next();
});

app.get("/api/frontend/list-users", async (req, res) => {
    logger.info(`There are ${usersVault.size} users`)
    res.json({ users: Array.from(usersVault.usernames()) });
});

app.post("/api/frontend/login", express.json(), async (req, res) => {
    const { username, password } = req.body;

    if (typeof username !== "string") {
        return res.status(STATUS_CODES.BAD_REQUEST).json({
            error: "Username not provided (or invalid)"
        });
    }

    const passwordToUse = password || usersVault.getPassword(username);

    if (!passwordToUse) {
        return res.status(STATUS_CODES.BAD_REQUEST).json({
            error: "Password required"
        });
    }

    logger.info("Trying login");

    const backendReq = new Request(backendTarget + "/api/frontend/users/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            username,
            password: passwordToUse
        }),
        signal: req.signal
    })

    try {
        const backendRes = await fetch(backendReq);
        logger.info("Backend Res is here!");
        if (backendRes.ok) {
            if (password) {
                logger.info(`Setting vault for ${username}`);
                await usersVault.set(username, password);
            }
        } else if (backendRes.status === STATUS_CODES.UNAUTHORIZED && usersVault.has(username)) {
            logger.error(`Removing ${username} from vault`);
            await usersVault.delete(username);
        }

        translateHeaders(backendRes.headers, res);

        const responseBody = await backendRes.text();
        return res.status(backendRes.status).send(responseBody);
    } catch (e) {
        logger.error(`Login proxy error: ${e}`);
        return res.sendStatus(STATUS_CODES.SERVER_ERROR);
    }
});

app.post("/api/frontend/register", express.json(), async (req: Request, res: Response) => {
    const { username, password } = req.body;

    if (typeof username !== "string") {
        return res.status(STATUS_CODES.BAD_REQUEST).json({
            error: "Username not provided (or invalid)"
        });
    }
    if (typeof password !== "string") {
        return res.status(STATUS_CODES.BAD_REQUEST).json({
            error: "Password not provided (or invalid)"
        });
    }

    const backendReq = new Request(backendTarget + "/api/frontend/users/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            username,
            password
        }),
        signal: req.signal
    });

    try {
        const backendRes = await fetch(backendReq);

        if (backendRes.ok) {
            await usersVault.set(username, password);
        }

        translateHeaders(backendRes.headers, res);

        const responseBody = await backendRes.text();
        res.status(backendRes.status).send(responseBody);
    } catch (e) {
        logger.error("Error during registration");
        res.sendStatus(STATUS_CODES.SERVER_ERROR);
    }
})

app.post("/api/frontend/end-session", express.json(), async (req: Request, res: Response) => {
    await dropSessionCookie(req, res);
});

app.post("/api/frontend/logout", express.json(), async (req, res)=>  {
    const { username } = req.body;

    if (typeof username !== "string") {
        return res.status(STATUS_CODES.BAD_REQUEST).json({
            error: "Username invalid"
        });
    }

    if (username) {
        logger.info(`Deleting vault for ${username}`);
        await usersVault.delete(username);
    }

    await dropSessionCookie(req, res);
})

app.use("/", createProxyMiddleware({
    pathFilter: "/api/frontend/",
    target: backendTarget,
    changeOrigin: true,
    selfHandleResponse: true,
    on: {
        error: (err, req, res) => {
            logger.error("Proxy error:", err);
        },
        proxyRes: responseInterceptor(async (responseBuffer, proxyRes, req, res) => {

            return responseBuffer;
        })
    }
}))

const distPath = path.join(__dirname, 'dist');

app.use(express.static(distPath));
app.get(/(.*)/, (req, res) => {
    logger.warn(`Cannot get ${req.path}`)
    res.status(404).json({
        error: "Not found"
    });
});

const server: Server = await start();

async function start() {
    return app.listen(PORT, () => {
        logger.info(`Frontend running on http://localhost:${PORT}`);
        logger.info(`Proxying /api to backend at ${backendTarget}`);
    });
}

process.on('uncaughtException', (err) => {
    logger.error("Uncaught Exception:", err);
    server?.close((err) => {
        if (err) logger.error(`Uncaught Process Exception: ${err}`);
        process.exit(1);
    });
});

process.on('unhandledRejection', (reason) => {
    logger.error("Unhandled Rejection:", reason);
    process.exit(1);
});
