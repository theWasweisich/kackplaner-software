import express, { type NextFunction, type Request, type Response} from "express";
import db from "../db/database.ts";
import {users as usersTable} from "../db/schema.ts";
import {eq} from "drizzle-orm";
import type {Logger} from "winston";
import {hash, verify} from "@node-rs/argon2";
import {LibsqlError} from "@libsql/client";
import {generateAvatar} from "../generators/avatarGeneration.ts";

const authRouter = express.Router();

type NewUser = typeof usersTable.$inferInsert;
type SelectedUser = typeof usersTable.$inferSelect;

async function insertUser(user: NewUser) {
    return await db
        .insert(usersTable)
        .values(user)
        .returning({ id: usersTable.id });
}

async function isUsernameAvailable(username: string): Promise<boolean> {

    try {
        const result = await db
            .select()
            .from(usersTable)
            .where(eq(usersTable.username, username));
        return result.length === 0;
    } catch (e) {}

    return false;
}

async function registerUser(validatedUsername: string, validatedPassword: string, logger: Logger) {

    const hashingPromise = hash(validatedPassword);
    const avatarPromise = generateAvatar(validatedUsername);

    const [hashedPassword, avatarBuffer] = await Promise.all([
        hashingPromise,
        avatarPromise
    ]);

    logger.info(`Generated Avatar! ${avatarBuffer.byteLength} bytes`)

    try {
        const resultSet = await insertUser({
            username: validatedUsername,
            password: hashedPassword,
            profilePicture: avatarBuffer
        });
        return resultSet[0].id;
    } catch (e) {
        if (e instanceof LibsqlError && e.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return false;
        }
        logger.error(`Error during user insertion. ${e}`);
        return false;
    }
}

async function userLogin(username: string, password: string, logger: Logger, signal: AbortSignal): Promise<SelectedUser | undefined> {
    const users = await db.select().from(usersTable).where(eq(usersTable.username, username));
    if (users.length == 0) { return; }
    const isPasswordValid = await verify(users[0].password, password, null, signal);
    if (isPasswordValid) return users[0];
    logger.warn(`User login failed for user: ${username}`);
}


authRouter.post("/register", express.json(), async (req: Request, res: Response) => {
    const logger = req.logger!;
    if (!req.body || !req.body.username || !req.body.password) return res.sendStatus(400);
    const username = req.body.username;
    const password = req.body.password;

    if (typeof username !== "string") return res.sendStatus(400);
    if (typeof password !== "string") return res.sendStatus(400);


    const usernameRegex = /^(?=.{3,20}$)(?![_.-])(?!.*[_.-]{2})[a-zA-Z0-9_-]+([^._-])$/
    const regexRes = usernameRegex.exec(username);
    if (regexRes == null) return res.sendStatus(400);
    const usernameSafe = regexRes[0];
    if (username !== usernameSafe) return res.status(400).end("Invalid username provided");

    if (!await isUsernameAvailable(usernameSafe)) {
        return res.sendStatus(409);
    }

    const registrationSuccess = await registerUser(usernameSafe, password, logger);

    if (!registrationSuccess) {
        return res.status(400).end("Could not register user");
    }
    const user = await userLogin(usernameSafe, password, logger, req.signal);

    if (user) {
        req.session.userId = user.id;
        return res.sendStatus(200);
    }
    return res.sendStatus(500);
});

authRouter.post("/login", express.json(), async (req: Request, res: Response, next: NextFunction) => {
    const logger = req.logger!;
    if (!req.body) {
        logger.warn(`Request body: ${req.body}`);
        return res.status(400).send("No body provided");
    } else if (!req.body.username) {
        return res.status(400).send("No username provided");
    } else if (!req.body.password) {
        return res.status(400).send("No password provided");
    }
    const username = req.body.username;
    const password = req.body.password;

    if (typeof username !== "string") return res.status(400).send("Username malformed");
    if (typeof password !== "string") return res.status(400).send("Password malformed");

    const user = await userLogin(username, password, logger, req.signal);

    if (!user) return res.sendStatus(401);

    req.session.regenerate(function (err) {
        if (err) return next(err);

        req.session.userId = user.id;

        req.session.save(function (err) {
            if (err) next(err);
            res.status(200).send("Successfully logged in");
        });
    })
});

authRouter.post("/logout", async (req: Request, res: Response, next: NextFunction) => {

    req.session.userId = undefined;

    req.session.save((err) => {
        if (err) next(err);

        req.session.regenerate((err) => {
            if (err) return next(err);
            res.status(200).send("Logged out");
        })
    })
});

export { authRouter }