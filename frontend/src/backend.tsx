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

export type CanvasConnection = { saveFrame: (frame: Frame) => void; close: () => void };

/** Loads a canvas and keeps its frames in sync with the actor. */
export function openCanvas(
    id: string,
    on: { canvas: (canvas: Canvas) => void; frames: (frames: Frame[]) => void; status: (status: CanvasStatus) => void },
): CanvasConnection {
    let socket: WebSocket | undefined;
    let closed = false;
    let frames: Frame[] = [];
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
                frames = message.type === "canvas" ? message.frames : upsert(frames, message.frame);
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
            socket?.send(JSON.stringify({ type: "saveFrame", frame } satisfies CanvasClientMessage));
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
