export async function adminFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);

  if (
    !headers.has("Content-Type") &&
    init.body &&
    !(init.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(path, {
    ...init,
    credentials: "include",
    headers,
  });

  if (
    res.status === 401 &&
    typeof window !== "undefined" &&
    !path.includes("/api/admin/auth/login") &&
    !path.includes("/api/admin/auth/me")
  ) {
    window.dispatchEvent(new CustomEvent("suman-admin-session-expired"));
  }

  return res;
}
