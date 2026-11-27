import { canvasClientMessageSchema } from "@design-terse/schemas"
import { Actor, Ephemeral, type ActorContext, type ActorSocket } from "terse-sdk/actor"
import { drizzle, migrate } from "terse-sdk/drizzle"
import migrations from "./db/migrations/migrations.js"
import * as schema from "./db/schema.js"

export type Frame = { id: string; html: string; x: number; y: number; width: number; height: number }
export type CanvasData = { frames: Frame[] }

export type CanvasMetadata = { userId: string }
export type CanvasIncoming = { type: "saveFrame"; frame: Frame }
export type CanvasOutgoing = { type: "canvas"; frames: Frame[] } | { type: "frame"; frame: Frame }
type CanvasSocket = ActorSocket<CanvasMetadata, CanvasOutgoing>

export class Canvas extends Actor<CanvasMetadata, CanvasIncoming, CanvasOutgoing> {
    @Ephemeral
    #orm = drizzle(this.db, { schema })

    constructor(context: ActorContext) {
        super(context)
        migrate(this.db, migrations)
    }

    async getCanvas(): Promise<CanvasData> {
        return { frames: await this.#orm.select().from(schema.frames) }
    }

    /** Creates the frame, or replaces it if one with the same id exists. */
    async saveFrame(frame: Frame): Promise<void> {
        await this.#orm.insert(schema.frames).values(frame).onConflictDoUpdate({ target: schema.frames.id, set: frame })
        this.broadcast({ type: "frame", frame })
    }

    async onConnect(socket: CanvasSocket): Promise<void> {
        socket.send({ type: "canvas", ...(await this.getCanvas()) })
    }

    async onMessage(_socket: CanvasSocket, message: CanvasIncoming): Promise<void> {
        const parsed = canvasClientMessageSchema.safeParse(message)
        if (!parsed.success) return
        switch (parsed.data.type) {
            case "saveFrame":
                return this.saveFrame(parsed.data.frame)
        }
    }
}
