import express, { type Request, type Response } from "express";
import {consumeLinkCode} from "../services.ts";
import db from "../db/database.ts";
import {externalIdentities} from "../db/schema.ts";
import {and, eq} from "drizzle-orm";

export const internalIdentitiesRouter = express.Router();

internalIdentitiesRouter.post("/link", async (req: Request, res: Response) => {
    const provider = req.apiClientId!;
    const { code, externalId } = req.body as { code?: string; externalId?: string };

    if (!code || !externalId) {
        return res.status(400).json({ error: "Missing code or externalId" });
    }

    const userId = consumeLinkCode(String(code));
    if (!userId) {
        return res.status(400).json({ error: "Invalid or expired code" });
    }

    await db
        .insert(externalIdentities)
        .values({
            provider,
            externalId: String(externalId),
            userId,
        })
        .onConflictDoUpdate({
            target: [externalIdentities.provider, externalIdentities.externalId],
            set: {userId}
        });

    const user = await db.query.users.findFirst({
        where: { id: { eq: userId } },
        columns: { username: true }
    });

    return res.json({
        linked: true,
        username: user?.username
    })
})

internalIdentitiesRouter.post("/unlink", async (req: Request, res: Response) => {
    const provider = req.apiClientId!;
    const { externalId } = req.body as { externalId?: string };

    if (!externalId) {
        return res.status(400).json({ error: "Missing externalId" });
    }

    const existingLink = await db.query.externalIdentities.findFirst({
        where: { provider: provider, externalId: externalId }
    });

    if (!existingLink) {
        return res.status(412).json({
            error: "There is nothing to be unlinked"
        });
    }

    const resultSet = await db
        .delete(externalIdentities)
        .where(and(
            eq(externalIdentities.externalId, externalId),
            eq(externalIdentities.provider, provider)
        ));

    if (resultSet.rowsAffected !== 1) {
        req.logger!.crit(`Uh oh! This should never have happened!!!! Deleted ${resultSet.rowsAffected} rows, when it should have been 1`);
        return res.status(500).json({
            error: "Something went wrong."
        });
    }

    return res.status(200).json({
        unlinked: true
    })
})