import { sqliteTable, foreignKey, primaryKey, unique, integer, text, blob } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
export const events = sqliteTable("events", {
    id: integer().primaryKey(),
    title: text(),
    start: text(),
    microlax: integer(),
    userId: integer().references(() => users.id),
});
export const apiClients = sqliteTable("api_clients", {
    clientId: text("client_id").primaryKey(),
    token: text("token").notNull(),
    description: text(),
    createdAt: text("created_at").default(sql.raw(`CURRENT_TIMESTAMP`)),
});
export const users = sqliteTable("users", {
    id: integer().primaryKey(),
    username: text(),
    profilePicture: blob("profile_picture", { mode: "buffer" }),
    displayName: text("display_name"),
    password: text().notNull(),
}, (table) => [unique("users_username_unique").on(table.username),
]);
export const externalIdentities = sqliteTable("external_identities", {
    provider: text("provider").notNull(),
    externalId: text("external_id").notNull(),
    userId: integer("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    createdAt: text("created_at").default(sql.raw(`CURRENT_TIMESTAMP`)),
}, (table) => [
    primaryKey({ columns: [table.provider, table.externalId] }),
]);
