import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import {
  canAccessMgmt,
  canAccessSystem,
  isAdminAreaRole,
} from "@/lib/auth-roles";
import { User, type UserRole } from "@/models/User";

const COOKIE_NAME = "ihfc_session";

export type SessionPayload = {
  sub: string;
  role: UserRole;
  username: string;
  name?: string;
};

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET 환경변수가 필요합니다.");
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export function isStaffRole(role?: string) {
  return isAdminAreaRole(role);
}

/** 경영관리 API·페이지 (ceo · supervisor) */
export function isCeoRole(role?: string) {
  return canAccessMgmt(role);
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session || !isStaffRole(session.role)) return null;
  return session;
}

export async function requireCeo() {
  const session = await getSession();
  if (!session || !canAccessMgmt(session.role)) return null;
  return session;
}

export async function requireSystem() {
  const session = await getSession();
  if (!session || !canAccessSystem(session.role)) return null;
  return session;
}

export async function authenticateAdmin(username: string, password: string) {
  await connectDB();
  const user = await User.findOne({ username, active: true });
  if (!user) return null;
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return null;

  const token = await createSessionToken({
    sub: String(user._id),
    role: user.role,
    username: user.username,
    name: user.name,
  });
  return { user, token };
}

export async function loginAdmin(username: string, password: string) {
  const auth = await authenticateAdmin(username, password);
  if (!auth) return null;
  await setSessionCookie(auth.token);
  return auth.user;
}

export async function ensureAdminSeed() {
  await connectDB();
  const username = process.env.ADMIN_USERNAME || "admin";
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    throw new Error("ADMIN_PASSWORD 환경변수가 필요합니다.");
  }
  let existing = await User.findOne({ username });
  if (!existing) {
    existing = await User.create({
      username,
      passwordHash: await hashPassword(password),
      name: "관리자",
      role: "admin",
      active: true,
    });
  }

  return existing;
}

/**
 * 시드 계정: 없을 때만 생성.
 * 기존 계정의 비밀번호는 덮지 않음(역할·활성만 맞춤).
 * 비밀번호를 환경값으로 강제하려면 SEED_FORCE_PASSWORD=1
 */
async function ensureRoleSeed(input: {
  username: string;
  password: string;
  name: string;
  role: UserRole;
}) {
  await connectDB();
  const passwordHash = await hashPassword(input.password);
  let existing = await User.findOne({ username: input.username });
  if (!existing) {
    return User.create({
      username: input.username,
      passwordHash,
      name: input.name,
      role: input.role,
      active: true,
    });
  }
  const forcePassword = process.env.SEED_FORCE_PASSWORD === "1";
  if (forcePassword) existing.passwordHash = passwordHash;
  existing.active = true;
  existing.role = input.role;
  if (!existing.name) existing.name = input.name;
  await existing.save();
  return existing;
}

/** 경영관리용 CEO 계정 (기본 ceo / mygroup) */
export async function ensureCeoSeed() {
  return ensureRoleSeed({
    username: process.env.CEO_USERNAME || "ceo",
    password: process.env.CEO_PASSWORD || "mygroup",
    name: "경영관리자",
    role: "ceo",
  });
}

/** 시스템관리 전용 계정 (기본 basic) */
export async function ensureBasicSeed() {
  return ensureRoleSeed({
    username: process.env.BASIC_USERNAME || "basic",
    password: process.env.BASIC_PASSWORD || "haesoo.4949!",
    name: "시스템관리",
    role: "basic",
  });
}

/** 전체 메뉴 접근 슈퍼바이저 */
export async function ensureSupervisorSeed() {
  return ensureRoleSeed({
    username: process.env.SUPERVISOR_USERNAME || "supervisor",
    password: process.env.SUPERVISOR_PASSWORD || "supervisor.4949!",
    name: "슈퍼바이저",
    role: "supervisor",
  });
}
