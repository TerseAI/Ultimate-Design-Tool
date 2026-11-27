import { real, sqliteTable, text } from "drizzle-orm/sqlite-core"

export const frames = sqliteTable("frames", {
    id: text().primaryKey(),
    html: text().notNull(),
    x: real().notNull(),
    y: real().notNull(),
})
