import express, { type Request, type Response } from "express";
import {generateLinkCode} from "../services.ts";
import db from "../db/database.ts";

export const frontendIdentitiesRouter = express.Router();

frontendIdentitiesRouter.post("/link-code", (req: Request, res: Response) => {
    const userId = req.userId;
    if (!userId) return res.sendStatus(401);
    const { code, expiresAt } = generateLinkCode(userId);

    return res.json({ code, expiresAt });
})
frontendIdentitiesRouter.get("/status", async (req: Request, res: Response) => {
    const userId = req.userId;
    if (!userId) return res.sendStatus(401);

    const existingLink = await db.query.externalIdentities.findFirst({
        where: { userId: { eq: userId }, provider: { eq: "telegram" } }
    });

    return res.status(200).json({
        telegramLinked: existingLink !== undefined
    });
})
