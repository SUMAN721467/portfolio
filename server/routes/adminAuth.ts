import { Router } from "express";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  resolveAdminFromRequest,
  verifyFixedAdminCredentials,
} from "../lib/auth.js";
import { checkRateLimit, hashIp } from "../lib/rateLimit.js";

export const adminAuthRouter = Router();

const loginSchema = z.object({
  id: z.string().trim().min(1, "Admin ID is required."),
  password: z.string().min(1, "Password is required."),
});

adminAuthRouter.post("/login", (req, res) => {
  const forwardedFor = req.headers["x-forwarded-for"];
  const rawIp =
    typeof forwardedFor === "string"
      ? forwardedFor.split(",")[0]?.trim()
      : req.ip;
  const ipHash = hashIp(rawIp || "unknown");

  const limit = checkRateLimit(`admin_login:${ipHash}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    res.setHeader("Retry-After", String(limit.retryAfterSeconds));
    res.status(429).json({
      error: "Too many login attempts. Please wait a few minutes and try again.",
    });
    return;
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid login input.",
    });
    return;
  }

  const ok = verifyFixedAdminCredentials(parsed.data.id, parsed.data.password);
  if (!ok) {
    res.status(401).json({ error: "Invalid Admin ID or password." });
    return;
  }

  const token = createAdminSessionToken(parsed.data.id.trim());
  const isProd = process.env.NODE_ENV === "production";

  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    ok: true,
    admin: { id: parsed.data.id.trim(), label: `Admin ID: ${parsed.data.id.trim()}` },
  });
});

adminAuthRouter.post("/logout", (_req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});

adminAuthRouter.get("/me", async (req, res) => {
  const admin = await resolveAdminFromRequest(req);
  if (!admin) {
    res.status(401).json({ authenticated: false });
    return;
  }
  res.json({ authenticated: true, admin });
});
