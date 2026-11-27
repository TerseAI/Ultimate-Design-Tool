import { canvasClientMessageSchema } from "@design-terse/schemas"
import { eq } from "drizzle-orm"
import { Actor, Ephemeral, type ActorContext, type ActorSocket } from "terse-sdk/actor"
import { drizzle, migrate } from "terse-sdk/drizzle"
import migrations from "./db/migrations/migrations.js"
import * as schema from "./db/schema.js"

export type Frame = { id: string; html: string; x: number; y: number; width: number; height: number }
export type FramePosition = { id: string; x: number; y: number }
export type CanvasData = { frames: Frame[] }

export type Point = { x: number; y: number }
/** Who's on the other end of a connection, set by the backend when it prepares the WebSocket. */
export type CanvasMetadata = { userId: string; name: string; avatarUrl: string | null }
/** A connection to the canvas; `id` is the socket's. */
export type Peer = CanvasMetadata & { id: string }

export type CanvasIncoming =
    | { type: "saveFrame"; frame: Frame }
    | ({ type: "moveFrame" } & FramePosition)
    | { type: "deleteFrame"; id: string }
    | { type: "cursor"; position: Point | null }
export type CanvasOutgoing =
    | { type: "canvas"; frames: Frame[]; peers: Peer[]; selfId: string }
    | { type: "frame"; frame: Frame }
    | ({ type: "frameMoved" } & FramePosition)
    | { type: "frameDeleted"; id: string }
    | { type: "presence"; peers: Peer[] }
    | { type: "cursor"; peerId: string; position: Point | null }
type CanvasSocket = ActorSocket<CanvasMetadata, CanvasOutgoing>

// This is the representation of a Design Canvas. Each Canvas consists of a list of frames.
export class Canvas extends Actor<CanvasMetadata, CanvasIncoming, CanvasOutgoing> {
    @Ephemeral
    #orm = drizzle(this.db, { schema })

    // A little cache for every frame. Useful for websockets updates pre save (ex: dragging, only save on drop)
    @Ephemeral
    #frames = new Map<string, Frame>()

    constructor(context: ActorContext) {
        super(context)
        migrate(this.db, migrations)
        for (const frame of this.db.exec<Frame>("SELECT id, html, x, y, width, height FROM frames")) {
            this.#frames.set(frame.id, frame)
        }
    }

    async getCanvas(): Promise<CanvasData> {
        return { frames: [...this.#frames.values()] }
    }

    async getFrame(id: string): Promise<Frame | null> {
        return this.#frames.get(id) ?? null
    }

    async saveFrame(frame: Frame): Promise<void> {
        this.#frames.set(frame.id, frame)
        await this.#orm.insert(schema.frames).values(frame).onConflictDoUpdate({ target: schema.frames.id, set: frame })
        this.broadcast({ type: "frame", frame })
    }

    async deleteFrame(id: string): Promise<void> {
        this.#frames.delete(id)
        await this.#orm.delete(schema.frames).where(eq(schema.frames.id, id))
        this.broadcast({ type: "frameDeleted", id })
    }

    // Everytime someone connects via websocket, send down the current state of the canvas and who's here, and tell everyone else they joined
    async onConnect(socket: CanvasSocket): Promise<void> {
        const peers = await this.#peers()
        socket.send({ type: "canvas", ...(await this.getCanvas()), peers, selfId: socket.id })
        this.broadcast({ type: "presence", peers }, { except: socket })
    }

    async onDisconnect(): Promise<void> {
        this.broadcast({ type: "presence", peers: await this.#peers() })
    }

    // Presence comes straight from the live connections, so it can't drift even if an onDisconnect is missed
    async #peers(): Promise<Peer[]> {
        return (await this.getConnections()).map((socket) => ({ id: socket.id, ...socket.metadata }))
    }

    async onMessage(socket: CanvasSocket, message: CanvasIncoming): Promise<void> {
        const parsed = canvasClientMessageSchema.safeParse(message)
        if (!parsed.success) return
        switch (parsed.data.type) {
            case "saveFrame":
                return this.saveFrame(parsed.data.frame)
            case "moveFrame": {
                const { id, x, y } = parsed.data
                const frame = this.#frames.get(id)
                if (!frame) return
                this.#frames.set(id, { ...frame, x, y })
                return this.broadcast({ type: "frameMoved", id, x, y }, { except: socket })
            }
            case "deleteFrame":
                return this.deleteFrame(parsed.data.id)
            case "cursor":
                return this.broadcast({ type: "cursor", peerId: socket.id, position: parsed.data.position }, { except: socket })
        }
    }
}
