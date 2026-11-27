import { z } from "zod";

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
});
export type User = z.infer<typeof userSchema>;

export const canvasSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type Canvas = z.infer<typeof canvasSchema>;

export const createCanvasSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name for your canvas.")
    .max(100, "Keep the name under 100 characters."),
});
export type CreateCanvas = z.infer<typeof createCanvasSchema>;

export const frameSchema = z.object({
  id: z.string(),
  html: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
});
export type Frame = z.infer<typeof frameSchema>;

export const canvasDataSchema = z.object({ frames: frameSchema.array() });
export type CanvasData = z.infer<typeof canvasDataSchema>;

/** What a browser sends to the Canvas actor over its WebSocket. */
export const canvasClientMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("saveFrame"), frame: frameSchema }),
]);
export type CanvasClientMessage = z.infer<typeof canvasClientMessageSchema>;

/** What the Canvas actor sends back: every frame on connect, then each frame as it's saved. */
export const canvasServerMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("canvas"), frames: frameSchema.array() }),
  z.object({ type: z.literal("frame"), frame: frameSchema }),
]);
export type CanvasServerMessage = z.infer<typeof canvasServerMessageSchema>;
