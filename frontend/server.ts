import express, { type Request, type Response, type NextFunction } from 'express';
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { createProxyMiddleware } from "http-proxy-middleware";
import winston from 'winston';

type Username = string;
type Password = string;

interface UserData {
    username: Username;
    password: Password;
    profilePicture?: Blob;
}

const usersVault = new Map<Username, UserData>();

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
    res.json({ users: Array.from(usersVault.keys()) });
});

app.post("/api/frontend/login", express.json(), async (req, res) => {
    const { username, password } = req.body;

    if (typeof username !== "string") {
        return res.status(STATUS_CODES.BAD_REQUEST).json({
            error: "Username not provided (or invalid)"
        });
    }

    const passwordToUse = password || usersVault.get(username);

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
                usersVault.set(username, password);
            }
        } else if (backendRes.status === STATUS_CODES.UNAUTHORIZED && usersVault.has(username)) {
            logger.error(`Removing ${username} from vault`);
            usersVault.delete(username);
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
            usersVault.set(username, {
                username: username,
                password: password
            });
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
    dropSessionCookie(req, res);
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
        usersVault.delete(username);
    }

    dropSessionCookie(req, res);
})

app.use("/", createProxyMiddleware({
    pathFilter: "/api/frontend/",
    target: backendTarget,
    changeOrigin: true,
    on: {
        error: (err, req, res) => {
            logger.error("Proxy error:", err);
        }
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

const server = app.listen(PORT, () => {
    logger.info(`Frontend running on http://localhost:${PORT}`);
    logger.info(`Proxying /api to backend at ${backendTarget}`);
});

process.on('uncaughtException', (err) => {
    logger.error("Uncaught Exception:", err);
    server.close((err) => {
        if (err) logger.error(`Uncaught Process Exception: ${err}`);
        process.exit(1);
    });
});

process.on('unhandledRejection', (reason) => {
    logger.error("Unhandled Rejection:", reason);
    process.exit(1);
});
