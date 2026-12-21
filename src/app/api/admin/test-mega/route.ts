import { z } from "zod";
import { requestAdmin } from "@/lib/request-user";
import { MegaError, uploadToMega } from "@/lib/mega";

export const maxDuration = 60;

const input = z.object({
  folderId: z.string().max(128).optional(),
  connect: z.object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(1024),
    secondFactorCode: z.string().regex(/^\d{6}$/).optional(),
  }).optional(),
});

export async function POST(req: Request) {
  const admin = await requestAdmin(req, true).catch(() => undefined);
  if (admin === undefined) return Response.json({ error: "Account service unavailable." }, { status: 503 });
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });

  const body = input.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Check the MEGA account details and folder." }, { status: 400 });
  try {
    const start = Date.now();
    const data = await uploadToMega(
      Buffer.from(`EngineerMate MEGA upload test\n${new Date(start).toISOString()}\n`),
      `engineermate_test_${start}.txt`,
      { test: body.data },
    );
    return Response.json({ success: true, data, latency: `${Date.now() - start}ms` });
  } catch (error) {
    return Response.json({
      success: false,
      error: error instanceof MegaError ? error.message : "MEGA upload failed. Check storage space and folder permissions.",
    }, { status: 503 });
  }
}
