import express, {type NextFunction, type Request, type Response} from "express";
import {eq} from "drizzle-orm";
import db from "../db/database.ts";
import { parseDisplayName } from "../validators/displayName.ts";
import {users as usersTable} from "../db/schema.ts";
import { normalizeAvatar } from "../generators/avatarGeneration.ts";

const usersRouter = express.Router();

const MAX_DISPLAY_NAME_LENGTH = 50;

const jsonParser = express.json();
const rawImageParser = express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "5mb",
});

usersRouter.get("/me", async (req: Request, res: Response, next: NextFunction) => {
    const logger = req.logger!;
    const userId = req.userId;
    if (!userId) return res.sendStatus(401);

    logger.info(`Requesting /me for ${userId}`);

    const user = await db.query.users.findFirst({
        where: {
            id: userId
        },
        columns: {
            id: true,
            username: true,
            displayName: true,
        }
    });

    if (user === undefined) {
        return res.status(401).json({
            "error": `Unable to find user associated with id ${userId}`
        });
    }

    return res.json({
        id: user.id,
        username: user.username,
        displayName: user.displayName,
    });
});

usersRouter.patch("/me", jsonParser, async (req: Request, res: Response) => {
    const logger = req.logger;
    const userId = req.userId;
    if (!userId) return res.sendStatus(401);

    const parsed = parseDisplayName(req.body?.displayName);
    if (!parsed.ok) {
        return res.status(400).json({error: parsed.error});
    }

    logger.info(`Updating displayName for user ${userId}`);

    const updated = await db
        .update(usersTable)
        .set({ displayName: parsed.value })
        .where(eq(usersTable.id, userId))
        .returning({
            id: usersTable.id,
            username: usersTable.username,
            displayName: usersTable.displayName,
        });

    if (updated.length !== 1) return res.sendStatus(404);

    return res.json(updated[0]);
});

usersRouter.put("/me/profile-picture", rawImageParser, async (req: Request, res: Response) => {
    const logger = req.logger;
    const userId = req.userId;
    if (!userId) return res.sendStatus(401);

    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({
            error: "Image body required"
        });
    }

    let avatarBuffer: Buffer;
    try {
        avatarBuffer = await normalizeAvatar(req.body);
    } catch (e) {
        logger.warn(`Invalid image uploaded by user ${userId}`, { error: e });
        return res.status(415).json({ error: "Unsupported or invalid image" });
    }

    logger.info(
        `Updating profile picture for user ${userId} (${avatarBuffer.length} bytes)`
    );

    const updated = await db
        .update(usersTable)
        .set({ profilePicture: avatarBuffer })
        .where(eq(usersTable.id, userId))
        .returning({ id: usersTable.id });

    if (updated.length !== 1) return res.sendStatus(404);

    return res.status(201).json({
        updated: true
    });
});

export { usersRouter }
