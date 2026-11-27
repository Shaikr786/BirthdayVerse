import "server-only";
import { createHash, createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

function scrypt(password: string, salt: Buffer, keyLength: number) {
  return new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, keyLength, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}
const SESSION_SECONDS = 60 * 60 * 12; // Re-authenticate after 12 hours.

function secret() {
  const value = process.env.RECIPIENT_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("RECIPIENT_SESSION_SECRET must be configured with at least 32 characters.");
  return value;
}

export async function hashRecipientPassword(password: string) {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${derived.toString("base64url")}`;
}

export async function verifyRecipientPassword(password: string, stored: string) {
  const [algorithm, saltText, hashText] = stored.split("$");
  if (algorithm !== "scrypt" || !saltText || !hashText) return false;
  try {
    const salt = Buffer.from(saltText, "base64url");
    const expected = Buffer.from(hashText, "base64url");
    const actual = await scrypt(password, salt, expected.length);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function recipientCookieName(slug: string) {
  return `bv_recipient_v2_${createHash("sha256").update(slug).digest("hex").slice(0, 20)}`;
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function createRecipientSession(slug: string, accessVersion: number) {
  const payload = Buffer.from(JSON.stringify({ slug, accessVersion, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export async function hasRecipientAccess(slug: string, accessVersion: number) {
  try {
    const store = await cookies();
    const token = store.get(recipientCookieName(slug))?.value;
    if (!token) return false;
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return false;
    const expected = Buffer.from(sign(payload));
    const supplied = Buffer.from(signature);
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return false;
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { slug?: string; accessVersion?: number; exp?: number };
    return decoded.slug === slug && decoded.accessVersion === accessVersion && typeof decoded.exp === "number" && decoded.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function recipientCookieOptions(slug: string) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: `/birthday/${slug}`,
    maxAge: SESSION_SECONDS
  };
}

export function hashRateLimitIdentity(ip: string) {
  return createHmac("sha256", secret()).update(`recipient-rate:${ip}`).digest("hex");
}
