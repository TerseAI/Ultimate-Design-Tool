import axios, { isAxiosError } from "axios";
import {
    canvasSchema,
    canvasServerMessageSchema,
    type Canvas,
    type CanvasClientMessage,
    type Frame,
} from "@design-terse/schemas";

export const backendUrl = "http://localhost:3000";

const backend = axios.create({
    baseURL: backendUrl,
    withCredentials: true,
});

export default backend;

export type CanvasStatus = "loading" | "open" | "closed" | "not-found" | "failed";

export type CanvasConnection = {
    saveFrame: (frame: Frame) => void;
    /** Shares a live drag position with everyone else on the canvas, at most every 50ms. Doesn't save. */
    moveFrame: (id: string, position: { x: number; y: number }) => void;
    deleteFrame: (id: string) => void;
    close: () => void;
};

const moveInterval = 50;

/** Loads a canvas and keeps its frames in sync with the actor. */
export function openCanvas(
    id: string,
    on: { canvas: (canvas: Canvas) => void; frames: (frames: Frame[]) => void; status: (status: CanvasStatus) => void },
): CanvasConnection {
    let socket: WebSocket | undefined;
    let closed = false;
    let frames: Frame[] = [];
    let lastMove = 0;
    const send = (message: CanvasClientMessage) => socket?.send(JSON.stringify(message));
    backend
        .get(`/canvases/${id}`)
        .then((res) => {
            if (closed) return;
            on.canvas(canvasSchema.parse(res.data.canvas));
            socket = new WebSocket(res.data.websocketUrl);
            socket.onopen = () => on.status("open");
            socket.onclose = () => on.status("closed");
            socket.onmessage = (event) => {
                const message = canvasServerMessageSchema.parse(JSON.parse(event.data));
                switch (message.type) {
                    case "canvas":
                        frames = message.frames;
                        break;
                    case "frame":
                        frames = upsert(frames, message.frame);
                        break;
                    case "frameMoved":
                        frames = frames.map((f) => (f.id === message.id ? { ...f, x: message.x, y: message.y } : f));
                        break;
                    case "frameDeleted":
                        frames = frames.filter((f) => f.id !== message.id);
                        break;
                }
                on.frames(frames);
            };
        })
        .catch((error) => {
            if (!closed) on.status(isAxiosError(error) && error.response?.status === 404 ? "not-found" : "failed");
        });
    return {
        saveFrame: (frame) => {
            frames = upsert(frames, frame);
            on.frames(frames);
            send({ type: "saveFrame", frame });
        },
        moveFrame: (id, position) => {
            const now = performance.now();
            if (now - lastMove < moveInterval) return;
            lastMove = now;
            send({ type: "moveFrame", id, ...position });
        },
        deleteFrame: (id) => {
            frames = frames.filter((f) => f.id !== id);
            on.frames(frames);
            send({ type: "deleteFrame", id });
        },
        close: () => {
            closed = true;
            if (socket) socket.onclose = null;
            socket?.close();
        },
    };
}

function upsert(frames: Frame[], frame: Frame): Frame[] {
    return frames.some((f) => f.id === frame.id) ? frames.map((f) => (f.id === frame.id ? frame : f)) : [...frames, frame];
}
