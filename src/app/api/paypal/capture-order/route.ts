import { requestUser } from "@/lib/request-user";
import { settle } from "@/lib/checkout";

export async function POST(req: Request) {
  const user = await requestUser(req);
  if (!user)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  try {
    if (await settle((await req.json()).orderId, user.uid))
      return Response.json({ success: true });
  } catch (error) {
    console.error("Settlement failed", error);
  }
  return Response.json(
    { error: "Activation unconfirmed. Check payment status before retrying." },
    { status: 409 },
  );
}
