import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, ArrowLeft, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function AdminLoginPage() {
  useDocumentTitle("Administrator Sign In | Suman Samanta");
  const navigate = useNavigate();
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/admin/auth/me", { credentials: "include" })
      .then((res) => {
        if (res.ok) {
          navigate("/admin", { replace: true });
        }
      })
      .catch(() => null);
  }, [navigate]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: adminId.trim(),
          password,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Invalid Admin ID or password.");
      } else {
        navigate("/admin", { replace: true });
      }
    } catch {
      setError(
        "Unable to reach the Node.js server. Make sure `npm run dev` is running."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-bg-primary px-5 py-16 text-text-primary">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.2em] text-text-secondary transition-colors hover:text-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Portfolio
        </Link>

        <div className="border border-border bg-bg-card p-8 sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center border border-accent/40 bg-bg-primary text-accent">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <p className="editorial-label">Protected CMS</p>
              <h1 className="font-serif text-2xl text-text-primary">
                Administrator Sign In
              </h1>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-text-secondary">
            Single-administrator access only. Public registration is disabled.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="admin-id"
                className="mb-2 block font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary"
              >
                Admin ID
              </label>
              <input
                id="admin-id"
                type="text"
                required
                autoComplete="username"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                placeholder="Enter Admin ID"
                className="w-full border border-border bg-bg-primary px-4 py-3 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-2 block font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full border border-border bg-bg-primary px-4 py-3 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 border border-red-900/70 bg-red-950/30 p-3 text-xs text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={loading}
              className="w-full"
            >
              {loading ? "Signing in..." : "Sign In to Dashboard"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
