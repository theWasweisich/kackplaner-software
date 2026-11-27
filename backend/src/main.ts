import { RedisStore } from "connect-redis";
import {createClient} from "redis";

import express, {type Request, type Response, type NextFunction} from 'express';
import session from "express-session";
import cors from 'cors';
import { logger } from "./logging.ts";
import client from 'prom-client';
import 'dotenv/config';
import {globalRouter} from "./routers/globalRouter.ts";
import {requireSession} from "./middlewares/session-cookie.ts";
import {requireApiClient, resolveTargetUser} from "./middlewares/auth-token.ts";
import {authRouter} from "./routers/authRouter.ts";
import {publicRouter} from "./routers/publicRouter.ts";
import { internalIdentitiesRouter } from './routers/internalIdentitiesRouter.ts';
import {frontendIdentitiesRouter} from "./routers/frontendIdentitiesRouter.ts";

const httpRequestDuration = new client.Histogram({
    name: "http_request_duration_seconds",
    help: "Duration of the HTTP requests in seconds",
    labelNames: ["method", "route"]
});

function startMonitoring(req: Request, res: Response, next: NextFunction) {
    const end = httpRequestDuration.startTimer();
    res.on("finish", () => {
        const routeStr = req.route ? req.route.path : req.path;
        end({method: req.method, route: routeStr});
    });
    next();
}

const BACKEND_PORT = process.env.BACKEND_PORT || "8090";
const FRONTEND_PORT = process.env.FRONTEND_PORT || "2222";

const isProd = process.env.NODE_ENV === "production";

let store: session.Store | undefined;

if (isProd) {
    const redisClient = createClient({
        url: process.env.REDIS_URL || "redis://127.0.0.1:6379",
    });

    redisClient.on("error", (err) => logger.error(`Redis Client Error: ${err}`))
    await redisClient.connect();

    store = new RedisStore({ client: redisClient });
}

const app = express();
app.use(session({
    secret: "keyboard cat",
    resave: false,
    saveUninitialized: false,
    store: store,
    cookie: {
        maxAge: 1000 * 60 * 60 * 24, // 1 day,
        httpOnly: true,
    }
}));


app.use(startMonitoring);
app.use(express.json());
app.use((req: Request, res: Response, next: NextFunction) => {
    req.logger = logger.child({
        requestId: req.headers["x-request-id"] || crypto.randomUUID(),
        path: req.path
    });
    req.logger.info({ method: req.method });
    next();
});

const allowedOrigins = [
    `http://localhost:${FRONTEND_PORT}`,
    `http://localhost:5173`,
    `http://127.0.0.1:${FRONTEND_PORT}`,
]

function dynamicCORSOriginSelection(origin: string | undefined, callback: (err: Error | null, origin?: boolean) => void) {
    if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
    } else {
        callback(new Error(`"${origin}" is not allowed by CORS`));
    }
}

app.use(cors({
    origin: dynamicCORSOriginSelection,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ['Content-Type', 'x-client-id', 'x-timestamp', 'x-signature'],
    credentials: true,
}));

app.get("/metrics", async (req, res) => {
    res.set("Content-Type", client.register.contentType);
    res.end(await client.register.metrics());
})

app.use("/api/frontend/users", authRouter);

app.use("/api/frontend", publicRouter);

app.use("/api/internal/identities", requireApiClient, internalIdentitiesRouter);
app.use("/api/frontend/identities", requireSession, frontendIdentitiesRouter);

app.use("/api/frontend", requireSession, globalRouter);
app.use("/api/internal", requireApiClient, resolveTargetUser, globalRouter);

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (req.logger) {
        req.logger!.error(`Unhandled error: ${err}`);
    }
    res.status(500).send("Something went wrong!");
})

const server = app.listen(BACKEND_PORT, () => {
    logger.info(`Listening on http://[::1]:${BACKEND_PORT}`);
});

process.on("uncaughtException", (err) => {
    logger.crit("Uncaught Exception:", err);
    server.close(async () => {
        process.exit(1);
    });
});

process.on("unhandledRejection", (reason) => {
    logger.crit("Unhandled rejection:", reason);
    server.close(async () => {
        process.exit(1);
    });
})

process.on("SIGTERM", () => {
    server.close(async () => {
        process.exit(0);
    })
})