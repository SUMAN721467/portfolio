import { Router } from "express";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  SESSION_TTL_MS,
  createAdminSessionToken,
  hashAdminPassword,
  requireAdmin,
  resolveAdminFromRequest,
  verifyAdminCredentials,
} from "../lib/auth.js";
import { getSupabaseAdmin } from "../lib/supabase.js";
import { checkRateLimit, hashIp } from "../lib/rateLimit.js";

export const adminAuthRouter = Router();

const loginSchema = z.object({
  id: z.string().trim().min(1, "Admin ID is required."),
  password: z.string().min(1, "Password is required."),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters long.")
      .max(128, "New password must be 128 characters or fewer."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from your current password.",
    path: ["newPassword"],
  });

adminAuthRouter.post("/login", async (req, res) => {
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

  const ok = await verifyAdminCredentials(parsed.data.id, parsed.data.password);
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
    maxAge: SESSION_TTL_MS,
  });

  res.json({
    ok: true,
    admin: { id: parsed.data.id.trim(), label: `Admin ID: ${parsed.data.id.trim()}` },
  });
});

adminAuthRouter.post("/change-password", requireAdmin, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid password update input.",
    });
    return;
  }

  const configuredId = process.env.ADMIN_LOGIN_ID?.trim();
  if (!configuredId) {
    res.status(400).json({
      error: "ADMIN_LOGIN_ID environment variable is not configured on the server.",
    });
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({
      error: "Supabase service credentials are required to store the updated password.",
    });
    return;
  }

  const currentValid = await verifyAdminCredentials(
    configuredId,
    parsed.data.currentPassword
  );
  if (!currentValid) {
    res.status(401).json({ error: "Current password is incorrect." });
    return;
  }

  const passwordHash = hashAdminPassword(parsed.data.newPassword);
  const { error } = await supabase
    .from("admin_credentials")
    .upsert(
      {
        login_id: configuredId,
        password_hash: passwordHash,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "login_id" }
    );

  if (error) {
    const isMissingTable =
      error.code === "42P01" ||
      error.message.toLowerCase().includes("does not exist") ||
      error.message.toLowerCase().includes("could not find the table");

    res.status(400).json({
      error: isMissingTable
        ? "Run supabase/migrations/0007_admin_credentials.sql in your Supabase SQL Editor first to enable password changes from Admin."
        : error.message,
    });
    return;
  }

  // Refresh the signed 24h session cookie for the administrator
  const token = createAdminSessionToken(configuredId);
  const isProd = process.env.NODE_ENV === "production";
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: SESSION_TTL_MS,
  });

  res.json({ ok: true, message: "Administrator password updated successfully." });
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
