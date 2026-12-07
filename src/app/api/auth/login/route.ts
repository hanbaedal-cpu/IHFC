import { z } from "zod";
import {
  authenticateAdmin,
  ensureAdminSeed,
  ensureBasicSeed,
  ensureCeoSeed,
  ensureSupervisorSeed,
  setSessionCookie,
} from "@/lib/auth";
import { jsonError } from "@/lib/utils";

const schema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    await ensureAdminSeed();
    await ensureCeoSeed();
    await ensureBasicSeed();
    await ensureSupervisorSeed();
    const auth = await authenticateAdmin(body.username, body.password);
    if (!auth) {
      return jsonError("아이디 또는 비밀번호가 올바르지 않습니다.", 401);
    }
    await setSessionCookie(auth.token);
    return Response.json(
      {
        ok: true,
        role: auth.user.role,
        username: auth.user.username,
        name: auth.user.name,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError("입력값을 확인해 주세요.");
    }
    console.error(error);
    return jsonError("로그인 처리 중 오류가 발생했습니다.", 500);
  }
}