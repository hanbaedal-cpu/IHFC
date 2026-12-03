import { readSheet } from "read-excel-file/node";
import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import { FuneralLeader } from "@/models/FuneralLeader";
import { jsonError } from "@/lib/utils";
import { analyzeRows, sheetToRawRows } from "@/lib/leader-import";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * 상조팀장 엑셀 일괄 등록
 *  - dryRun=1 : 저장 없이 분석 결과만 반환 (미리보기)
 *  - dryRun=0 : 신규 번호만 등록 (이미 등록된 번호는 덮어쓰지 않고 건너뜀)
 */
export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  try {
    const form = await request.formData();
    const file = form.get("file");
    const dryRun = form.get("dryRun") !== "0";

    if (!(file instanceof File) || file.size === 0) {
      return jsonError("엑셀 파일(.xlsx)을 선택해 주세요.");
    }
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      return jsonError(
        ".xlsx 파일만 등록할 수 있습니다. (.xls 는 엑셀에서 .xlsx 로 다시 저장해 주세요.)"
      );
    }
    if (file.size > MAX_BYTES) {
      return jsonError("파일이 너무 큽니다. (최대 5MB)");
    }

    let data: unknown[][];
    try {
      data = (await readSheet(Buffer.from(await file.arrayBuffer()))) as unknown[][];
    } catch (error) {
      console.error(error);
      return jsonError("엑셀 파일을 읽을 수 없습니다. 파일이 손상되었거나 .xlsx 형식이 아닙니다.");
    }

    const { rows, error: sheetError } = sheetToRawRows(data);
    if (sheetError) return jsonError(sheetError);
    if (rows.length === 0) return jsonError("등록할 행이 없습니다.");
    if (rows.length > 5000) return jsonError("한 번에 5,000행까지 등록할 수 있습니다.");

    const analysis = analyzeRows(rows);
    await connectDB();

    const phones = analysis.leaders.map((l) => l.phone);
    const existing = new Set<string>(
      (
        await FuneralLeader.find({ phone: { $in: phones } })
          .select("phone")
          .lean<{ phone: string }[]>()
      ).map((d) => d.phone)
    );
    const fresh = analysis.leaders.filter((l) => !existing.has(l.phone));

    let created = 0;
    let skippedExisting = analysis.leaders.length - fresh.length;

    if (!dryRun && fresh.length > 0) {
      // 번호 기준 upsert($setOnInsert) — 이미 있는 번호는 절대 덮어쓰지 않음
      const result = await FuneralLeader.bulkWrite(
        fresh.map((l) => ({
          updateOne: {
            filter: { phone: l.phone },
            update: {
              $setOnInsert: {
                name: l.name,
                phone: l.phone,
                company: l.company,
                memo: l.memo,
                reference: l.reference,
                duplicate: l.duplicate,
                nameConflict: l.nameConflict,
                nameMissing: l.nameMissing,
                active: true,
              },
            },
            upsert: true,
          },
        })),
        { ordered: false }
      );
      created = result.upsertedCount ?? 0;
      skippedExisting += fresh.length - created;
    }

    const dupes = analysis.leaders.filter((l) => l.duplicate);
    return Response.json({
      ok: true,
      dryRun,
      totalRows: analysis.totalRows,
      people: analysis.leaders.length,
      newCount: fresh.length,
      existingCount: skippedExisting,
      created,
      mergedRows: analysis.mergedRows,
      duplicateCount: dupes.length,
      nameConflictCount: analysis.leaders.filter((l) => l.nameConflict).length,
      nameMissingCount: analysis.leaders.filter((l) => l.nameMissing).length,
      invalidCount: analysis.invalid.length,
      invalid: analysis.invalid.slice(0, 30),
      samples: dupes
        .filter((l) => l.reference)
        .slice(0, 8)
        .map((l) => ({
          name: l.name,
          phone: l.phone,
          company: l.company,
          reference: l.reference,
          nameConflict: l.nameConflict,
        })),
    });
  } catch (error) {
    console.error(error);
    return jsonError("엑셀 등록 중 오류가 발생했습니다.", 500);
  }
}
