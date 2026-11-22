import "dotenv/config";
import crypto from "node:crypto";
import { program } from "commander";
import db from "../db/database.ts";
import { apiClients as apiClientsTable } from "../db/schema.ts";

program
    .argument("<clientId>", "The clientId associated with this client")
    .argument("<description>", "A short description of the client")
    .option("--rotate", "Replace the token if it already exists", false)
    .option("--token <token>", "Use a given token instead of generating a new one")
    .parse();

const [clientId, description] = program.args;
const opts = program.opts<{ rotate: boolean, token?: string }>();

function generateToken(): { rawToken: string; tokenHash: string } {
    const rawToken = opts.token ?? crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    return { rawToken, tokenHash }
}

async function main() {
    const { rawToken, tokenHash } = generateToken();
    console.log(`DB_URL: ${process.env.DB_URL}`);

    try {
        const query = db.insert(apiClientsTable).values({
            clientId: clientId,
            token: rawToken,
            description: description,
        });

        if (opts.rotate) {
            await query.onConflictDoUpdate({
                target: apiClientsTable.clientId,
                set: { token: rawToken, description },
            });
            console.log(`Rotated token for "${clientId}":\n${rawToken}`);
        } else {
            await query;
            console.log(`Created client "${clientId}".\nBACKEND_API_TOKEN=${rawToken}`);
        }
    } catch (err: any) {
        if (err?.code === "SQLITE_CONSTRAINT_PRIMARYKEY" || err?.cause?.code === "SQLITE_CONSTRAINT_PRIMARYKEY") {
            console.error(`Client "${clientId}" already exists. Pass --rotate to issue a new token.`);
            process.exit(1);
        }
        console.error(err);
        process.exit(1);
    }
}

await main();