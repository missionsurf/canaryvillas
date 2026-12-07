import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const ADMIN_COOKIE = "admin_token";
export const ADMIN_SESSION_SECONDS = 60 * 60 * 24 * 7; // 7 days

// The key mixes the server secret with the admin's password hash, so the cookie
// can't be forged without both, and changing the password ends every old session.
function sign(payload: string, passwordHash: string) {
  const key = `${process.env.NEXTAUTH_SECRET ?? ""}:${passwordHash}`;
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function createAdminToken(admin: { id: string; password: string }) {
  const expires = Math.floor(Date.now() / 1000) + ADMIN_SESSION_SECONDS;
  const payload = `${admin.id}.${expires}`;
  return `${payload}.${sign(payload, admin.password)}`;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!token) return null;

  const [id, expires, sig] = token.split(".");
  if (!id || !expires || !sig) return null;
  if (!/^\d+$/.test(expires) || Number(expires) < Date.now() / 1000) return null;

  const admin = await prisma.admin.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, password: true },
  });
  if (!admin) return null;

  const expected = Buffer.from(sign(`${id}.${expires}`, admin.password));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  return { id: admin.id, email: admin.email, name: admin.name };
}
