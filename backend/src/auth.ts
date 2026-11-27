import { WorkOS } from "@workos-inc/node";
import type { CookieOptions, NextFunction, Request, Response } from "express";
import { Router } from "express";

const clientId = process.env.WORKOS_CLIENT_ID!;
const cookiePassword = process.env.WORKOS_COOKIE_PASSWORD!;
const redirectUri = process.env.WORKOS_REDIRECT_URI!;

export const workos = new WorkOS(process.env.WORKOS_API_KEY, { clientId });

const SESSION_COOKIE = "wos-session";
const cookieOptions: CookieOptions = {
  path: "/",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

function loadSession(req: Request) {
  return workos.userManagement.loadSealedSession({
    sessionData: req.cookies[SESSION_COOKIE],
    cookiePassword,
  });
}

export async function withAuth(req: Request, res: Response, next: NextFunction) {
  const session = loadSession(req);
  const result = await session.authenticate();

  if (result.authenticated) {
    res.locals.user = result.user;
    return next();
  }

  if (result.reason === "no_session_cookie_provided") {
    return res.sendStatus(401);
  }

  try {
    const refreshed = await session.refresh();
    if (!refreshed.authenticated) {
      return res.sendStatus(401);
    }
    res.cookie(SESSION_COOKIE, refreshed.sealedSession, cookieOptions);
    return res.redirect(307, req.originalUrl);
  } catch {
    res.clearCookie(SESSION_COOKIE, cookieOptions);
    return res.sendStatus(401);
  }
}

export const authRouter = Router();

// Initiate login URI: must stay public at exactly /login.
authRouter.get("/login", (_req, res) => {
  const authorizationUrl = workos.userManagement.getAuthorizationUrl({
    provider: "authkit",
    redirectUri,
    clientId,
  });
  res.redirect(authorizationUrl);
});

authRouter.get(new URL(redirectUri).pathname, async (req, res) => {
  const code = req.query.code;
  if (typeof code !== "string") {
    res.status(400).send("No code provided");
    return;
  }

  try {
    const { sealedSession } = await workos.userManagement.authenticateWithCode({
      clientId,
      code,
      session: { sealSession: true, cookiePassword },
    });
    res.cookie(SESSION_COOKIE, sealedSession, cookieOptions);
    res.redirect("/");
  } catch (error) {
    console.error("WorkOS authentication failed", error);
    res.redirect("/login");
  }
});

authRouter.post("/logout", async (req, res) => {
  try {
    const url = await loadSession(req).getLogoutUrl();
    res.clearCookie(SESSION_COOKIE, cookieOptions);
    res.redirect(url);
  } catch {
    res.clearCookie(SESSION_COOKIE, cookieOptions);
    res.redirect("/login");
  }
});
