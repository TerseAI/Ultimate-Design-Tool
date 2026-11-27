import { z } from "zod";

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  profilePictureUrl: z.string().nullable(),
});
export type User = z.infer<typeof userSchema>;

export const meSchema = z.object({ user: userSchema, canManageTeam: z.boolean() });
export type Me = z.infer<typeof meSchema>;

export const widgetTokenSchema = z.object({ token: z.string() });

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

const frameGap = 100;

/** Where a new frame goes: to the right of the existing ones, lined up with the topmost. */
export function nextFramePosition(frames: Frame[]): { x: number; y: number } {
  if (!frames.length) return { x: 0, y: 0 };
  return { x: Math.max(...frames.map((f) => f.x + f.width)) + frameGap, y: Math.min(...frames.map((f) => f.y)) };
}

export const canvasDataSchema = z.object({ frames: frameSchema.array() });
export type CanvasData = z.infer<typeof canvasDataSchema>;

const framePositionSchema = { id: z.string(), x: z.number(), y: z.number() };

/** What a browser sends to the Canvas actor over its WebSocket. `moveFrame` is a live drag position and isn't saved. */
export const canvasClientMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("saveFrame"), frame: frameSchema }),
  z.object({ type: z.literal("moveFrame"), ...framePositionSchema }),
  z.object({ type: z.literal("deleteFrame"), id: z.string() }),
]);
export type CanvasClientMessage = z.infer<typeof canvasClientMessageSchema>;

/** What the Canvas actor sends back: every frame on connect, each frame as it's saved or deleted, and other people's drags. */
export const canvasServerMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("canvas"), frames: frameSchema.array() }),
  z.object({ type: z.literal("frame"), frame: frameSchema }),
  z.object({ type: z.literal("frameMoved"), ...framePositionSchema }),
  z.object({ type: z.literal("frameDeleted"), id: z.string() }),
]);
export type CanvasServerMessage = z.infer<typeof canvasServerMessageSchema>;
