import { requestUser } from "./request-user";

export async function checkoutUser(req: Request) {
  try {
    const user = await requestUser(req, true);
    if (user?.uid && user.firebase?.sign_in_provider !== "anonymous")
      return user;
    return Response.json(
      { error: "Your session expired. Please sign in again." },
      { status: 401 },
    );
  } catch {
    return Response.json(
      {
        error:
          "Checkout cannot verify accounts right now. Please try again later.",
      },
      { status: 503 },
    );
  }
}
