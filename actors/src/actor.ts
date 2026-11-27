import { Actor, Ephemeral, type ActorContext, type ActorSocket } from "terse-sdk/actor"
import { drizzle, migrate } from "terse-sdk/drizzle"
import migrations from "./db/migrations/migrations.js"
import * as schema from "./db/schema.js"

export type Frame = { id: string; html: string; x: number; y: number }
export type CanvasData = { frames: Frame[] }

export type CanvasMetadata = { userId: string }
export type CanvasIncoming = CanvasData
export type CanvasOutgoing = CanvasData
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

    async saveCanvas(canvas: CanvasData): Promise<void> {
        await this.#orm.transaction(async tx => {
            await tx.delete(schema.frames)
            if (canvas.frames.length > 0) await tx.insert(schema.frames).values(canvas.frames)
        })
        this.broadcast(canvas)
    }

    async onConnect(socket: CanvasSocket): Promise<void> {
        socket.send(await this.getCanvas())
    }

    async onMessage(socket: CanvasSocket, canvas: CanvasIncoming): Promise<void> {
        await this.saveCanvas(canvas)
    }
}
