import { connectDB } from "@/lib/mongodb";
import {
  createSessionToken,
  getSession,
  setSessionCookie,
} from "@/lib/auth";
import { User } from "@/models/User";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return Response.json({ authenticated: false }, { status: 401 });
  }

  // DB 역할이 바뀌었으면(예: ceo 시드) 세션을 맞춰 메뉴 권한을 즉시 반영
  try {
    await connectDB();
    const user = await User.findById(session.sub).select("role username name active");
    if (!user || !user.active) {
      return Response.json({ authenticated: false }, { status: 401 });
    }
    const role = user.role as typeof session.role;
    if (role !== session.role || user.username !== session.username) {
      const token = await createSessionToken({
        sub: String(user._id),
        role,
        username: user.username,
        name: user.name,
      });
      await setSessionCookie(token);
      return Response.json({
        authenticated: true,
        session: {
          sub: String(user._id),
          role,
          username: user.username,
          name: user.name,
        },
      });
    }
  } catch {
    /* DB 조회 실패 시 기존 세션 유지 */
  }

  return Response.json({ authenticated: true, session });
}
