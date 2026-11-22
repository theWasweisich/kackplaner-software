// to be mounted under /users
import express, {type NextFunction, type Request, type Response} from "express";
import { hash, verify } from '@node-rs/argon2';
import {users as usersTable} from "../db/schema.ts";
import * as bodyParser from "body-parser";
import db from "../db/database.ts";
import { LibsqlError } from "@libsql/client";
import {Logger, loggers} from "winston";
import { Session } from 'express-session';
import {eq} from "drizzle-orm";

const usersRouter = express.Router();

type NewUser = typeof usersTable.$inferInsert;
type SelectedUser = typeof usersTable.$inferSelect;

const jsonParser = bodyParser.json({

});


usersRouter.get("/me", async (req: Request, res: Response, next: NextFunction) => {
    const logger = req.logger!;
    const userId = req.userId;
    if (!userId) return res.sendStatus(401);

    logger.info(`Requesting /me for ${userId}`);

    const users = await db.select().from(usersTable).where(eq(usersTable.id, userId));
    if (users.length !== 1) return res.sendStatus(401);
    const user = users[0];

    return res.json({
        id: user.id,
        username: user.username,
        displayName: user.displayName,
    });
});

export { usersRouter }
