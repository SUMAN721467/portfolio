import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "crypto";
import type { NextFunction, Request, Response } from "express";
import { getSupabaseAdmin } from "./supabase.js";

export const ADMIN_COOKIE_NAME = "suman_admin_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours
export const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
const SCRYPT_KEYLEN = 64;

export interface AuthenticatedAdminRequest extends Request {
  adminUser?: {
    id: string;
    email: string;
  };
}

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "dev-only-change-admin-session-secret"
  );
}

function sha256Equal(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

export function hashAdminPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyAdminPasswordHash(
  password: string,
  stored: string
): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = scryptSync(password, salt, SCRYPT_KEYLEN);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyFixedAdminCredentials(
  loginId: string,
  password: string
): boolean {
  const configuredId = process.env.ADMIN_LOGIN_ID?.trim();
  const configuredPassword = process.env.ADMIN_LOGIN_PASSWORD;

  if (!configuredId || !configuredPassword) {
    return false;
  }

  return (
    sha256Equal(loginId.trim(), configuredId) &&
    sha256Equal(password, configuredPassword)
  );
}

export async function verifyAdminCredentials(
  loginId: string,
  password: string
): Promise<boolean> {
  const configuredId = process.env.ADMIN_LOGIN_ID?.trim();
  if (!configuredId || !sha256Equal(loginId.trim(), configuredId)) {
    return false;
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("admin_credentials")
      .select("password_hash")
      .eq("login_id", configuredId)
      .maybeSingle();

    const storedHash = (data as { password_hash?: string | null } | null)
      ?.password_hash;
    if (!error && storedHash) {
      return verifyAdminPasswordHash(password, storedHash);
    }
  }

  const configuredPassword = process.env.ADMIN_LOGIN_PASSWORD;
  if (!configuredPassword) {
    return false;
  }
  return sha256Equal(password, configuredPassword);
}

export function createAdminSessionToken(adminId: string): string {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + SESSION_TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ sub: adminId, iat, exp })).toString(
    "base64url"
  );
  const sig = createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string
): { sub: string; exp: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");

  if (!sha256Equal(sig, expectedSig)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { sub?: string; iat?: number; exp?: number };
    const now = Math.floor(Date.now() / 1000);
    if (
      typeof decoded.sub !== "string" ||
      typeof decoded.iat !== "number" ||
      typeof decoded.exp !== "number" ||
      decoded.exp <= now ||
      decoded.exp - decoded.iat > SESSION_TTL_SECONDS
    ) {
      return null;
    }
    return { sub: decoded.sub, exp: decoded.exp };
  } catch {
    return null;
  }
}

export function parseCookieHeader(
  cookieHeader: string | undefined,
  name: string
): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export function isAllowedAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configured) return false;
  return email.trim().toLowerCase() === configured;
}

export async function resolveAdminFromRequest(
  req: Request
): Promise<{ id: string; email: string; expiresAt?: number } | null> {
  // 1. Check signed HttpOnly cookie session (fixed admin ID/password login)
  const cookieToken = parseCookieHeader(req.headers.cookie, ADMIN_COOKIE_NAME);
  if (cookieToken) {
    const verified = verifyAdminSessionToken(cookieToken);
    if (verified) {
      return {
        id: verified.sub,
        email: `Admin ID: ${verified.sub}`,
        expiresAt: verified.exp * 1000,
      };
    }
  }

  // 2. Fallback: check Supabase Auth Bearer token if configured
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!bearer) return null;

  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(bearer);

  if (error || !user || !user.email || !isAllowedAdminEmail(user.email)) {
    return null;
  }

  return { id: user.id, email: user.email };
}

export async function requireAdmin(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const admin = await resolveAdminFromRequest(req);
  if (!admin) {
    res.status(401).json({ error: "Unauthorized: administrator sign-in required." });
    return;
  }
  req.adminUser = admin;
  next();
}
