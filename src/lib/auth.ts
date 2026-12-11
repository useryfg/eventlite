import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";

const COOKIE_NAME = "eventlite_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 天

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

function getKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("缺少环境变量 AUTH_SECRET，请检查 .env.local");
  }
  return new Uint8Array(Buffer.from(secret, "base64"));
}

/** 签发会话并写入 httpOnly Cookie */
export async function createSession(userId: string): Promise<void> {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SEC}s`)
    .sign(getKey());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true, // 前端 JS 读不到，防 XSS 窃取
    sameSite: "lax", // 防 CSRF
    secure: process.env.NODE_ENV === "production", // 线上只走 HTTPS
    path: "/",
    maxAge: MAX_AGE_SEC,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/** 读取当前登录用户；未登录或令牌无效一律返回 null */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getKey());
    const userId = typeof payload.sub === "string" ? payload.sub : null;
    if (!userId) return null;

    return await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true },
    });
  } catch {
    // 签名错误、过期、用户已删除 —— 都视为未登录
    return null;
  }
}
