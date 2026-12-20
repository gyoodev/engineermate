import { getAuth } from "firebase/auth";

export async function authFetch(path: string, init: RequestInit = {}) {
  const token = await getAuth().currentUser?.getIdToken();
  if (!token || !path.startsWith("/api/")) throw new Error("Sign in required");
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  return fetch(path, { ...init, headers, redirect: "error" });
}
