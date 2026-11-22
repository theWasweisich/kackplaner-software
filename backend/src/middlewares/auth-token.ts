import { type Request, type Response, type NextFunction } from "express";
import db from "../db/database.ts";
import {eq} from "drizzle-orm";
import {STATUS_CODES} from "node:http";

export async function requireApiClient(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing or invalid token" });
    }

    const token = authHeader.split(" ")[1];

    const apiClient = await db.query.apiClients.findFirst({
        where: {
            token: {
                eq: token
            }
        }
    });

    if (!apiClient) {
        return res.status(401).json({ error: "Unauthorized token" });
    }

    req.apiClientId = apiClient.clientId;
    next();

}


async function parseExternalId(req: Request, externalId: string, res: Response, next: NextFunction) {
    const identity = await db.query.externalIdentities.findFirst({
        where: {
            provider: {eq: req.apiClientId},
            externalId: {eq: externalId}
        }
    });

    if (!identity) {
        return false;
    }

    req.userId = identity.userId;
    return true;
}

export async function resolveTargetUser(req: Request, res: Response, next: NextFunction) {
    const externalId = req.header("X-External-Id");
    const targetUserId = req.header("X-Target-User-Id");

    if (externalId) {
        const success = await parseExternalId(req, externalId, res, next);
        if (!success) {
            return res.status(404).json({
                error: "External identity not linked",
                code: "UNLINKED_IDENTITY"
            });
        }
        return next();
    }

    if (targetUserId) {
        const userId = Number.parseInt(targetUserId, 10);
        if (Number.isNaN(userId)) {
            return res.status(400).json({ error: "Invalid X-Target-User-Id" });
        }
        const user = await db.query.users.findFirst({
            where: { id: { eq: userId } }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        req.userId = userId;
        return next();
    }

    return res.status(400).json({
        error: "Missing X-External-Id or X-Target-User-Id header"
    })
}
