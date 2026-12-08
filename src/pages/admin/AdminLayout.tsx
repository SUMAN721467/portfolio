import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { adminFetch } from "@/lib/api/adminFetch";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export function AdminLayout() {
  const [status, setStatus] = useState<"checking" | "authorized" | "unauthorized">(
    "checking"
  );
  const [adminLabel, setAdminLabel] = useState("");
  const [expiresAt, setExpiresAt] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    async function verify() {
      try {
        const res = await adminFetch("/api/admin/auth/me");
        if (!active) return;

        if (res.ok) {
          const data = (await res.json()) as {
            admin?: { id?: string; email?: string; expiresAt?: number };
          };
          setAdminLabel(data.admin?.email || data.admin?.id || "Administrator");
          setExpiresAt(
            typeof data.admin?.expiresAt === "number"
              ? data.admin.expiresAt
              : null
          );
          setStatus("authorized");
        } else {
          setExpiresAt(null);
          setStatus("unauthorized");
        }
      } catch {
        if (active) setStatus("unauthorized");
      }
    }

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === "hidden") return;
      void verify();
    };

    const onSessionExpired = () => {
      if (!active) return;
      setExpiresAt(null);
      setStatus("unauthorized");
    };

    void verify();
    window.addEventListener("focus", onVisibilityOrFocus);
    document.addEventListener("visibilitychange", onVisibilityOrFocus);
    window.addEventListener("suman-admin-session-expired", onSessionExpired);

    return () => {
      active = false;
      window.removeEventListener("focus", onVisibilityOrFocus);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.removeEventListener("suman-admin-session-expired", onSessionExpired);
    };
  }, []);

  useEffect(() => {
    if (status !== "authorized" || !expiresAt) return;

    const remainingMs = expiresAt - Date.now();
    if (remainingMs <= 0) {
      void fetch("/api/admin/auth/logout", {
        method: "POST",
        credentials: "include",
      }).catch(() => null);
      setStatus("unauthorized");
      return;
    }

    const timer = window.setTimeout(() => {
      void fetch("/api/admin/auth/logout", {
        method: "POST",
        credentials: "include",
      }).catch(() => null);
      setStatus("unauthorized");
    }, remainingMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [status, expiresAt]);

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-primary text-sm text-text-secondary">
        Verifying administrator session...
      </div>
    );
  }

  if (status === "unauthorized") {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary lg:flex-row">
      <AdminSidebar adminEmail={adminLabel} />
      <main className="flex-1 overflow-x-hidden p-5 sm:p-8 lg:p-10">
        <Outlet />
      </main>
    </div>
  );
}
