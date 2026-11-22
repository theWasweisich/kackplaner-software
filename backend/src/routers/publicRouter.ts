import express, { type Request, type Response } from "express";
import db from '../db/database.ts';
import { users as usersTable } from "../db/schema.ts";
import { eq } from "drizzle-orm";

export const publicRouter = express.Router();

publicRouter.get("/users/:username/avatar", async (req: Request, res: Response) => {
    const username = req.params.username;

    if (typeof username !== "string") {
        return res.sendStatus(400);
    }

    const [user] = await db
        .select({ profilePicture: usersTable.profilePicture })
        .from(usersTable)
        .where(eq(usersTable.username, username));

    if (!user?.profilePicture) {
        return res.sendStatus(404);
    }

    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.send(user.profilePicture);
})