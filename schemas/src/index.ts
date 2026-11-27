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
