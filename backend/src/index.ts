import "./env";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { authRouter, withAuth } from "./auth";

const frontendUrl = "http://localhost:5173";

const app = express();
app.use(cors({ origin: frontendUrl, credentials: true }));
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use(authRouter);

app.get("/", (_req, res) => {
  res.redirect(frontendUrl);
});

app.get("/me", withAuth, (_req, res) => {
  res.json({ user: res.locals.user });
});

app.listen(3000, () => console.log("Listening on http://localhost:3000"));
