import "./env";
import { createCanvasSchema } from "@design-terse/schemas";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { actors } from "../generated/index.js";
import { authRouter, withAuth } from "./auth";
import { prisma } from "./db";
import { mcpRouter } from "./mcp";

const frontendUrl = "http://localhost:5173";

const app = express();
app.use(cors({ origin: frontendUrl, credentials: true }));
app.use(cookieParser());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use(authRouter);
app.use(mcpRouter);

app.get("/", (_req, res) => {
  res.redirect(frontendUrl);
});

app.get("/me", withAuth, (_req, res) => {
  res.json({ user: res.locals.user });
});

app.get("/canvases", withAuth, async (_req, res) => {
  const canvases = await prisma.canvas.findMany({
    where: { members: { some: { userId: res.locals.user.id } } },
    orderBy: { updatedAt: "desc" },
  });
  res.json({ canvases });
});

app.post("/canvases", withAuth, async (req, res) => {
  const parsed = createCanvasSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message });
    return;
  }
  const canvas = await prisma.canvas.create({
    data: { ...parsed.data, members: { create: { userId: res.locals.user.id } } },
  });
  res.status(201).json({ canvas });
});

app.get<{ id: string }>("/canvases/:id", withAuth, async (req, res) => {
  const userId = res.locals.user.id;
  const canvas = await prisma.canvas.findFirst({ where: { id: req.params.id, members: { some: { userId } } } });
  if (!canvas) {
    res.sendStatus(404);
    return;
  }
  const { websocketUrl } = await actors.Canvas.prepareWebsocket({ actorId: canvas.id, metadata: { userId } });
  res.json({ canvas, websocketUrl });
});

app.delete<{ id: string }>("/canvases/:id", withAuth, async (req, res) => {
  const { count } = await prisma.canvas.deleteMany({
    where: { id: req.params.id, members: { some: { userId: res.locals.user.id } } },
  });
  res.sendStatus(count ? 204 : 404);
});

app.listen(3000, () => console.log("Listening on http://localhost:3000"));
