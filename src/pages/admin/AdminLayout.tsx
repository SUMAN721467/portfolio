import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { adminFetch } from "@/lib/api/adminFetch";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export function AdminLayout() {
  const [status, setStatus] = useState<"checking" | "authorized" | "unauthorized">(
    "checking"
  );
  const [adminLabel, setAdminLabel] = useState("");

  useEffect(() => {
    let active = true;

    async function verify() {
      try {
        const res = await adminFetch("/api/admin/auth/me");
        if (!active) return;

        if (res.ok) {
          const data = (await res.json()) as {
            admin?: { id?: string; email?: string };
          };
          setAdminLabel(data.admin?.email || data.admin?.id || "Administrator");
          setStatus("authorized");
        } else {
          setStatus("unauthorized");
        }
      } catch {
        if (active) setStatus("unauthorized");
      }
    }

    void verify();

    return () => {
      active = false;
    };
  }, []);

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
