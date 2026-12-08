import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  Save,
  KeyRound,
  Upload,
  Monitor,
  Smartphone,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { Project, SiteSettings } from "@/types/database";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { adminFetch } from "@/lib/api/adminFetch";
import { uploadImageToSupabase } from "@/lib/api/uploadImage";
import { resolveHeroImageUrl } from "@/lib/heroAsset";

export function SettingsManager({
  initialSettings,
  publishedProjects,
}: {
  initialSettings: SiteSettings;
  publishedProjects: Project[];
}) {
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [uploadingDesktopHero, setUploadingDesktopHero] = useState(false);
  const [uploadingMobileHero, setUploadingMobileHero] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleHeroUpload(
    e: ChangeEvent<HTMLInputElement>,
    variant: "desktop" | "mobile"
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setMessage(null);
    if (variant === "desktop") {
      setUploadingDesktopHero(true);
    } else {
      setUploadingMobileHero(true);
    }

    try {
      const uploaded = await uploadImageToSupabase(file);
      if (variant === "desktop") {
        setSettings((prev) => ({ ...prev, hero_image_url: uploaded.url }));
        setMessage(
          `Large screen hero uploaded (${uploaded.width}×${uploaded.height}). Click "Save Settings" to publish.`
        );
      } else {
        setSettings((prev) => ({
          ...prev,
          hero_mobile_image_url: uploaded.url,
        }));
        setMessage(
          `Phone view hero uploaded (${uploaded.width}×${uploaded.height}). Click "Save Settings" to publish.`
        );
      }
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Failed to upload hero banner."
      );
    } finally {
      if (variant === "desktop") {
        setUploadingDesktopHero(false);
      } else {
        setUploadingMobileHero(false);
      }
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    if (!isSupabaseConfigured()) {
      setMessage("Supabase environment variables are not configured.");
      setSaving(false);
      return;
    }
    try {
      const res = await adminFetch("/api/admin/settings", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
      const data = (await res.json()) as {
        settings?: SiteSettings;
        error?: string;
      };
      if (res.ok && data.settings) {
        setSettings(data.settings);
        setMessage("Website settings saved.");
      } else {
        setMessage(data.error ?? "Failed to update settings.");
      }
    } finally {
      setSaving(false);
    }
  }

  function toggleFeaturedProject(id: string) {
    const exists = settings.featured_project_ids.includes(id);
    const next = exists
      ? settings.featured_project_ids.filter((x) => x !== id)
      : [...settings.featured_project_ids, id].slice(0, 8);
    setSettings({ ...settings, featured_project_ids: next });
  }

  async function handlePasswordUpdate(e: FormEvent) {
    e.preventDefault();
    setPasswordStatus(null);

    if (newPassword.length < 8) {
      setPasswordStatus({
        type: "error",
        text: "New password must be at least 8 characters long.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({
        type: "error",
        text: "New password and confirmation do not match.",
      });
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordStatus({
        type: "error",
        text: "New password must be different from your current password.",
      });
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await adminFetch("/api/admin/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setPasswordStatus({
          type: "error",
          text: data.error ?? "Failed to update administrator password.",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatus({
        type: "success",
        text: data.message ?? "Administrator password updated successfully.",
      });
    } catch {
      setPasswordStatus({
        type: "error",
        text: "Unable to reach the server to update your password.",
      });
    } finally {
      setUpdatingPassword(false);
    }
  }

  return (
    <div className="space-y-10">
      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="editorial-label">Configuration</p>
            <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
              Website Settings
            </h1>
          </div>
          <Button type="submit" variant="primary" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        </div>

        {message ? (
          <div className="border border-accent/50 bg-accent/10 p-3 text-xs text-text-primary">
            {message}
          </div>
        ) : null}

        <div className="grid gap-6 border border-border bg-bg-card p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-serif text-2xl text-text-primary">Hero &amp; Branding</h2>
            <div className="space-y-2 border border-border bg-bg-primary/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                  <Monitor className="h-3.5 w-3.5 text-accent" />
                  Large Screen Hero Banner (Desktop / Tablet)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-accent/60 bg-accent/10 px-3 py-1.5 font-label text-[10px] uppercase tracking-[0.16em] text-accent transition-colors hover:bg-accent hover:text-bg-primary">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingDesktopHero ? "Uploading..." : "Upload Desktop Banner"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploadingDesktopHero}
                    onChange={(e) => void handleHeroUpload(e, "desktop")}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="text"
                value={settings.hero_image_url}
                onChange={(e) =>
                  setSettings({ ...settings, hero_image_url: e.target.value })
                }
                placeholder="/assets/hero-image.png or Supabase URL"
                className="w-full border border-border bg-bg-primary px-3 py-2 text-xs text-text-primary"
              />
            </div>

            <div className="space-y-2 border border-border bg-bg-primary/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                  <Smartphone className="h-3.5 w-3.5 text-accent" />
                  Phone View Hero Banner (Mobile &lt; 768px)
                </label>
                <div className="flex items-center gap-2">
                  {settings.hero_mobile_image_url ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({ ...settings, hero_mobile_image_url: "" })
                      }
                      className="border border-border px-2.5 py-1.5 font-label text-[10px] uppercase tracking-[0.14em] text-text-secondary hover:border-accent hover:text-text-primary"
                    >
                      Clear
                    </button>
                  ) : null}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 border border-accent/60 bg-accent/10 px-3 py-1.5 font-label text-[10px] uppercase tracking-[0.16em] text-accent transition-colors hover:bg-accent hover:text-bg-primary">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingMobileHero ? "Uploading..." : "Upload Phone Banner"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={uploadingMobileHero}
                      onChange={(e) => void handleHeroUpload(e, "mobile")}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              <input
                type="text"
                value={settings.hero_mobile_image_url ?? ""}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero_mobile_image_url: e.target.value,
                  })
                }
                placeholder="Optional vertical/portrait banner URL (falls back to Desktop banner if empty)"
                className="w-full border border-border bg-bg-primary px-3 py-2 text-xs text-text-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                Hero Heading
              </label>
              <input
                type="text"
                value={settings.hero_heading}
                onChange={(e) =>
                  setSettings({ ...settings, hero_heading: e.target.value })
                }
                className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                Hero Subtitle
              </label>
              <textarea
                rows={2}
                value={settings.hero_subtitle}
                onChange={(e) =>
                  setSettings({ ...settings, hero_subtitle: e.target.value })
                }
                className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                  Availability Badge
                </label>
                <input
                  type="text"
                  value={settings.availability_text}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      availability_text: e.target.value,
                    })
                  }
                  className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                  Footer Note
                </label>
                <input
                  type="text"
                  value={settings.footer_note}
                  onChange={(e) =>
                    setSettings({ ...settings, footer_note: e.target.value })
                  }
                  className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
                />
              </div>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div>
              <p className="mb-2 flex items-center gap-1.5 font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                <Monitor className="h-3 w-3 text-accent" />
                Large Screen Preview (16:9)
              </p>
              <div className="relative aspect-[16/9] w-full overflow-hidden border border-border bg-bg-primary">
                <img
                  src={resolveHeroImageUrl(settings.hero_image_url)}
                  alt="Large screen hero preview"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-1.5 font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                <Smartphone className="h-3 w-3 text-accent" />
                Phone View Preview (9:16)
              </p>
              <div className="relative mx-auto aspect-[9/16] w-36 overflow-hidden rounded-lg border border-accent/40 bg-bg-primary sm:mx-0">
                <img
                  src={resolveHeroImageUrl(
                    settings.hero_mobile_image_url || settings.hero_image_url
                  )}
                  alt="Phone hero preview"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>

        <section className="space-y-4 border border-border bg-bg-card p-6">
          <h2 className="font-serif text-2xl text-text-primary">
            Homepage Featured Projects (up to 8)
          </h2>
          <p className="text-xs text-text-secondary">
            Select specific published projects to pin to the homepage Selected Work grid (if none are checked, projects marked &ldquo;Featured&rdquo; are shown automatically).
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {publishedProjects.map((project) => (
              <label
                key={project.id}
                className="flex items-center gap-3 border border-border bg-bg-primary p-3 text-xs text-text-primary"
              >
                <input
                  type="checkbox"
                  checked={settings.featured_project_ids.includes(project.id)}
                  onChange={() => toggleFeaturedProject(project.id)}
                  className="accent-[#B69A75]"
                />
                <span className="truncate">{project.title}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="grid gap-4 border border-border bg-bg-card p-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <h2 className="font-serif text-2xl text-text-primary">
              SEO &amp; Social Sharing
            </h2>
          </div>
          <div>
            <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
              Default SEO Title
            </label>
            <input
              type="text"
              value={settings.default_seo_title}
              onChange={(e) =>
                setSettings({ ...settings, default_seo_title: e.target.value })
              }
              className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
              Social Sharing OG Image URL
            </label>
            <input
              type="text"
              value={settings.social_share_image_url}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  social_share_image_url: e.target.value,
                })
              }
              className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
              Default SEO Description
            </label>
            <textarea
              rows={2}
              value={settings.default_seo_description}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  default_seo_description: e.target.value,
                })
              }
              className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
            />
          </div>
        </section>
      </form>

      <form
        onSubmit={handlePasswordUpdate}
        className="space-y-5 border border-border bg-bg-card p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-accent" />
            <h2 className="font-serif text-xl text-text-primary">
              Change Administrator Password
            </h2>
          </div>
          <Button type="submit" variant="outline" disabled={updatingPassword}>
            <KeyRound className="h-4 w-4" />
            {updatingPassword ? "Updating..." : "Update Password"}
          </Button>
        </div>

        <p className="text-xs leading-relaxed text-text-secondary">
          Update your CMS login password directly from here. Your updated password is
          encrypted on the server and saved securely in Supabase (
          <code className="text-accent">admin_credentials</code>), overriding the initial{" "}
          <code className="text-accent">ADMIN_LOGIN_PASSWORD</code> variable across restarts and
          deployments while keeping <code className="text-accent">ADMIN_LOGIN_ID</code> locked.
        </p>

        {passwordStatus ? (
          <div
            role="status"
            className={`flex items-start gap-2.5 border p-3 text-xs ${
              passwordStatus.type === "success"
                ? "border-accent/50 bg-accent/10 text-text-primary"
                : "border-red-900/70 bg-red-950/30 text-red-300"
            }`}
          >
            {passwordStatus.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{passwordStatus.text}</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="current-admin-password"
              className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary"
            >
              Current Password
            </label>
            <div className="relative">
              <input
                id="current-admin-password"
                type={showCurrentPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full border border-border bg-bg-primary py-2.5 pl-3 pr-10 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((v) => !v)}
                aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-accent"
              >
                {showCurrentPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-admin-password"
              className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary"
            >
              New Password (Min 8 Chars)
            </label>
            <div className="relative">
              <input
                id="new-admin-password"
                type={showNewPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full border border-border bg-bg-primary py-2.5 pl-3 pr-10 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((v) => !v)}
                aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-accent"
              >
                {showNewPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirm-admin-password"
              className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary"
            >
              Confirm New Password
            </label>
            <div className="relative">
              <input
                id="confirm-admin-password"
                type={showConfirmPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full border border-border bg-bg-primary py-2.5 pl-3 pr-10 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-accent"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
